-- =============================================================================
-- HayatDZ — Supabase production RLS + private Storage hardening
-- Run in Supabase SQL Editor after drizzle/0000_init.sql has been applied.
--
-- Architecture note: HayatDZ uses server-managed httpOnly cookie sessions
-- (hz_session). The Supabase anon/authenticated JWT never represents a signed-in
-- HayatDZ user; all authenticated queries run server-side with the service-role
-- key. The policies below therefore fail closed for anon/authenticated clients
-- on personal/health data, so exposing NEXT_PUBLIC_SUPABASE_URL or an anon key
-- cannot leak donor phone numbers, blood slips or agrément documents.
-- =============================================================================

-- 1. Private Storage bucket for bon de sang & association agréments ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'private-medical-docs',
  'private-medical-docs',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- No direct client reads/writes: signed 5-minute, per-user links are issued by
-- /api/files/[id]/link after server-side authorization and audit logging.
drop policy if exists "hz_private_docs_deny_anon" on storage.objects;
create policy "hz_private_docs_deny_anon" on storage.objects
  for all to anon, authenticated
  using (bucket_id <> 'private-medical-docs')
  with check (bucket_id <> 'private-medical-docs');

-- 2. Enable RLS on every application table ----------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'wilayas', 'communes', 'profiles', 'otp_codes', 'sessions', 'private_files',
    'organizations', 'organization_members', 'urgent_cases', 'case_pledges',
    'case_messages', 'case_reports', 'blood_drives', 'drive_registrations',
    'hospital_blood_stocks', 'alerts', 'push_subscriptions', 'broadcasts',
    'audit_logs', 'app_settings'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- 3. Fail-closed grants for the anon / authenticated roles -------------------
revoke all on public.urgent_cases, public.private_files, public.profiles,
  public.otp_codes, public.sessions, public.case_pledges, public.case_messages,
  public.case_reports, public.drive_registrations, public.push_subscriptions,
  public.audit_logs, public.app_settings, public.alerts,
  public.organization_members, public.hospital_blood_stocks
  from anon, authenticated;

-- Public reference data (no personal or medical data in these tables).
grant select on public.wilayas, public.communes to anon, authenticated;
create policy "hz_public_wilayas" on public.wilayas for select to anon, authenticated using (true);
create policy "hz_public_communes" on public.communes for select to anon, authenticated using (true);

-- 4. Column-safe public feed / directory / drives views ----------------------
-- urgent_cases contains contact_phone and slip_file_id: never grant anon SELECT
-- on the base table. Serve only the safe columns through this view.
create or replace view public.public_urgent_cases as
select id, code, wilaya_id, organization_id, place_name, blood_type, component,
       bags_needed, bags_pledged, bags_completed, verification_status, status,
       radar_radius_km, created_at, expires_at, is_demo
from public.urgent_cases
where status = 'open' and expires_at > now()
  and verification_status not in ('rejected', 'suspended');

grant select on public.public_urgent_cases to anon, authenticated;

create or replace view public.public_organizations as
select id, name_ar, name_fr, org_type, facility_kind, wilaya_id, commune_id,
       address, lat, lng, public_phone, opening_hours
from public.organizations
where verification_status = 'verified' and source = 'osm';

grant select on public.public_organizations to anon, authenticated;

create or replace view public.public_drives as
select id, code, organization_id, title_ar, title_fr, wilaya_id, lat, lng,
       address, starts_at, ends_at, target_donors
from public.blood_drives
where is_published = true and ends_at > now();

grant select on public.public_drives to anon, authenticated;

-- 5. Append-only audit log guard (also enforced by trg_audit_immutable) -------
revoke update, delete on public.audit_logs from anon, authenticated;
