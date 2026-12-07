export type BadgeTier = "bronze" | "silver" | "gold" | "elite";

export const BADGES: ReadonlyArray<{
  id: string;
  name: string;
  icon: string;
  tier: BadgeTier;
  price: number;
}> = [
  {
    id: "beginner",
    name: "Rookie",
    icon: "whistle",
    tier: "bronze",
    price: 50,
  },
  {
    id: "mikel-arteta",
    name: "Playmaker",
    icon: "boot",
    tier: "bronze",
    price: 100,
  },
  {
    id: "unai-emery",
    name: "Brick Wall",
    icon: "shield",
    tier: "silver",
    price: 250,
  },
  {
    id: "diego-simeone",
    name: "Hat-Trick Hero",
    icon: "ball",
    tier: "silver",
    price: 500,
  },
  {
    id: "jurgen-klopp",
    name: "Captain",
    icon: "armband",
    tier: "gold",
    price: 1000,
  },
  {
    id: "carlo-ancelotti",
    name: "Golden Glove",
    icon: "glove",
    tier: "gold",
    price: 2500,
  },
  {
    id: "sir-alex-ferguson",
    name: "Champion",
    icon: "trophy",
    tier: "elite",
    price: 5000,
  },
  {
    id: "pep-guardiola",
    name: "Legend",
    icon: "crown",
    tier: "elite",
    price: 10000,
  },
];
