import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  check,
  customType,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { OpeningHours } from "@/lib/hours";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});
const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

/* ---------------------------------- enums --------------------------------- */

export const bloodTypeEnum = pgEnum("blood_type_enum", ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]);
export const componentEnum = pgEnum("component_enum", ["whole_blood", "platelets", "plasma"]);
export const sexEnum = pgEnum("sex_enum", ["M", "F"]);
export const appRoleEnum = pgEnum("app_role_enum", ["citizen", "org_admin", "hospital_admin", "super_admin"]);
export const orgTypeEnum = pgEnum("org_type_enum", ["hospital_cts", "association", "youth_club", "red_crescent", "mosque"]);
export const facilityKindEnum = pgEnum("facility_kind_enum", ["cts", "chu", "eph", "ehs", "clinic"]);
export const verifyStatusEnum = pgEnum("verify_status_enum", ["pending", "verified", "rejected", "suspended"]);
export const caseStatusEnum = pgEnum("case_status_enum", ["open", "fulfilled", "expired", "cancelled"]);
export const pledgeStatusEnum = pgEnum("pledge_status_enum", ["on_the_way", "arrived", "completed", "cancelled"]);
export const stockLevelEnum = pgEnum("stock_level_enum", ["critical", "low", "stable"]);
export const alertKindEnum = pgEnum("alert_kind_enum", [
  "case_match",
  "pledge_new",
  "pledge_arrived",
  "donation_confirmed",
  "message",
  "case_to_verify",
  "case_verified",
  "case_rejected",
  "case_fulfilled",
  "case_expiring",
  "donor_released",
  "org_approved",
  "org_rejected",
  "broadcast",
]);
export const filePurposeEnum = pgEnum("file_purpose_enum", ["bon_de_sang", "org_proof"]);
export const reportStatusEnum = pgEnum("report_status_enum", ["open", "dismissed", "removed"]);

/* -------------------------------- geography ------------------------------- */

export const wilayas = pgTable(
  "wilayas",
  {
    id: smallint("id").primaryKey(),
    nameAr: text("name_ar").notNull(),
    nameFr: text("name_fr").notNull(),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
  },
  (t) => [check("wilayas_id_range", sql`${t.id} between 1 and 69`)],
);

export const communes = pgTable(
  "communes",
  {
    id: serial("id").primaryKey(),
    wilayaId: smallint("wilaya_id")
      .notNull()
      .references(() => wilayas.id, { onDelete: "restrict" }),
    nameAr: text("name_ar").notNull(),
    nameFr: text("name_fr").notNull(),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
  },
  (t) => [index("idx_communes_wilaya").on(t.wilayaId)],
);

/* --------------------------------- people --------------------------------- */

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fullName: text("full_name").notNull().default(""),
    phone: text("phone").unique(), // never selected by public queries
    googleSub: text("google_sub").unique(),
    role: appRoleEnum("role").notNull().default("citizen"),
    bloodType: bloodTypeEnum("blood_type"),
    sex: sexEnum("sex"),
    wilayaId: smallint("wilaya_id").references(() => wilayas.id),
    communeId: integer("commune_id").references(() => communes.id),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    givesPlatelets: boolean("gives_platelets").notNull().default(false),
    isDonorActive: boolean("is_donor_active").notNull().default(true),
    lastDonationAt: ts("last_donation_at"),
    nextEligibleAt: ts("next_eligible_at"),
    consentAcceptedAt: ts("consent_accepted_at"),
    consentVersion: text("consent_version"),
    locale: text("locale").notNull().default("ar"),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("idx_profiles_matching").on(t.wilayaId, t.bloodType, t.isDonorActive, t.nextEligibleAt),
    index("idx_profiles_geo").on(t.lat, t.lng),
  ],
);

export const otpCodes = pgTable(
  "otp_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    phone: text("phone").notNull(),
    codeHash: text("code_hash").notNull(),
    ipHash: text("ip_hash"),
    attempts: smallint("attempts").notNull().default(0),
    expiresAt: ts("expires_at").notNull(),
    consumedAt: ts("consumed_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("idx_otp_phone").on(t.phone, t.createdAt), index("idx_otp_ip").on(t.ipHash, t.createdAt)],
);

export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    expiresAt: ts("expires_at").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("idx_sessions_user").on(t.userId)],
);

/* ------------------------------ private files ------------------------------ */

export const privateFiles = pgTable("private_files", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: uuid("owner_id").references(() => profiles.id, { onDelete: "cascade" }),
  purpose: filePurposeEnum("purpose").notNull(),
  mime: text("mime").notNull(),
  size: integer("size").notNull(),
  bytes: bytea("bytes"),
  storageKey: text("storage_key"),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/* ------------------------------ organizations ------------------------------ */

export const organizations = pgTable(
  "organizations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    nameAr: text("name_ar").notNull(),
    nameFr: text("name_fr").notNull(),
    orgType: orgTypeEnum("org_type").notNull(),
    facilityKind: facilityKindEnum("facility_kind"),
    wilayaId: smallint("wilaya_id")
      .notNull()
      .references(() => wilayas.id),
    communeId: integer("commune_id").references(() => communes.id),
    address: text("address").notNull().default(""),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    publicPhone: text("public_phone"),
    openingHours: jsonb("opening_hours").$type<OpeningHours>().notNull().default({}),
    // "osm": imported directory entry nobody has claimed yet. "application": submitted through onboarding.
    source: text("source").notNull().default("application"),
    verificationStatus: verifyStatusEnum("verification_status").notNull().default("pending"),
    proofFileId: uuid("proof_file_id").references(() => privateFiles.id, { onDelete: "set null" }),
    appliedBy: uuid("applied_by").references(() => profiles.id, { onDelete: "set null" }),
    applicantNote: text("applicant_note"),
    verifiedBy: uuid("verified_by").references(() => profiles.id, { onDelete: "set null" }),
    verifiedAt: ts("verified_at"),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("idx_orgs_wilaya_type").on(t.wilayaId, t.orgType, t.verificationStatus),
    index("idx_orgs_status").on(t.verificationStatus, t.source),
  ],
);

export const organizationMembers = pgTable(
  "organization_members",
  {
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    memberRole: text("member_role").notNull().default("coordinator"),
    isActive: boolean("is_active").notNull().default(true),
    approvedAt: ts("approved_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.orgId, t.userId] }),
    index("idx_members_user").on(t.userId),
    check("member_role_values", sql`${t.memberRole} in ('coordinator','staff')`),
  ],
);

/* ------------------------------- urgent cases ------------------------------ */

export const urgentCases = pgTable(
  "urgent_cases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(), // short code printed in QR codes
    idempotencyKey: uuid("idempotency_key").notNull().unique().defaultRandom(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    organizationId: uuid("organization_id").references(() => organizations.id, { onDelete: "set null" }),
    placeName: text("place_name"), // hospital typed by hand when it is not in the directory
    wilayaId: smallint("wilaya_id")
      .notNull()
      .references(() => wilayas.id),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    bloodType: bloodTypeEnum("blood_type").notNull(),
    component: componentEnum("component").notNull().default("whole_blood"),
    bagsNeeded: smallint("bags_needed").notNull(),
    bagsPledged: smallint("bags_pledged").notNull().default(0),
    bagsCompleted: smallint("bags_completed").notNull().default(0),
    patientNote: text("patient_note"),
    contactPhone: text("contact_phone").notNull(), // only released after a pledge, and logged
    slipFileId: uuid("slip_file_id").references(() => privateFiles.id, { onDelete: "set null" }),
    verificationStatus: verifyStatusEnum("verification_status").notNull().default("pending"),
    verifiedBy: uuid("verified_by").references(() => profiles.id, { onDelete: "set null" }),
    verifiedByOrg: uuid("verified_by_org").references(() => organizations.id, { onDelete: "set null" }),
    verifiedAt: ts("verified_at"),
    status: caseStatusEnum("status").notNull().default("open"),
    radarRadiusKm: smallint("radar_radius_km").notNull().default(0),
    radarNotified: integer("radar_notified").notNull().default(0),
    radarNextAt: ts("radar_next_at"),
    expiryWarnedAt: ts("expiry_warned_at"),
    firstArrivalAt: ts("first_arrival_at"),
    expiresAt: ts("expires_at")
      .notNull()
      .default(sql`now() + interval '48 hours'`),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("idx_cases_feed").on(t.status, t.wilayaId, t.bloodType, t.expiresAt),
    index("idx_cases_creator").on(t.createdBy, t.createdAt),
    check("bags_needed_range", sql`${t.bagsNeeded} between 1 and 30`),
    check("bags_pledged_positive", sql`${t.bagsPledged} >= 0`),
    check("bags_completed_positive", sql`${t.bagsCompleted} >= 0`),
    check("patient_note_length", sql`char_length(${t.patientNote}) <= 300`),
  ],
);

export const casePledges = pgTable(
  "case_pledges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => urgentCases.id, { onDelete: "cascade" }),
    donorId: uuid("donor_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    idempotencyKey: uuid("idempotency_key").notNull().unique().defaultRandom(),
    status: pledgeStatusEnum("status").notNull().default("on_the_way"),
    verifiedBy: uuid("verified_by").references(() => profiles.id, { onDelete: "set null" }),
    createdAt: ts("created_at").notNull().defaultNow(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_pledge_case_donor").on(t.caseId, t.donorId), index("idx_pledges_donor").on(t.donorId, t.status)],
);

export const caseMessages = pgTable(
  "case_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    idempotencyKey: uuid("idempotency_key").notNull().unique().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => urgentCases.id, { onDelete: "cascade" }),
    // A thread is one donor talking to one family about one case.
    donorId: uuid("donor_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    senderId: uuid("sender_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("idx_messages_thread").on(t.caseId, t.donorId, t.createdAt),
    check("message_length", sql`char_length(${t.body}) between 1 and 500`),
  ],
);

export const caseReports = pgTable(
  "case_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => urgentCases.id, { onDelete: "cascade" }),
    reporterId: uuid("reporter_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    reason: text("reason").notNull(),
    status: reportStatusEnum("status").notNull().default("open"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_report_case_reporter").on(t.caseId, t.reporterId)],
);

/* ------------------------------- blood drives ------------------------------ */

export const bloodDrives = pgTable(
  "blood_drives",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    createdBy: uuid("created_by").references(() => profiles.id, { onDelete: "set null" }),
    titleAr: text("title_ar").notNull(),
    titleFr: text("title_fr").notNull(),
    wilayaId: smallint("wilaya_id")
      .notNull()
      .references(() => wilayas.id),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    address: text("address").notNull(),
    startsAt: ts("starts_at").notNull(),
    endsAt: ts("ends_at").notNull(),
    targetDonors: integer("target_donors").notNull().default(50),
    isPublished: boolean("is_published").notNull().default(true),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("idx_drives_upcoming").on(t.isPublished, t.endsAt),
    check("drive_time_order", sql`${t.endsAt} > ${t.startsAt}`),
    check("drive_target_positive", sql`${t.targetDonors} > 0`),
  ],
);

export const driveRegistrations = pgTable(
  "drive_registrations",
  {
    driveId: uuid("drive_id")
      .notNull()
      .references(() => bloodDrives.id, { onDelete: "cascade" }),
    donorId: uuid("donor_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    qrToken: uuid("qr_token").notNull().unique().defaultRandom(),
    idempotencyKey: uuid("idempotency_key").notNull().unique().defaultRandom(),
    checkedInAt: ts("checked_in_at"),
    checkedInBy: uuid("checked_in_by").references(() => profiles.id, { onDelete: "set null" }),
    donatedAt: ts("donated_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.driveId, t.donorId] }), index("idx_registrations_donor").on(t.donorId)],
);

/* -------------------------------- stock pulse ------------------------------ */

export const hospitalBloodStocks = pgTable(
  "hospital_blood_stocks",
  {
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    bloodType: bloodTypeEnum("blood_type").notNull(),
    stockLevel: stockLevelEnum("stock_level").notNull().default("stable"),
    updatedBy: uuid("updated_by").references(() => profiles.id, { onDelete: "set null" }),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.organizationId, t.bloodType] })],
);

/* ------------------------------ notifications ------------------------------ */

export type AlertPayload = {
  bloodType?: string;
  component?: string;
  placeAr?: string;
  placeFr?: string;
  wilayaAr?: string;
  wilayaFr?: string;
  km?: number;
  orgAr?: string;
  orgFr?: string;
  textAr?: string;
  textFr?: string;
};

export const alerts = pgTable(
  "alerts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    kind: alertKindEnum("kind").notNull(),
    caseId: uuid("case_id").references(() => urgentCases.id, { onDelete: "cascade" }),
    payload: jsonb("payload").$type<AlertPayload>().notNull().default({}),
    readAt: ts("read_at"),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("idx_alerts_user").on(t.userId, t.createdAt),
    // A donor is alerted once per case, no matter how many radar waves reach them.
    uniqueIndex("uq_alert_case_match")
      .on(t.userId, t.caseId)
      .where(sql`${t.kind} = 'case_match'`),
  ],
);

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("idx_push_user").on(t.userId)],
);

export const broadcasts = pgTable("broadcasts", {
  id: uuid("id").primaryKey().defaultRandom(),
  messageAr: text("message_ar").notNull(),
  messageFr: text("message_fr").notNull(),
  bloodType: bloodTypeEnum("blood_type"),
  wilayaId: smallint("wilaya_id").references(() => wilayas.id),
  createdBy: uuid("created_by").references(() => profiles.id, { onDelete: "set null" }),
  expiresAt: ts("expires_at").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: ts("created_at").notNull().defaultNow(),
});

/* ---------------------------------- system --------------------------------- */

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    // Deliberately not a foreign key: the trail must survive account deletion.
    actorId: uuid("actor_id"),
    action: text("action").notNull(),
    targetTable: text("target_table").notNull(),
    targetId: text("target_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("idx_audit_time").on(t.createdAt)],
);

export const appSettings = pgTable("app_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});
