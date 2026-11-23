import { z } from "zod";
import { competitionName } from "../constants/football.js";

const teamSchema = z.object({
  id: z.number().int(),
  name: z.string().min(1),
  shortName: z.string().nullish(),
  tla: z.string().nullish(),
  crest: z.string().nullish(),
});

export const responseSchema = z.object({
  matches: z.array(
    z.object({
      id: z.number().int(),
      utcDate: z.iso.datetime(),
      status: z.string(),
      matchday: z.number().int().nullable(),
      competition: z.object({
        name: z.string(),
        code: z.string(),
        emblem: z.string().nullish(),
      }),
      homeTeam: teamSchema,
      awayTeam: teamSchema,
      score: z.object({
        fullTime: z.object({
          home: z.number().int().nonnegative().nullable(),
          away: z.number().int().nonnegative().nullable(),
        }),
      }),
    }),
  ),
});

export type ProviderMatch = z.infer<typeof responseSchema>["matches"][number];

export function toMatch(match: ProviderMatch) {
  function toTeam(team: z.infer<typeof teamSchema>) {
    return {
      externalId: team.id,
      name: team.name,
      shortName: team.shortName ?? null,
      tla: team.tla ?? null,
      crestUrl: team.crest ?? null,
    };
  }

  return {
    id: match.id,
    utcDate: match.utcDate,
    status: match.status,
    matchday: match.matchday,
    competition: {
      name: competitionName(match.competition.code, match.competition.name),
      code: match.competition.code,
      emblem: match.competition.emblem ?? null,
    },
    homeTeam: toTeam(match.homeTeam),
    awayTeam: toTeam(match.awayTeam),
    score: match.score.fullTime,
  };
}
