export const SUPPORTED_COMPETITION_CODES = [
  "PD",
  "SA",
  "PL",
  "FL1",
  "BL1",
] as const;

const COMPETITION_NAMES: Record<string, string> = { PD: "La Liga" };

export function competitionName(code: string, name: string) {
  return COMPETITION_NAMES[code] ?? name;
}
