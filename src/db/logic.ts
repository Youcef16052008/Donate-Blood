/**
 * Server-authoritative rules that live inside PostgreSQL.
 *
 * Bag counters, cooldowns and case closure are never computed in application
 * code: every path (app, script, psql) goes through these triggers.
 * All statements are idempotent and re-applied on every boot.
 */
export const DATABASE_LOGIC = /* sql */ `
-- Idempotent upgrades for deployments created before the hardening migration.
alter table case_pledges add column if not exists idempotency_key uuid unique default gen_random_uuid();
alter table drive_registrations add column if not exists idempotency_key uuid unique default gen_random_uuid();
alter table private_files add column if not exists storage_key text;
alter table private_files alter column bytes drop not null;

create or replace function hz_distance_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable parallel safe as $$
  select 12742 * asin(least(1, sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  )))
$$;

-- Pauses a donor's emergency alerts: 90 days for men, 120 days for women.
create or replace function hz_apply_cooldown(p_donor uuid, p_at timestamptz)
returns void language plpgsql as $$
begin
  update profiles
  set last_donation_at = p_at,
      next_eligible_at = p_at + case when sex = 'F' then interval '120 days' else interval '90 days' end,
      updated_at = now()
  where id = p_donor
    and (last_donation_at is null or last_donation_at < p_at);
end $$;

create or replace function hz_handle_pledge_change()
returns trigger language plpgsql as $$
declare
  v_case uuid := coalesce(new.case_id, old.case_id);
begin
  -- Take the row lock first. The counts below then run on a fresh snapshot, so
  -- two confirmations landing together can never overwrite each other.
  perform 1 from urgent_cases where id = v_case for update;

  -- Never let confirmations overflow the bags requested, even under concurrency.
  if (select count(*) from case_pledges where case_id = v_case and status = 'completed')
     > (select bags_needed from urgent_cases where id = v_case) then
    raise exception 'case_full';
  end if;

  update urgent_cases uc
  set bags_pledged = (select count(*) from case_pledges where case_id = v_case and status in ('on_the_way','arrived','completed')),
      bags_completed = (select count(*) from case_pledges where case_id = v_case and status = 'completed'),
      first_arrival_at = coalesce(uc.first_arrival_at, case when tg_op <> 'DELETE' and new.status in ('arrived','completed') then now() end),
      updated_at = now()
  where uc.id = v_case;

  update urgent_cases
  set status = 'fulfilled', updated_at = now()
  where id = v_case and status = 'open' and bags_completed >= bags_needed;

  if tg_op = 'UPDATE' and new.status = 'completed' and old.status <> 'completed' then
    perform hz_apply_cooldown(new.donor_id, now());
  end if;

  return coalesce(new, old);
end $$;

drop trigger if exists trg_pledge_sync on case_pledges;
create trigger trg_pledge_sync
after insert or update or delete on case_pledges
for each row execute function hz_handle_pledge_change();

-- "I'm on my way". Locks case then donor, always in that order.
create or replace function hz_pledge(p_case uuid, p_donor uuid, p_key uuid default null)
returns uuid language plpgsql as $$
declare
  v_case urgent_cases;
  v_donor profiles;
  v_id uuid;
begin
  -- Offline retries carrying the same key always resolve to the original pledge.
  if p_key is not null then
    select id into v_id from case_pledges
    where idempotency_key = p_key and case_id = p_case and donor_id = p_donor;
    if found then return v_id; end if;
    if exists (select 1 from case_pledges where idempotency_key = p_key) then
      raise exception 'idempotency_conflict';
    end if;
  end if;

  select * into v_case from urgent_cases where id = p_case for update;
  if not found or v_case.status <> 'open' or v_case.expires_at <= now() then
    raise exception 'case_closed';
  end if;
  if v_case.created_by = p_donor then
    raise exception 'own_case';
  end if;

  select * into v_donor from profiles where id = p_donor for update;
  if not found then
    raise exception 'profile_missing';
  end if;

  -- A replayed tap must never downgrade a pledge that already moved forward.
  select id into v_id from case_pledges
  where case_id = p_case and donor_id = p_donor and status in ('on_the_way','arrived','completed');
  if found then
    return v_id;
  end if;

  if v_donor.next_eligible_at is not null and v_donor.next_eligible_at > now() then
    raise exception 'cooldown';
  end if;
  if exists (
    select 1 from case_pledges p join urgent_cases c on c.id = p.case_id
    where p.donor_id = p_donor and p.case_id <> p_case
      and p.status in ('on_the_way','arrived') and c.status = 'open' and c.expires_at > now()
  ) then
    raise exception 'pledged_elsewhere';
  end if;

  insert into case_pledges (case_id, donor_id, status, idempotency_key)
  values (p_case, p_donor, 'on_the_way', coalesce(p_key, gen_random_uuid()))
  on conflict (case_id, donor_id) do update set status = 'on_the_way', updated_at = now()
  returning id into v_id;
  return v_id;
end $$;

-- Append-only audit trail.
create or replace function hz_audit_is_immutable()
returns trigger language plpgsql as $$
begin
  raise exception 'audit_logs is append-only';
end $$;
drop trigger if exists trg_audit_immutable on audit_logs;
create trigger trg_audit_immutable
before update or delete on audit_logs
for each row execute function hz_audit_is_immutable();
`;
