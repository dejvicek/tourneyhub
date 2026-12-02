import { generatePath } from "react-router";

import { paths } from "@/lib/paths";

// The league's sections, whose page a switch keeps (FR-007).
const SECTIONS = [
  paths.tournaments,
  paths.seasonStandings,
  paths.players,
  paths.leagueSettings,
] as const;

/**
 * Where a switch to `leagueId` goes: the same section of that league when the
 * organizer is on one of its four sections, else the league's home (a
 * tournament belongs to one league).
 */
export function switchTarget(
  pathname: string,
  currentLeagueId: string,
  leagueId: string,
): string {
  const at = (path: string) =>
    generatePath(path, { leagueId: currentLeagueId });
  const section = SECTIONS.find((path) =>
    path === paths.tournaments
      ? pathname === at(path)
      : pathname === at(path) || pathname.startsWith(`${at(path)}/`),
  );
  return generatePath(section ?? paths.league, { leagueId });
}
