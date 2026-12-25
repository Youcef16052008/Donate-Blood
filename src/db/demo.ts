import { readFile } from "node:fs/promises";
import path from "node:path";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  alerts,
  bloodDrives,
  caseMessages,
  casePledges,
  communes,
  driveRegistrations,
  hospitalBloodStocks,
  organizationMembers,
  organizations,
  privateFiles,
  profiles,
  urgentCases,
} from "@/db/schema";
import { BLOOD_TYPES, canGive, COOLDOWN_DAYS, type BloodComponent, type BloodType, type StockLevel } from "@/lib/blood";
import { distanceKm } from "@/lib/geo";
import { shortCode } from "@/server/cases";
import { runRadarWave } from "@/server/radar";
import { getSetting, setSetting } from "@/server/settings";

/**
 * Sample people, cases, stock and drives. Every row carries is_demo so the
 * whole set can be removed from the admin console before launch. Clubs and
 * people are fictional; phone numbers use the unassigned 0500 00 00 xx block.
 */

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export const PERSONAS = {
  donor: "+213500000001",
  family: "+213500000002",
  club: "+213500000003",
  hospital: "+213500000004",
  admin: "+213500000005",
} as const;
export type Persona = keyof typeof PERSONAS;

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MEN = [
  "محمد",
  "أمين",
  "ياسر",
  "بلال",
  "إلياس",
  "رياض",
  "وليد",
  "سفيان",
  "حمزة",
  "أيوب",
  "نسيم",
  "عماد",
  "فارس",
  "زكرياء",
  "مراد",
  "هشام",
];
const WOMEN = ["سارة", "إيمان", "نور", "ليلى", "خديجة", "مريم", "أميرة", "هاجر", "رانيا", "سمية", "وفاء", "نسرين"];
const FAMILY = ["بن علي", "بوزيد", "حداد", "سعيدي", "مزيان", "بلحاج", "عماري", "قاسمي", "بن يوسف", "خليفي", "زيتوني", "شريف"];
const TYPE_WEIGHTS: [BloodType, number][] = [
  ["O+", 34],
  ["A+", 27],
  ["B+", 14],
  ["O-", 8],
  ["A-", 6],
  ["AB+", 5],
  ["B-", 4],
  ["AB-", 2],
];
const DONORS_IN: Record<number, number> = {
  31: 28,
  16: 24,
  25: 13,
  19: 11,
  9: 11,
  23: 9,
  15: 9,
  5: 8,
  6: 8,
  13: 8,
  30: 7,
  27: 6,
  22: 6,
  47: 6,
  2: 5,
  29: 5,
  46: 5,
  68: 5,
  11: 4,
  1: 4,
};

const VERIFIED_CENTRES = [
  "Centre de transfusion sanguine d'Oran",
  "CHU d'Oran",
  "EHU 1er Novembre 1954",
  "Centre anti-cancer pour enfants, Misserghin",
  "CHU Mustapha Pacha",
  "CHU de Beni Messous",
  "CHU Ibn Badis",
  "CHU Saâdna Abdennour",
  "CHU Frantz Fanon",
  "CHU Nedir Mohamed",
  "CHU Dr Tidjani Damerdji",
  "CHU Benflis Touhami",
  "CHU Khelil Amrane",
  "Hôpital de Hassi Messaoud",
  "EPH Ibn Sina, Adrar",
  "CHU Mustapha Baghdadi",
  "Hôpital de Ghardaïa",
];

type DemoCase = {
  w: number;
  at: string;
  t: BloodType;
  c?: BloodComponent;
  need: number;
  done?: number;
  here?: number;
  way?: number;
  by?: "hospital" | "club";
  h: number;
  note?: string;
  family?: boolean;
  closed?: boolean;
};
const CASES: DemoCase[] = [
  {
    w: 31,
    at: "EHU 1er Novembre 1954",
    t: "O-",
    need: 5,
    done: 1,
    here: 1,
    way: 1,
    by: "hospital",
    h: 0.7,
    note: "عملية جراحية مستعجلة صباح الغد. مصلحة الجراحة العامة، الطابق الثاني.",
  },
  {
    w: 31,
    at: "Centre anti-cancer pour enfants, Misserghin",
    t: "A+",
    c: "platelets",
    need: 4,
    way: 1,
    by: "hospital",
    h: 2.1,
    note: "طفلة تتلقى العلاج الكيميائي وتحتاج صفائح دموية اليوم.",
  },
  {
    w: 31,
    at: "CHU d'Oran",
    t: "B+",
    need: 3,
    way: 1,
    h: 1.4,
    family: true,
    note: "والدتي في مصلحة أمراض الدم. شكرًا لكل من يستطيع المجيء.",
  },
  {
    w: 16,
    at: "CHU Mustapha Pacha",
    t: "AB-",
    need: 4,
    done: 1,
    by: "hospital",
    h: 3.2,
    note: "Intervention programmée demain à 8 h, service de chirurgie cardiaque.",
  },
  { w: 16, at: "CHU de Beni Messous", t: "O+", need: 6, done: 2, here: 1, way: 1, by: "hospital", h: 5 },
  { w: 25, at: "CHU Ibn Badis", t: "A-", need: 3, by: "club", h: 0.4, note: "نزيف بعد الولادة. مصلحة التوليد." },
  { w: 23, at: "CHU Ibn Rochd", t: "O-", need: 2, way: 1, h: 1.1 },
  { w: 19, at: "CHU Saâdna Abdennour", t: "B-", c: "platelets", need: 5, way: 2, by: "hospital", h: 7 },
  { w: 9, at: "CHU Frantz Fanon", t: "O+", need: 6, done: 2, here: 2, way: 2, by: "hospital", h: 10 },
  { w: 15, at: "CHU Nedir Mohamed", t: "A+", c: "plasma", need: 2, h: 4.3 },
  { w: 30, at: "Hôpital de Hassi Messaoud", t: "O-", need: 3, way: 1, by: "hospital", h: 2.6, note: "حادث مرور. قسم الاستعجالات." },
  { w: 11, at: "CHU Mustapha Baghdadi", t: "B+", need: 2, by: "hospital", h: 6.2 },
  { w: 5, at: "CHU Benflis Touhami", t: "AB+", need: 3, done: 1, by: "hospital", h: 12 },
  {
    w: 13,
    at: "CHU Dr Tidjani Damerdji",
    t: "A+",
    need: 4,
    here: 1,
    way: 1,
    h: 9,
    note: "Service d'hématologie. Merci d'appeler avant de venir.",
  },
  { w: 6, at: "CHU Khelil Amrane", t: "O+", need: 3, by: "hospital", h: 8 },
  { w: 47, at: "Hôpital de Ghardaïa", t: "O+", need: 2, h: 14 },
  { w: 1, at: "EPH Ibn Sina, Adrar", t: "A-", need: 2, by: "hospital", h: 3.4 },
  { w: 68, at: "Hôpital Bachir Rezig", t: "B+", need: 2, by: "club", h: 5.5 },
  { w: 65, at: "Hôpital Commandant Saâdaoui El Mokhtar", t: "O+", need: 3, h: 2 },
  { w: 2, at: "Hôpital Ouled Mohamed", t: "A+", need: 2, h: 6.8 },
  { w: 31, at: "CHU d'Oran", t: "O+", need: 2, done: 2, by: "hospital", h: 26, closed: true },
];

const CLUBS = [
  {
    w: 31,
    ar: "نادي الحياة، جامعة وهران",
    fr: "Club El Hayat, Université d'Oran",
    type: "youth_club" as const,
    past: [31, 4],
    next: [[3, 34]],
  },
  {
    w: 25,
    ar: "جمعية قطرة أمل، قسنطينة",
    fr: "Association Goutte d'espoir, Constantine",
    type: "association" as const,
    past: [22, 9],
    next: [[5, 18]],
  },
  {
    w: 19,
    ar: "نادي إيثار، جامعة سطيف",
    fr: "Club Ithar, Université de Sétif",
    type: "youth_club" as const,
    past: [26, 12],
    next: [[12, 9]],
  },
  {
    w: 16,
    ar: "نادي نبض، كلية الطب بالجزائر",
    fr: "Club Nabd, Faculté de médecine d'Alger",
    type: "youth_club" as const,
    past: [28, 6],
    next: [[8, 27]],
  },
  {
    w: 30,
    ar: "جمعية نبض الجنوب، ورقلة",
    fr: "Association Nabd El Djanoub, Ouargla",
    type: "association" as const,
    past: [11, 17],
    next: [[6, 12]],
  },
  {
    w: 15,
    ar: "نادي تويزة، جامعة تيزي وزو",
    fr: "Club Tiwizi, Université de Tizi Ouzou",
    type: "youth_club" as const,
    past: [19, 20],
    next: [[15, 6]],
  },
  { w: 68, ar: "شباب الخير، بوسعادة", fr: "Jeunesse El Kheir, Bou Saâda", type: "association" as const, past: [8, 23], next: [] },
];

export async function seedDemo() {
  if (await getSetting("demo_anchor")) return;
  if (await getSetting("demo_removed")) return;
  // A crashed first boot must not leave partial demo rows that break the next boot.
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(profiles).where(eq(profiles.isDemo, true));
  if (n > 0) return;
  const rand = rng(690);
  const oneOf = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)];
  const now = Date.now();
  const ago = (h: number) => new Date(now - h * HOUR);

  /* people ----------------------------------------------------------------- */
  const places = await db.select().from(communes);
  const inWilaya = (w: number) => places.filter((p) => p.wilayaId === w);
  const oran = inWilaya(31).find((c) => c.nameFr === "Oran") ?? inWilaya(31)[0];
  const consent = { consentAcceptedAt: ago(24 * 40), consentVersion: "2026-1", isDemo: true };
  const home = { wilayaId: 31, communeId: oran.id, lat: oran.lat, lng: oran.lng };

  const personas = await db
    .insert(profiles)
    .values([
      {
        fullName: "ياسين بلقاسم",
        phone: PERSONAS.donor,
        role: "citizen",
        bloodType: "O+",
        sex: "M",
        givesPlatelets: true,
        lastDonationAt: ago(24 * 142),
        nextEligibleAt: ago(24 * 52),
        ...home,
        ...consent,
      },
      { fullName: "أمال قادري", phone: PERSONAS.family, role: "citizen", bloodType: "A+", sex: "F", ...home, ...consent },
      { fullName: "سارة بن عودة", phone: PERSONAS.club, role: "org_admin", bloodType: "B+", sex: "F", ...home, ...consent },
      {
        fullName: "كريم زروقي",
        phone: PERSONAS.hospital,
        role: "hospital_admin",
        bloodType: "O-",
        sex: "M",
        isDonorActive: false,
        ...home,
        ...consent,
      },
      {
        fullName: "نادية حمدي",
        phone: PERSONAS.admin,
        role: "super_admin",
        bloodType: "AB+",
        sex: "F",
        isDonorActive: false,
        ...home,
        ...consent,
      },
    ])
    .returning();
  const [donor, family, club, hospital, admin] = personas;

  const weighted = () => {
    let r = rand() * 100;
    for (const [t, w] of TYPE_WEIGHTS) if ((r -= w) < 0) return t;
    return "O+" as BloodType;
  };
  const crowd: (typeof profiles.$inferInsert)[] = [];
  for (let w = 1; w <= 69; w++) {
    const towns = inWilaya(w);
    for (let i = 0; i < (DONORS_IN[w] ?? 2); i++) {
      const town = w === 31 && i < 16 ? oran : oneOf(towns);
      const sex = rand() < 0.62 ? "M" : "F";
      const resting = rand() < 0.2;
      const last = resting ? now - rand() * 60 * DAY : now - (130 + rand() * 200) * DAY;
      crowd.push({
        fullName: `${oneOf(sex === "M" ? MEN : WOMEN)} ${oneOf(FAMILY)}`,
        bloodType: weighted(),
        sex,
        wilayaId: w,
        communeId: town.id,
        lat: town.lat + (rand() - 0.5) * 0.04,
        lng: town.lng + (rand() - 0.5) * 0.04,
        givesPlatelets: rand() < 0.4,
        lastDonationAt: new Date(last),
        nextEligibleAt: new Date(last + COOLDOWN_DAYS[sex] * DAY),
        ...consent,
      });
    }
  }
  const donors = await db.insert(profiles).values(crowd).returning();

  /* verified centres, hours and stock --------------------------------------- */
  const centres = await db
    .update(organizations)
    .set({
      verificationStatus: "verified",
      verifiedBy: admin.id,
      verifiedAt: ago(24 * 20),
      isDemo: true,
      openingHours: {
        weekdays: [["08:00", "16:30"]],
        weekend: [["09:00", "13:00"]],
        ramadan: [
          ["09:30", "14:30"],
          ["20:30", "00:30"],
        ],
      },
    })
    .where(and(eq(organizations.source, "osm"), inArray(organizations.nameFr, VERIFIED_CENTRES)))
    .returning();
  await db
    .update(organizations)
    .set({ openingHours: { always: true } })
    .where(and(eq(organizations.isDemo, true), eq(organizations.nameFr, "CHU Mustapha Pacha")));
  const stockRows = centres.flatMap((o) =>
    BLOOD_TYPES.map((bloodType) => {
      const rare = bloodType.endsWith("-");
      const r = rand();
      const stockLevel: StockLevel = rare
        ? r < 0.42
          ? "critical"
          : r < 0.8
            ? "low"
            : "stable"
        : r < 0.1
          ? "critical"
          : r < 0.42
            ? "low"
            : "stable";
      return { organizationId: o.id, bloodType, stockLevel, updatedAt: ago(0.4 + rand() * 9), updatedBy: hospital.id };
    }),
  );
  await db.insert(hospitalBloodStocks).values(stockRows);
  const cts = centres.find((o) => o.nameFr === "Centre de transfusion sanguine d'Oran")!;
  const ehu = centres.find((o) => o.nameFr === "EHU 1er Novembre 1954")!;

  /* clubs ------------------------------------------------------------------- */
  const clubs = await db
    .insert(organizations)
    .values(
      CLUBS.map((c) => {
        const town = inWilaya(c.w).find((p) => p.nameFr === c.fr.split(/, |d'|de /).pop()) ?? inWilaya(c.w)[0];
        return {
          nameAr: c.ar,
          nameFr: c.fr,
          orgType: c.type,
          wilayaId: c.w,
          communeId: town.id,
          address: c.fr.split(", ")[1] ?? "",
          lat: town.lat,
          lng: town.lng,
          source: "demo",
          verificationStatus: "verified" as const,
          verifiedBy: admin.id,
          verifiedAt: ago(24 * 30),
          isDemo: true,
        };
      }),
    )
    .returning();
  await db.insert(organizationMembers).values([
    { orgId: clubs[0].id, userId: club.id },
    { orgId: cts.id, userId: hospital.id },
    { orgId: ehu.id, userId: hospital.id },
  ]);

  /* urgent cases ------------------------------------------------------------- */
  const asset = (name: string) => readFile(path.join(process.cwd(), "assets", name));
  const slip = await asset("specimen-bon.png");
  const directory = await db.select().from(organizations).where(eq(organizations.source, "osm"));
  const busy = new Set<string>();
  const openIds: string[] = [];

  for (const [i, c] of CASES.entries()) {
    const place = directory.find((o) => o.wilayaId === c.w && o.nameFr === c.at)!;
    const createdAt = ago(c.h);
    const author = c.family ? family : c.by === "hospital" && c.w === 31 ? hospital : donors.filter((d) => d.wilayaId === c.w)[0];
    const localClub = clubs.find((o) => o.wilayaId === c.w);
    const verifier = c.by === "hospital" ? place : c.by === "club" ? localClub : undefined;
    const [file] =
      c.family || (!c.by && i % 2 === 0)
        ? await db
            .insert(privateFiles)
            .values({ ownerId: author.id, purpose: "bon_de_sang", mime: "image/png", size: slip.length, bytes: slip })
            .returning({ id: privateFiles.id })
        : [];
    const [row] = await db
      .insert(urgentCases)
      .values({
        code: shortCode(),
        createdBy: author.id,
        organizationId: place.id,
        wilayaId: c.w,
        lat: place.lat,
        lng: place.lng,
        bloodType: c.t,
        component: c.c ?? "whole_blood",
        bagsNeeded: c.need,
        patientNote: c.note ?? null,
        contactPhone: `+2135000000${String(20 + i).padStart(2, "0")}`,
        slipFileId: file?.id ?? null,
        verificationStatus: verifier ? "verified" : "pending",
        verifiedByOrg: verifier?.id ?? null,
        verifiedBy: c.by === "club" ? club.id : verifier ? hospital.id : null,
        verifiedAt: verifier ? new Date(createdAt.getTime() + 12 * 60_000) : null,
        createdAt,
        expiresAt: new Date(createdAt.getTime() + 48 * HOUR),
        isDemo: true,
      })
      .returning();

    const reach = donors
      .filter((d) => !busy.has(d.id) && d.bloodType && canGive(d.bloodType, c.t, c.c ?? "whole_blood") && d.id !== author.id)
      .sort((a, b) => distanceKm({ lat: a.lat!, lng: a.lng! }, place) - distanceKm({ lat: b.lat!, lng: b.lng! }, place));
    const steps = [
      ...Array<"completed">(c.done ?? 0).fill("completed"),
      ...Array<"arrived">(c.here ?? 0).fill("arrived"),
      ...Array<"on_the_way">(c.way ?? 0).fill("on_the_way"),
    ];
    for (const [k, status] of steps.entries()) {
      const d = reach[k];
      if (!d) break;
      busy.add(d.id);
      const at = new Date(createdAt.getTime() + (8 + k * 11) * 60_000);
      await db.insert(casePledges).values({ caseId: row.id, donorId: d.id, status, createdAt: at, updatedAt: at });
      if (status === "completed") {
        await db
          .update(profiles)
          .set({ lastDonationAt: at, nextEligibleAt: new Date(at.getTime() + COOLDOWN_DAYS[d.sex ?? "M"] * DAY) })
          .where(eq(profiles.id, d.id));
      }
      if (c.family && k === 0) {
        const say = (senderId: string, body: string, m: number) => ({
          caseId: row.id,
          donorId: d.id,
          senderId,
          body,
          createdAt: new Date(createdAt.getTime() + m * 60_000),
        });
        await db
          .insert(caseMessages)
          .values([
            say(d.id, "السلام عليكم، زمرتي متوافقة وأنا قريب من المستشفى. أصل بعد نصف ساعة.", 21),
            say(family.id, "وعليكم السلام، بارك الله فيك. مصلحة أمراض الدم، الطابق الأول. أنتظرك عند المدخل.", 24),
          ]);
      }
    }
    if (c.done || c.here) {
      await db
        .update(urgentCases)
        .set({ firstArrivalAt: new Date(createdAt.getTime() + (24 + i * 3) * 60_000) })
        .where(eq(urgentCases.id, row.id));
    }
    if (!c.closed) openIds.push(row.id);
  }
  for (const id of openIds) await runRadarWave(id, { silent: true });
  await db.insert(alerts).values([
    { userId: donor.id, kind: "donation_confirmed", payload: {}, readAt: ago(24 * 141), createdAt: ago(24 * 142) },
    {
      userId: family.id,
      kind: "pledge_new",
      caseId: openIds[2],
      payload: { bloodType: "B+", placeAr: "المركز الاستشفائي الجامعي وهران", placeFr: "CHU d'Oran" },
      createdAt: ago(1.2),
    },
  ]);

  /* drives ------------------------------------------------------------------- */
  const startOfDay = new Date(Math.floor((now + HOUR) / DAY) * DAY - HOUR).getTime();
  for (const [i, c] of CLUBS.entries()) {
    const org = clubs[i];
    const near = donors.filter((d) => d.wilayaId === c.w).concat(donors.filter((d) => d.wilayaId !== c.w).sort(() => rand() - 0.5));
    const make = (start: number, target: number) => ({
      code: shortCode(),
      organizationId: org.id,
      createdBy: i === 0 ? club.id : admin.id,
      wilayaId: c.w,
      lat: org.lat,
      lng: org.lng,
      titleAr: i % 2 ? "يوم مفتوح للتبرّع بالدم" : "حملة التبرّع بالدم للطلبة والعائلات",
      titleFr: i % 2 ? "Journée portes ouvertes du don de sang" : "Collecte de sang pour les étudiants et les familles",
      address: org.address,
      startsAt: new Date(start),
      endsAt: new Date(start + 7 * HOUR),
      targetDonors: target,
      isDemo: true,
    });
    const [count, daysAgo] = c.past;
    const [past] = await db
      .insert(bloodDrives)
      .values(make(startOfDay - daysAgo * DAY + 9 * HOUR, 60))
      .returning();
    await db.insert(driveRegistrations).values(
      near.slice(0, count).map((d, k) => {
        const at = new Date(past.startsAt.getTime() + k * 9 * 60_000);
        return {
          driveId: past.id,
          donorId: d.id,
          checkedInAt: at,
          checkedInBy: past.createdBy,
          donatedAt: k % 7 === 3 ? null : new Date(at.getTime() + 25 * 60_000),
        };
      }),
    );
    for (const [inDays, joined] of c.next) {
      const [next] = await db
        .insert(bloodDrives)
        .values(make(startOfDay + inDays * DAY + 9 * HOUR, 50 + (i % 3) * 25))
        .returning();
      const rows = near.slice(0, joined).map((d) => ({ driveId: next.id, donorId: d.id }));
      if (i === 0) rows.push({ driveId: next.id, donorId: donor.id });
      await db.insert(driveRegistrations).values(rows);
    }
  }

  /* one application waiting for review --------------------------------------- */
  const applicant = donors.find((d) => d.wilayaId === 27)!;
  const proof = await asset("specimen-agrement.png");
  const [proofFile] = await db
    .insert(privateFiles)
    .values({ ownerId: applicant.id, purpose: "org_proof", mime: "image/png", size: proof.length, bytes: proof })
    .returning({ id: privateFiles.id });
  await db.insert(organizations).values({
    nameAr: "نادي الأمل، جامعة مستغانم",
    nameFr: "Club El Amel, Université de Mostaganem",
    orgType: "youth_club",
    wilayaId: 27,
    communeId: applicant.communeId,
    address: "Campus Kharouba",
    lat: applicant.lat!,
    lng: applicant.lng!,
    proofFileId: proofFile.id,
    appliedBy: applicant.id,
    isDemo: true,
    applicantNote: "ننظّم حملتين في السنة مع مركز نقل الدم بمستغانم منذ 2022.",
  });
  await setSetting("demo_anchor", new Date().toISOString());
}

/** Clears every sample row and returns real hospitals to their unclaimed state. */
export async function removeDemo(keepUserId: string) {
  await db.transaction(async (tx) => {
    await tx.execute(sql`delete from urgent_cases where is_demo`);
    await tx.execute(sql`delete from blood_drives where is_demo`);
    await tx.execute(sql`delete from broadcasts where is_demo`);
    await tx.execute(
      sql`delete from hospital_blood_stocks s using organizations o where o.id = s.organization_id and o.is_demo and o.source = 'osm'`,
    );
    await tx.execute(sql`delete from organization_members m using organizations o where o.id = m.org_id and o.is_demo`);
    await tx.execute(
      sql`update organizations set verification_status = 'pending', verified_at = null, verified_by = null, opening_hours = '{}'::jsonb, is_demo = false where is_demo and source = 'osm'`,
    );
    await tx.execute(sql`delete from organizations where is_demo`);
    await tx.execute(sql`delete from profiles where is_demo and id <> ${keepUserId}`);
  });
  await setSetting("demo_removed", new Date().toISOString());
  await setSetting("demo_anchor", null);
}
