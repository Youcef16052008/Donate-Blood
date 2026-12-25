export const BLOOD_TYPES = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"] as const;
export type BloodType = (typeof BLOOD_TYPES)[number];

export const COMPONENTS = ["whole_blood", "platelets", "plasma"] as const;
export type BloodComponent = (typeof COMPONENTS)[number];

export const STOCK_LEVELS = ["critical", "low", "stable"] as const;
export type StockLevel = (typeof STOCK_LEVELS)[number];

export const COOLDOWN_DAYS = { M: 90, F: 120 } as const;

/** Uses a real minus sign so "O−" never looks like a hyphenated word. */
export const showType = (type: string) => type.replace("-", "−");

export const isBloodType = (v: unknown): v is BloodType => BLOOD_TYPES.includes(v as BloodType);
export const isComponent = (v: unknown): v is BloodComponent => COMPONENTS.includes(v as BloodComponent);

const abo = (t: BloodType) => t.slice(0, -1) as "O" | "A" | "B" | "AB";
const positive = (t: BloodType) => t.endsWith("+");

/**
 * Who can give to whom. Whole blood follows red-cell rules (ABO and Rh).
 * Platelets and plasma carry antibodies, so the ABO rule runs the other way.
 * The transfusion centre always makes the final match.
 */
export function canGive(donor: BloodType, patient: BloodType, component: BloodComponent = "whole_blood"): boolean {
  const d = abo(donor);
  const p = abo(patient);
  if (component === "whole_blood") {
    const aboOk = d === "O" || p === "AB" || d === p;
    return aboOk && (!positive(donor) || positive(patient));
  }
  return d === "AB" || p === "O" || d === p;
}

export const donorsFor = (patient: BloodType, component: BloodComponent) => BLOOD_TYPES.filter((d) => canGive(d, patient, component));

export const patientsFor = (donor: BloodType, component: BloodComponent = "whole_blood") =>
  BLOOD_TYPES.filter((p) => canGive(donor, p, component));
