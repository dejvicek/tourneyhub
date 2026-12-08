// Test helpers of the play screens (screens 6–8): the running DYP of the
// fake API's seed.
import { generatePath } from "react-router";

import { paths } from "@/lib/paths";
import type { MatchRead } from "@/test/fake/contract";
import { TEST_LEAGUE_ID } from "@/test/fake/ids";
import { scheduleOrder } from "@/test/fake/playEngine";
import { db } from "@/test/fake/store";

export function runningDyp() {
  const t = db().tournaments.find((row) => row.name === "Thursday DYP");
  if (!t) {
    throw new Error("The seed has no running tournament");
  }
  return t;
}

export function playPath(
  path: string,
  extra: Record<string, string> = {},
): string {
  return generatePath(path, {
    leagueId: TEST_LEAGUE_ID,
    tournamentId: runningDyp().id,
    ...extra,
  });
}

export function onField(number: number) {
  const t = runningDyp();
  const field = t.fields.find((f) => f.number === number);
  const match = t.rounds
    .flatMap((r) => r.matches)
    .find((m) => m.id === field?.match_id);
  if (!field || !match) {
    throw new Error(`Field ${String(number)} has no match`);
  }
  return { field, match };
}

/** Plays every group match still open, side 1 winning 10:5. */
export function playEverything(): void {
  const t = runningDyp();
  for (const match of t.rounds.flatMap((r) => r.matches)) {
    if (match.outcome === null) {
      match.outcome = "side_1";
      match.games = [{ game_no: 1, winner: "side_1", score_1: 10, score_2: 5 }];
      match.result_entered_at = "2026-11-10T20:00:00Z";
    }
  }
  t.fields = t.fields.map((f) => ({ ...f, match_id: null }));
}

/**
 * A free field waits for the match played last (BR-051, BR-130): every match
 * is played but the last round's second and last ones and an earlier match of
 * a player of the second one, which is on Field 1. Field 2 is free; the
 * second waits for that player, the last (seeds 1 and 2) for the second.
 */
export function holdBackTheLastMatch(): MatchRead {
  const t = runningDyp();
  const matches = scheduleOrder(t);
  const last = matches.at(-1);
  const second = matches.at(-2);
  if (last === undefined || second === undefined) {
    throw new Error("The seed has no round robin");
  }
  const playersOf = (match: MatchRead) =>
    match.sides.flatMap((side) => side.player_ids);
  const earlier = matches.find(
    (match) =>
      match.round_id !== last.round_id &&
      playersOf(match).some((p) => playersOf(second).includes(p)) &&
      !playersOf(match).some((p) => playersOf(last).includes(p)),
  );
  if (earlier === undefined) {
    throw new Error("No earlier match shares a player with the second one");
  }
  const open = new Set([earlier, second, last]);
  for (const match of matches) {
    if (open.has(match)) {
      match.outcome = null;
      match.games = [];
      match.result_entered_at = null;
    } else if (match.outcome === null) {
      match.outcome = "side_1";
      match.games = [{ game_no: 1, winner: "side_1", score_1: 10, score_2: 5 }];
      match.result_entered_at = "2026-11-10T20:00:00Z";
    }
  }
  t.fields = t.fields.map((f) => ({
    ...f,
    match_id: f.number === 1 ? earlier.id : null,
  }));
  return last;
}

export { paths };
