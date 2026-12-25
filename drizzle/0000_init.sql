CREATE TYPE "public"."alert_kind_enum" AS ENUM('case_match', 'pledge_new', 'pledge_arrived', 'donation_confirmed', 'message', 'case_to_verify', 'case_verified', 'case_rejected', 'case_fulfilled', 'case_expiring', 'donor_released', 'org_approved', 'org_rejected', 'broadcast');--> statement-breakpoint
CREATE TYPE "public"."app_role_enum" AS ENUM('citizen', 'org_admin', 'hospital_admin', 'super_admin');--> statement-breakpoint
CREATE TYPE "public"."blood_type_enum" AS ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');--> statement-breakpoint
CREATE TYPE "public"."case_status_enum" AS ENUM('open', 'fulfilled', 'expired', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."component_enum" AS ENUM('whole_blood', 'platelets', 'plasma');--> statement-breakpoint
CREATE TYPE "public"."facility_kind_enum" AS ENUM('cts', 'chu', 'eph', 'ehs', 'clinic');--> statement-breakpoint
CREATE TYPE "public"."file_purpose_enum" AS ENUM('bon_de_sang', 'org_proof');--> statement-breakpoint
CREATE TYPE "public"."org_type_enum" AS ENUM('hospital_cts', 'association', 'youth_club', 'red_crescent', 'mosque');--> statement-breakpoint
CREATE TYPE "public"."pledge_status_enum" AS ENUM('on_the_way', 'arrived', 'completed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."report_status_enum" AS ENUM('open', 'dismissed', 'removed');--> statement-breakpoint
CREATE TYPE "public"."sex_enum" AS ENUM('M', 'F');--> statement-breakpoint
CREATE TYPE "public"."stock_level_enum" AS ENUM('critical', 'low', 'stable');--> statement-breakpoint
CREATE TYPE "public"."verify_status_enum" AS ENUM('pending', 'verified', 'rejected', 'suspended');--> statement-breakpoint
CREATE TABLE "alerts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"kind" "alert_kind_enum" NOT NULL,
	"case_id" uuid,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "app_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"actor_id" uuid,
	"action" text NOT NULL,
	"target_table" text NOT NULL,
	"target_id" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "blood_drives" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"organization_id" uuid NOT NULL,
	"created_by" uuid,
	"title_ar" text NOT NULL,
	"title_fr" text NOT NULL,
	"wilaya_id" smallint NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"address" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"target_donors" integer DEFAULT 50 NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "blood_drives_code_unique" UNIQUE("code"),
	CONSTRAINT "drive_time_order" CHECK ("blood_drives"."ends_at" > "blood_drives"."starts_at"),
	CONSTRAINT "drive_target_positive" CHECK ("blood_drives"."target_donors" > 0)
);
--> statement-breakpoint
CREATE TABLE "broadcasts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message_ar" text NOT NULL,
	"message_fr" text NOT NULL,
	"blood_type" "blood_type_enum",
	"wilaya_id" smallint,
	"created_by" uuid,
	"expires_at" timestamp with time zone NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "case_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"idempotency_key" uuid DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"donor_id" uuid NOT NULL,
	"sender_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "case_messages_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "message_length" CHECK (char_length("case_messages"."body") between 1 and 500)
);
--> statement-breakpoint
CREATE TABLE "case_pledges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"donor_id" uuid NOT NULL,
	"idempotency_key" uuid DEFAULT gen_random_uuid() NOT NULL,
	"status" "pledge_status_enum" DEFAULT 'on_the_way' NOT NULL,
	"verified_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "case_pledges_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "case_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"case_id" uuid NOT NULL,
	"reporter_id" uuid NOT NULL,
	"reason" text NOT NULL,
	"status" "report_status_enum" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "communes" (
	"id" serial PRIMARY KEY NOT NULL,
	"wilaya_id" smallint NOT NULL,
	"name_ar" text NOT NULL,
	"name_fr" text NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "drive_registrations" (
	"drive_id" uuid NOT NULL,
	"donor_id" uuid NOT NULL,
	"qr_token" uuid DEFAULT gen_random_uuid() NOT NULL,
	"idempotency_key" uuid DEFAULT gen_random_uuid() NOT NULL,
	"checked_in_at" timestamp with time zone,
	"checked_in_by" uuid,
	"donated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "drive_registrations_drive_id_donor_id_pk" PRIMARY KEY("drive_id","donor_id"),
	CONSTRAINT "drive_registrations_qr_token_unique" UNIQUE("qr_token"),
	CONSTRAINT "drive_registrations_idempotency_key_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
CREATE TABLE "hospital_blood_stocks" (
	"organization_id" uuid NOT NULL,
	"blood_type" "blood_type_enum" NOT NULL,
	"stock_level" "stock_level_enum" DEFAULT 'stable' NOT NULL,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hospital_blood_stocks_organization_id_blood_type_pk" PRIMARY KEY("organization_id","blood_type")
);
--> statement-breakpoint
CREATE TABLE "organization_members" (
	"org_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"member_role" text DEFAULT 'coordinator' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"approved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "organization_members_org_id_user_id_pk" PRIMARY KEY("org_id","user_id"),
	CONSTRAINT "member_role_values" CHECK ("organization_members"."member_role" in ('coordinator','staff'))
);
--> statement-breakpoint
CREATE TABLE "organizations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name_ar" text NOT NULL,
	"name_fr" text NOT NULL,
	"org_type" "org_type_enum" NOT NULL,
	"facility_kind" "facility_kind_enum",
	"wilaya_id" smallint NOT NULL,
	"commune_id" integer,
	"address" text DEFAULT '' NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"public_phone" text,
	"opening_hours" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"source" text DEFAULT 'application' NOT NULL,
	"verification_status" "verify_status_enum" DEFAULT 'pending' NOT NULL,
	"proof_file_id" uuid,
	"applied_by" uuid,
	"applicant_note" text,
	"verified_by" uuid,
	"verified_at" timestamp with time zone,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "otp_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"phone" text NOT NULL,
	"code_hash" text NOT NULL,
	"ip_hash" text,
	"attempts" smallint DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "private_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid,
	"purpose" "file_purpose_enum" NOT NULL,
	"mime" text NOT NULL,
	"size" integer NOT NULL,
	"bytes" "bytea",
	"storage_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_name" text DEFAULT '' NOT NULL,
	"phone" text,
	"google_sub" text,
	"role" "app_role_enum" DEFAULT 'citizen' NOT NULL,
	"blood_type" "blood_type_enum",
	"sex" "sex_enum",
	"wilaya_id" smallint,
	"commune_id" integer,
	"lat" double precision,
	"lng" double precision,
	"gives_platelets" boolean DEFAULT false NOT NULL,
	"is_donor_active" boolean DEFAULT true NOT NULL,
	"last_donation_at" timestamp with time zone,
	"next_eligible_at" timestamp with time zone,
	"consent_accepted_at" timestamp with time zone,
	"consent_version" text,
	"locale" text DEFAULT 'ar' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_phone_unique" UNIQUE("phone"),
	CONSTRAINT "profiles_google_sub_unique" UNIQUE("google_sub")
);
--> statement-breakpoint
CREATE TABLE "push_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "push_subscriptions_endpoint_unique" UNIQUE("endpoint")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "urgent_cases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"idempotency_key" uuid DEFAULT gen_random_uuid() NOT NULL,
	"created_by" uuid NOT NULL,
	"organization_id" uuid,
	"place_name" text,
	"wilaya_id" smallint NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	"blood_type" "blood_type_enum" NOT NULL,
	"component" "component_enum" DEFAULT 'whole_blood' NOT NULL,
	"bags_needed" smallint NOT NULL,
	"bags_pledged" smallint DEFAULT 0 NOT NULL,
	"bags_completed" smallint DEFAULT 0 NOT NULL,
	"patient_note" text,
	"contact_phone" text NOT NULL,
	"slip_file_id" uuid,
	"verification_status" "verify_status_enum" DEFAULT 'pending' NOT NULL,
	"verified_by" uuid,
	"verified_by_org" uuid,
	"verified_at" timestamp with time zone,
	"status" "case_status_enum" DEFAULT 'open' NOT NULL,
	"radar_radius_km" smallint DEFAULT 0 NOT NULL,
	"radar_notified" integer DEFAULT 0 NOT NULL,
	"radar_next_at" timestamp with time zone,
	"expiry_warned_at" timestamp with time zone,
	"first_arrival_at" timestamp with time zone,
	"expires_at" timestamp with time zone DEFAULT now() + interval '48 hours' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "urgent_cases_code_unique" UNIQUE("code"),
	CONSTRAINT "urgent_cases_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "bags_needed_range" CHECK ("urgent_cases"."bags_needed" between 1 and 30),
	CONSTRAINT "bags_pledged_positive" CHECK ("urgent_cases"."bags_pledged" >= 0),
	CONSTRAINT "bags_completed_positive" CHECK ("urgent_cases"."bags_completed" >= 0),
	CONSTRAINT "patient_note_length" CHECK (char_length("urgent_cases"."patient_note") <= 300)
);
--> statement-breakpoint
CREATE TABLE "wilayas" (
	"id" smallint PRIMARY KEY NOT NULL,
	"name_ar" text NOT NULL,
	"name_fr" text NOT NULL,
	"lat" double precision NOT NULL,
	"lng" double precision NOT NULL,
	CONSTRAINT "wilayas_id_range" CHECK ("wilayas"."id" between 1 and 69)
);
--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "alerts" ADD CONSTRAINT "alerts_case_id_urgent_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."urgent_cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blood_drives" ADD CONSTRAINT "blood_drives_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blood_drives" ADD CONSTRAINT "blood_drives_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "blood_drives" ADD CONSTRAINT "blood_drives_wilaya_id_wilayas_id_fk" FOREIGN KEY ("wilaya_id") REFERENCES "public"."wilayas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broadcasts" ADD CONSTRAINT "broadcasts_wilaya_id_wilayas_id_fk" FOREIGN KEY ("wilaya_id") REFERENCES "public"."wilayas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "broadcasts" ADD CONSTRAINT "broadcasts_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_messages" ADD CONSTRAINT "case_messages_case_id_urgent_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."urgent_cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_messages" ADD CONSTRAINT "case_messages_donor_id_profiles_id_fk" FOREIGN KEY ("donor_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_messages" ADD CONSTRAINT "case_messages_sender_id_profiles_id_fk" FOREIGN KEY ("sender_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_pledges" ADD CONSTRAINT "case_pledges_case_id_urgent_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."urgent_cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_pledges" ADD CONSTRAINT "case_pledges_donor_id_profiles_id_fk" FOREIGN KEY ("donor_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_pledges" ADD CONSTRAINT "case_pledges_verified_by_profiles_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_reports" ADD CONSTRAINT "case_reports_case_id_urgent_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."urgent_cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "case_reports" ADD CONSTRAINT "case_reports_reporter_id_profiles_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "communes" ADD CONSTRAINT "communes_wilaya_id_wilayas_id_fk" FOREIGN KEY ("wilaya_id") REFERENCES "public"."wilayas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drive_registrations" ADD CONSTRAINT "drive_registrations_drive_id_blood_drives_id_fk" FOREIGN KEY ("drive_id") REFERENCES "public"."blood_drives"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drive_registrations" ADD CONSTRAINT "drive_registrations_donor_id_profiles_id_fk" FOREIGN KEY ("donor_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drive_registrations" ADD CONSTRAINT "drive_registrations_checked_in_by_profiles_id_fk" FOREIGN KEY ("checked_in_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hospital_blood_stocks" ADD CONSTRAINT "hospital_blood_stocks_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hospital_blood_stocks" ADD CONSTRAINT "hospital_blood_stocks_updated_by_profiles_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_members" ADD CONSTRAINT "organization_members_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_wilaya_id_wilayas_id_fk" FOREIGN KEY ("wilaya_id") REFERENCES "public"."wilayas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_commune_id_communes_id_fk" FOREIGN KEY ("commune_id") REFERENCES "public"."communes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_proof_file_id_private_files_id_fk" FOREIGN KEY ("proof_file_id") REFERENCES "public"."private_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_applied_by_profiles_id_fk" FOREIGN KEY ("applied_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_verified_by_profiles_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "private_files" ADD CONSTRAINT "private_files_owner_id_profiles_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_wilaya_id_wilayas_id_fk" FOREIGN KEY ("wilaya_id") REFERENCES "public"."wilayas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_commune_id_communes_id_fk" FOREIGN KEY ("commune_id") REFERENCES "public"."communes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "urgent_cases" ADD CONSTRAINT "urgent_cases_created_by_profiles_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "urgent_cases" ADD CONSTRAINT "urgent_cases_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "urgent_cases" ADD CONSTRAINT "urgent_cases_wilaya_id_wilayas_id_fk" FOREIGN KEY ("wilaya_id") REFERENCES "public"."wilayas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "urgent_cases" ADD CONSTRAINT "urgent_cases_slip_file_id_private_files_id_fk" FOREIGN KEY ("slip_file_id") REFERENCES "public"."private_files"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "urgent_cases" ADD CONSTRAINT "urgent_cases_verified_by_profiles_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "urgent_cases" ADD CONSTRAINT "urgent_cases_verified_by_org_organizations_id_fk" FOREIGN KEY ("verified_by_org") REFERENCES "public"."organizations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_alerts_user" ON "alerts" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_alert_case_match" ON "alerts" USING btree ("user_id","case_id") WHERE "alerts"."kind" = 'case_match';--> statement-breakpoint
CREATE INDEX "idx_audit_time" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_drives_upcoming" ON "blood_drives" USING btree ("is_published","ends_at");--> statement-breakpoint
CREATE INDEX "idx_messages_thread" ON "case_messages" USING btree ("case_id","donor_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_pledge_case_donor" ON "case_pledges" USING btree ("case_id","donor_id");--> statement-breakpoint
CREATE INDEX "idx_pledges_donor" ON "case_pledges" USING btree ("donor_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_report_case_reporter" ON "case_reports" USING btree ("case_id","reporter_id");--> statement-breakpoint
CREATE INDEX "idx_communes_wilaya" ON "communes" USING btree ("wilaya_id");--> statement-breakpoint
CREATE INDEX "idx_registrations_donor" ON "drive_registrations" USING btree ("donor_id");--> statement-breakpoint
CREATE INDEX "idx_members_user" ON "organization_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_orgs_wilaya_type" ON "organizations" USING btree ("wilaya_id","org_type","verification_status");--> statement-breakpoint
CREATE INDEX "idx_orgs_status" ON "organizations" USING btree ("verification_status","source");--> statement-breakpoint
CREATE INDEX "idx_otp_phone" ON "otp_codes" USING btree ("phone","created_at");--> statement-breakpoint
CREATE INDEX "idx_otp_ip" ON "otp_codes" USING btree ("ip_hash","created_at");--> statement-breakpoint
CREATE INDEX "idx_profiles_matching" ON "profiles" USING btree ("wilaya_id","blood_type","is_donor_active","next_eligible_at");--> statement-breakpoint
CREATE INDEX "idx_profiles_geo" ON "profiles" USING btree ("lat","lng");--> statement-breakpoint
CREATE INDEX "idx_push_user" ON "push_subscriptions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_sessions_user" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_cases_feed" ON "urgent_cases" USING btree ("status","wilaya_id","blood_type","expires_at");--> statement-breakpoint
CREATE INDEX "idx_cases_creator" ON "urgent_cases" USING btree ("created_by","created_at");