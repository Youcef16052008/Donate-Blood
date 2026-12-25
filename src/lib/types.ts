import type { BloodComponent, BloodType, StockLevel } from "./blood";
import type { OpeningHours } from "./hours";

export type Role = "citizen" | "org_admin" | "hospital_admin" | "super_admin";
export type VerifyStatus = "pending" | "verified" | "rejected" | "suspended";
export type CaseStatus = "open" | "fulfilled" | "expired" | "cancelled";
export type PledgeStatus = "on_the_way" | "arrived" | "completed" | "cancelled";
export type OrgType = "hospital_cts" | "association" | "youth_club" | "red_crescent" | "mosque";
export type FacilityKind = "cts" | "chu" | "eph" | "ehs" | "clinic";

/** Public shape of a case. Contact phone and slip are deliberately absent. */
export type CaseView = {
  id: string;
  code: string;
  bloodType: BloodType;
  component: BloodComponent;
  bagsNeeded: number;
  bagsPledged: number;
  bagsCompleted: number;
  wilayaId: number;
  wilayaAr: string;
  wilayaFr: string;
  orgId: string | null;
  placeAr: string;
  placeFr: string;
  lat: number;
  lng: number;
  note: string | null;
  verification: VerifyStatus;
  verifiedByAr: string | null;
  verifiedByFr: string | null;
  verifiedByType: OrgType | null;
  status: CaseStatus;
  radarRadiusKm: number;
  radarNotified: number;
  radarNextAt: string | null;
  createdAt: string;
  expiresAt: string;
  isDemo: boolean;
};

export type CentreView = {
  id: string;
  nameAr: string;
  nameFr: string;
  kind: FacilityKind;
  wilayaId: number;
  communeAr: string | null;
  communeFr: string | null;
  address: string;
  lat: number;
  lng: number;
  phone: string | null;
  hours: OpeningHours;
  verified: boolean;
  isDemo: boolean;
  stock: Partial<Record<BloodType, StockLevel>>;
  stockUpdatedAt: string | null;
};

export type WilayaView = { id: number; ar: string; fr: string; lat: number; lng: number };

export type DriveView = {
  id: string;
  code: string;
  titleAr: string;
  titleFr: string;
  orgId: string;
  orgAr: string;
  orgFr: string;
  orgType: OrgType;
  wilayaId: number;
  wilayaAr: string;
  wilayaFr: string;
  address: string;
  lat: number;
  lng: number;
  startsAt: string;
  endsAt: string;
  target: number;
  registered: number;
  isDemo: boolean;
};

export type ViewerOrg = {
  id: string;
  nameAr: string;
  nameFr: string;
  type: OrgType;
  wilayaId: number;
  lat: number;
  lng: number;
};

export type Viewer = {
  id: string;
  fullName: string;
  phone: string | null;
  role: Role;
  bloodType: BloodType | null;
  sex: "M" | "F" | null;
  wilayaId: number | null;
  communeId: number | null;
  lat: number | null;
  lng: number | null;
  givesPlatelets: boolean;
  isDonorActive: boolean;
  lastDonationAt: string | null;
  nextEligibleAt: string | null;
  consentAcceptedAt: string | null;
  isDemo: boolean;
  orgs: ViewerOrg[];
  unread: number;
};

/** What the header, nav and client components need to know. No phone number. */
export type ViewerLite = Pick<
  Viewer,
  "id" | "fullName" | "role" | "bloodType" | "wilayaId" | "nextEligibleAt" | "unread" | "givesPlatelets"
> & { onboarded: boolean; hasDesk: boolean };

export type PledgeView = {
  id: string;
  caseId: string;
  donorId: string;
  donorName: string;
  donorType: BloodType | null;
  status: PledgeStatus;
  updatedAt: string;
};

export type MessageView = { id: string; mine: boolean; body: string; createdAt: string };

export type AlertView = {
  id: string;
  kind: string;
  caseId: string | null;
  payload: Record<string, string | number | undefined>;
  readAt: string | null;
  createdAt: string;
};
