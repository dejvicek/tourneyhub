// stand-in, the engine decides
//
// Stand-in for the Lord have mercy knockout of the backend (BR-084, BR-140 to
// BR-146, ADR-009): the pairs change every round, so the knockout starts with
// round 1 only and the organizer draws each next round once the round before
// is complete. Minimal: the draw is a seeded shuffle per round number, so the
// same round always gives the same pairs; tests assert structure, not pairs.
// Replacements (BR-147 to BR-154) follow the backend's rules; where the
// backend draws a lot between players of the same standing, this stand-in
// orders them by player id.
import type {
  MatchRead,
  MatchSideRead,
  PlaceDetail,
  PlaceReason,
  PlacesRead,
  PublicRemixRead,
  RemixMatch,
  RemixRead,
  RemixReplacement,
  RemixRound,
  RemixSide,
  RoundRead,
} from "./contract";
import { createRng, splitPlacementPoints } from "./engine";
import {
  formatOf,
  groupPhase,
  knockoutPhase,
  need,
  rankingOf,
  reasonOf,
  roundsOf,
  scoreOf,
  shuffled,
} from "./finalsEngine";
import type { StoredTournament } from "./seed";

type Ids = () => string;
type Outcome = NonNullable<MatchRead["outcome"]>;
type RoundName = RemixRound["name"];

const MODE = "lord_have_mercy";

/** BR-084: the knockout is a Lord have mercy one. */
export function isRemix(t: StoredTournament): boolean {
  return knockoutPhase(t)?.monster_knockout_mode === MODE;
}

/** The rounds drawn so far, round 1 first. */
export function remixRounds(t: StoredTournament): RoundRead[] {
  const phase = knockoutPhase(t);
  return phase ? roundsOf(t, phase) : [];
}

/** How many rounds the knockout will have: log2 of twice the round-1 matches. */
export function remixRoundCount(t: StoredTournament): number {
  const first = remixRounds(t)[0];
  const matches = first?.matches.filter((m) => m.kind === "standard").length;
  return matches === undefined ? 0 : Math.log2(matches * 2);
}

const isBye = (match: MatchRead): boolean =>
  match.sides.some((side) => side.is_bye);

/** BR-140: a match is decided by its result, or by a bye. */
const isDecided = (match: MatchRead): boolean =>
  isBye(match) || match.outcome !== null;

const inOrder = (round: RoundRead): MatchRead[] =>
  [...round.matches].sort((a, b) => a.position - b.position);

/** The pair that went through: the result's winner, or the pair against a bye. */
function winnerOf(match: MatchRead): MatchSideRead | null {
  const [one, two] = match.sides;
  if (one.is_bye || two.is_bye) {
    return one.is_bye ? (two.is_bye ? null : two) : one;
  }
  if (match.outcome === "side_1") {
    return one;
  }
  return match.outcome === "side_2" ? two : null;
}

function loserOf(match: MatchRead): MatchSideRead | null {
  const [one, two] = match.sides;
  if (isBye(match) || match.outcome === null || match.outcome === "draw") {
    return null;
  }
  return match.outcome === "side_1" ? two : one;
}

const playersOf = (side: MatchSideRead | null): string[] =>
  side ? side.player_ids : [];

function standardLosers(round: RoundRead | undefined): string[] {
  return (round?.matches ?? [])
    .filter((match) => match.kind === "standard")
    .flatMap((match) => playersOf(loserOf(match)));
}

/** BR-140: the organizer can draw the next round. */
export function canDrawNext(t: StoredTournament): boolean {
  const rounds = remixRounds(t);
  const newest = rounds.at(-1);
  return (
    t.state === "in_progress" &&
    newest !== undefined &&
    rounds.length < remixRoundCount(t) &&
    newest.matches.every(isDecided)
  );
}

/** How many matches of the newest round still lack a result (BR-140). */
export function remixMatchesLeft(t: StoredTournament): number {
  const newest = remixRounds(t).at(-1);
  return (newest?.matches ?? []).filter(
    (match) => !isBye(match) && match.outcome === null,
  ).length;
}

function pairsOf(players: readonly string[]): string[][] {
  const pairs: string[][] = [];
  for (let i = 0; i + 1 < players.length; i += 2) {
    pairs.push([need(players[i]), need(players[i + 1])]);
  }
  return pairs;
}

const side = (players: readonly string[]): MatchSideRead => ({
  entry_id: null,
  player_ids: [...players],
  is_bye: false,
});

function matchOf(args: {
  ids: Ids;
  roundId: string;
  position: number;
  kind: MatchRead["kind"];
  sides: [string[], string[]];
}): MatchRead {
  return {
    id: args.ids(),
    round_id: args.roundId,
    position: args.position,
    kind: args.kind,
    sides: [side(args.sides[0]), side(args.sides[1])],
    outcome: null,
    is_walkover: false,
    games: [],
    result_entered_at: null,
  };
}

/** The replacements stored with the drawn matches, by match id (BR-148). */
function replacementsOf(t: StoredTournament): Map<string, RemixReplacement[]> {
  const stored = t.remix_replacements ?? {};
  return new Map(
    remixRounds(t)
      .flatMap((round) => round.matches)
      .flatMap((match) => {
        const list = stored[match.id];
        return list === undefined ? [] : [[match.id, list] as const];
      }),
  );
}

/** BR-153: the players a replacement was drawn in place of. */
function replacedPlayers(t: StoredTournament): Set<string> {
  return new Set(
    [...replacementsOf(t).values()]
      .flat()
      .map((replacement) => replacement.replaced_player_id),
  );
}

/** Each player's group-phase place (BR-074); lower is better. */
function standingOf(t: StoredTournament): Map<string, number> {
  const playersOfEntry = new Map(
    t.entries.map((entry) => [entry.id, entry.player_ids] as const),
  );
  return new Map(
    rankingOf(t).rows.flatMap((row) =>
      (playersOfEntry.get(row.entry_id) ?? []).map(
        (player) => [player, row.place] as const,
      ),
    ),
  );
}

/** The round of each player's latest match. */
function latestRoundOf(t: StoredTournament): Map<string, number> {
  const latest = new Map<string, number>();
  for (const round of remixRounds(t)) {
    for (const match of round.matches) {
      for (const player of match.sides.flatMap((s) => s.player_ids)) {
        latest.set(player, round.round_no);
      }
    }
  }
  return latest;
}

/** Ids in code-point order, the stand-in for the backend's lot. */
const byId = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * BR-141, BR-144, BR-156: the players of the next draw before replacements:
 * those going through, and the semifinal losers for the third-place match
 * when the next round is the final's.
 */
function nextPools(t: StoredTournament): [string[], string[]] {
  const rounds = remixRounds(t);
  const newest = rounds.at(-1);
  const through = (newest?.matches ?? [])
    .filter((match) => match.kind === "standard")
    .flatMap((match) => playersOf(winnerOf(match)));
  const third =
    need(knockoutPhase(t)).third_place_match &&
    rounds.length + 1 === remixRoundCount(t)
      ? standardLosers(newest)
      : [];
  return [through, third];
}

function disabledPlayers(t: StoredTournament): Set<string> {
  return new Set(
    t.entries
      .filter((entry) => entry.stage === "main" && entry.is_disabled)
      .flatMap((entry) => entry.player_ids),
  );
}

/** Every player of the tournament, by their main entry. */
function tournamentPlayers(t: StoredTournament): string[] {
  return t.entries
    .filter((entry) => entry.stage === "main")
    .flatMap((entry) => entry.player_ids);
}

/** The organizer's choices for the next draw (FR-049). */
export interface NextDraw {
  players_to_replace: string[];
  candidate_ids: string[];
}

/**
 * FR-049, BR-147, BR-148, BR-153: who can be replaced in the next draw and
 * who can come in, or null when it cannot be drawn now. The players to
 * replace are the disabled players of the next draw, best standing first.
 * The candidates are the players who are not still in, not disabled and
 * never replaced: the knocked-out ones (last knocked out in a later round
 * first), then the ones who did not qualify, each part by standing; where
 * the backend draws a lot, this stand-in orders by player id.
 */
export function nextDrawChoices(t: StoredTournament): NextDraw | null {
  if (!canDrawNext(t)) {
    return null;
  }
  const disabled = disabledPlayers(t);
  const [through, third] = nextPools(t);
  const stillIn = playersStillIn(t);
  const replaced = replacedPlayers(t);
  const standing = standingOf(t);
  const latest = latestRoundOf(t);
  const rank = (player: string) =>
    standing.get(player) ?? Number.MAX_SAFE_INTEGER;
  const byStanding = (a: string, b: string) => rank(a) - rank(b) || byId(a, b);
  const free = tournamentPlayers(t).filter(
    (player) =>
      !stillIn.has(player) && !replaced.has(player) && !disabled.has(player),
  );
  return {
    players_to_replace: [...through, ...third]
      .filter((player) => disabled.has(player))
      .sort(byStanding),
    candidate_ids: [
      ...free
        .filter((player) => latest.has(player))
        .sort(
          (a, b) =>
            (latest.get(b) ?? 0) - (latest.get(a) ?? 0) || byStanding(a, b),
        ),
      ...free.filter((player) => !latest.has(player)).sort(byStanding),
    ],
  };
}

/** Why the backend refuses the organizer's picks (FR-049, BR-148, BR-153). */
export interface PickRefusal {
  code:
    | "replacement_given_twice"
    | "replaced_player_not_left"
    | "not_a_replacement_candidate";
  player_ids: string[];
}

/**
 * FR-049: checks the picks as the backend does, in its order: nobody picked
 * or replaced twice, each replaced player one who left and is in the next
 * draw, each picked player a candidate. The ids at fault come lowest first.
 * The caller has checked that the round can be drawn.
 */
export function checkPicks(
  t: StoredTournament,
  picks: readonly RemixReplacement[],
): PickRefusal | null {
  const choices = need(nextDrawChoices(t));
  const given = new Map<string, number>();
  for (const pick of picks) {
    for (const player of new Set([pick.player_id, pick.replaced_player_id])) {
      given.set(player, (given.get(player) ?? 0) + 1);
    }
  }
  const twice = [...given]
    .filter(([, count]) => count > 1)
    .map(([player]) => player);
  if (twice.length > 0) {
    return { code: "replacement_given_twice", player_ids: twice.sort(byId) };
  }
  const notLeft = picks
    .map((pick) => pick.replaced_player_id)
    .filter((player) => !choices.players_to_replace.includes(player));
  if (notLeft.length > 0) {
    return { code: "replaced_player_not_left", player_ids: notLeft.sort(byId) };
  }
  const notCandidate = picks
    .map((pick) => pick.player_id)
    .filter((player) => !choices.candidate_ids.includes(player));
  if (notCandidate.length > 0) {
    return {
      code: "not_a_replacement_candidate",
      player_ids: notCandidate.sort(byId),
    };
  }
  return null;
}

/**
 * BR-141 to BR-144, BR-148, BR-156: draws the next round from the players who
 * went through, each of the organizer's picks in place of the player who left
 * (players who left without one stay in, BR-149), by a seeded
 * shuffle of the round number: players 1 and 2 form the first pair, 3 and 4
 * the second, and pairs 1 and 2 play the first match. The final's round also
 * gets the third-place match between the semifinal losers. Each match keeps
 * its replacements (BR-155). The caller has checked that the round can be
 * drawn and the picks (`checkPicks`).
 */
export function drawRemixRound(
  t: StoredTournament,
  ids: Ids,
  picks: readonly RemixReplacement[],
): RoundRead {
  const phase = need(knockoutPhase(t));
  const rounds = remixRounds(t);
  const roundNo = rounds.length + 1;
  const cameIn = new Map(
    picks.map((r) => [r.replaced_player_id, r.player_id] as const),
  );
  const swapped = (pool: readonly string[]) =>
    pool.map((player) => cameIn.get(player) ?? player).sort();
  const [through, third] = nextPools(t);
  const teams = pairsOf(
    shuffled(swapped(through), createRng(roundNo * 7919 + 11)),
  );
  const round: RoundRead = {
    id: ids(),
    phase_id: phase.id,
    round_no: roundNo,
    matches: [],
    sitting_out: [],
  };
  for (let i = 0; i + 1 < teams.length; i += 2) {
    round.matches.push(
      matchOf({
        ids,
        roundId: round.id,
        position: i / 2 + 1,
        kind: "standard",
        sides: [need(teams[i]), need(teams[i + 1])],
      }),
    );
  }
  if (third.length > 0) {
    const [first, second] = pairsOf(
      shuffled(swapped(third), createRng(roundNo * 104729 + 13)),
    );
    round.matches.push(
      matchOf({
        ids,
        roundId: round.id,
        position: round.matches.length + 1,
        kind: "third_place",
        sides: [need(first), need(second)],
      }),
    );
  }
  const stored = { ...t.remix_replacements };
  for (const match of round.matches) {
    const players = match.sides.flatMap((s) => s.player_ids);
    const own = picks
      .filter((r) => players.includes(r.player_id))
      .map((r) => ({
        player_id: r.player_id,
        replaced_player_id: r.replaced_player_id,
      }));
    if (own.length > 0) {
      stored[match.id] = own;
    }
  }
  t.remix_replacements = stored;
  t.rounds.push(round);
  return round;
}

/** BR-154: deleting a round undoes the replacements drawn with it. */
export function forgetReplacements(
  t: StoredTournament,
  matchIds: Iterable<string>,
): void {
  const gone = new Set(matchIds);
  t.remix_replacements = Object.fromEntries(
    Object.entries(t.remix_replacements ?? {}).filter(([id]) => !gone.has(id)),
  );
}

/**
 * FR-037: the tournament is finished once every round is drawn and every
 * match of the last one has a result; clearing a result or deleting a round
 * reopens it (BR-095).
 */
export function syncRemix(t: StoredTournament): void {
  const rounds = remixRounds(t);
  const last = rounds.at(-1);
  const done =
    last !== undefined &&
    rounds.length === remixRoundCount(t) &&
    last.matches.every((match) => match.outcome !== null);
  if (done && t.state === "in_progress") {
    t.state = "finished";
  } else if (!done && t.state === "finished") {
    t.state = "in_progress";
  }
}

/**
 * BR-146: drawing a round locks the winners of the round before. A result
 * there can be corrected with the same winner (`outcome`), never cleared
 * (null) and never given to the other pair.
 */
export function remixLocked(
  t: StoredTournament,
  match: MatchRead,
  outcome: Outcome | null,
): boolean {
  const rounds = remixRounds(t);
  const round = rounds.find((r) => r.id === match.round_id);
  return (
    round !== undefined &&
    round.id !== rounds.at(-1)?.id &&
    outcome !== match.outcome
  );
}

/**
 * BR-147: the players still in, whose latest pair won, had a bye or has no
 * result yet, without the players who were replaced (BR-153).
 */
function playersStillIn(t: StoredTournament): Set<string> {
  const rounds = remixRounds(t);
  const count = remixRoundCount(t);
  const latest = new Map<string, MatchRead>();
  for (const round of rounds) {
    for (const match of inOrder(round)) {
      for (const player of match.sides.flatMap((s) => s.player_ids)) {
        latest.set(player, match);
      }
    }
  }
  const waiting = new Set(
    need(knockoutPhase(t)).third_place_match && rounds.length < count
      ? standardLosers(rounds[count - 2])
      : [],
  );
  // BR-153: a player who was replaced is not still in, whatever their pair did.
  const replaced = replacedPlayers(t);
  return new Set(
    [...latest]
      .filter(
        ([player, match]) =>
          match.outcome === null ||
          playersOf(winnerOf(match)).includes(player) ||
          waiting.has(player),
      )
      .map(([player]) => player)
      .filter((player) => !replaced.has(player)),
  );
}

/** FR-049: the disabled players who stay in the draw. */
function leftPlayers(t: StoredTournament): string[] {
  const disabled = disabledPlayers(t);
  return [...playersStillIn(t)].filter((player) => disabled.has(player)).sort();
}

/** FR-049: the organizer's choices for the next draw, while it can be drawn. */
function nextDrawOf(t: StoredTournament): RemixRead["next_draw"] {
  return t.state === "in_progress" ? nextDrawChoices(t) : null;
}

/**
 * FR-044, BR-147, BR-148, BR-153: every player of the tournament by
 * group-phase standing; one who has not played in the knockout did not
 * qualify.
 */
function knockoutPlayerViews(t: StoredTournament): RemixRead["players"] {
  const standing = standingOf(t);
  const stillIn = playersStillIn(t);
  const replaced = replacedPlayers(t);
  const latest = latestRoundOf(t);
  const entryOf = new Map(
    t.entries
      .filter((entry) => entry.stage === "main")
      .flatMap((entry) =>
        entry.player_ids.map((player) => [player, entry] as const),
      ),
  );
  const rank = (player: string) =>
    standing.get(player) ?? Number.MAX_SAFE_INTEGER;
  return tournamentPlayers(t)
    .sort((a, b) => rank(a) - rank(b) || byId(a, b))
    .map((player) => {
      const entry = need(entryOf.get(player));
      return {
        player_id: player,
        entry_id: entry.id,
        status: replaced.has(player)
          ? "replaced"
          : stillIn.has(player)
            ? "still_in"
            : latest.has(player)
              ? "knocked_out"
              : "not_qualified",
        is_disabled: entry.is_disabled,
      };
    });
}

/** The knockout round by round (BR-155), as the organizer reads it. */
export function remixRead(t: StoredTournament): RemixRead {
  const phase = need(knockoutPhase(t));
  const rounds = remixRounds(t);
  const count = remixRoundCount(t);
  const newestNo = rounds.at(-1)?.round_no ?? 1;
  const left = new Set(leftPlayers(t));
  const fieldOf = new Map(
    t.fields.flatMap((field) =>
      field.match_id === null ? [] : [[field.match_id, field.number] as const],
    ),
  );
  const numbers = new Map<string, number>();
  let next = t.rounds
    .filter((round) => round.phase_id !== phase.id)
    .reduce((sum, round) => sum + round.matches.length, 0);
  for (const match of rounds.flatMap(inOrder)) {
    if (!isBye(match)) {
      next += 1;
      numbers.set(match.id, next);
    }
  }
  const replacements = replacementsOf(t);
  const sideView = (match: MatchRead, s: MatchSideRead): RemixSide => ({
    ...s,
    left_player_ids: s.player_ids.filter((player) => left.has(player)),
    // BR-155: who came in for whom.
    replacements: (replacements.get(match.id) ?? []).filter((r) =>
      s.player_ids.includes(r.player_id),
    ),
  });
  const viewOf = (round: RoundRead, match: MatchRead): RemixMatch => {
    const format = formatOf(phase, match, round.round_no === count);
    const field = fieldOf.get(match.id) ?? null;
    const bye = isBye(match);
    return {
      match_id: match.id,
      number: numbers.get(match.id) ?? null,
      position: match.position,
      kind: match.kind,
      state: bye
        ? "bye"
        : match.outcome !== null
          ? "played"
          : field !== null
            ? "on_field"
            : "ready",
      sides: [sideView(match, match.sides[0]), sideView(match, match.sides[1])],
      outcome: bye ? null : match.outcome,
      is_walkover: match.is_walkover,
      score: scoreOf(match, format),
      match_format: format,
      field_number: field,
      // BR-146: a later round is drawn, so the winner stays.
      winner_locked:
        !bye && round.round_no !== newestNo && match.outcome !== null,
    };
  };
  return {
    phase_id: phase.id,
    size: count === 0 ? 0 : 2 ** count,
    round_count: count,
    third_place_match: phase.third_place_match === true,
    match_format: phase.match_format,
    final_match_format: phase.final_match_format,
    can_draw_next: canDrawNext(t),
    left_player_ids: [...left].sort(),
    next_draw: nextDrawOf(t),
    players: knockoutPlayerViews(t),
    rounds: rounds.map((round): RemixRound => ({
      round_id: round.id,
      round_no: round.round_no,
      name: roundNameOf(round.round_no, count),
      result_count: round.matches.filter(
        (match) => !isBye(match) && match.outcome !== null,
      ).length,
      matches: inOrder(round).map((match) => viewOf(round, match)),
    })),
  };
}

/** FR-070: the same read for viewers, without what is the organizer's. */
export function publicRemixRead(t: StoredTournament): PublicRemixRead {
  const read = remixRead(t);
  return {
    phase_id: read.phase_id,
    size: read.size,
    round_count: read.round_count,
    third_place_match: read.third_place_match,
    match_format: read.match_format,
    final_match_format: read.final_match_format,
    left_player_ids: read.left_player_ids,
    rounds: read.rounds.map((round) => ({
      round_id: round.round_id,
      round_no: round.round_no,
      name: round.name,
      matches: round.matches.map((match) => ({
        match_id: match.match_id,
        number: match.number,
        position: match.position,
        kind: match.kind,
        state: match.state,
        sides: match.sides,
        outcome: match.outcome,
        is_walkover: match.is_walkover,
        score: match.score,
        match_format: match.match_format,
        field_number: match.field_number,
      })),
    })),
  };
}

const ROUND_NAMES: readonly RoundName[] = [
  "final",
  "semifinal",
  "quarterfinal",
  "round_of_16",
  "round_of_32",
  "round_of_64",
  "round_of_128",
  "round_of_256",
];

function roundNameOf(roundNo: number, count: number): RoundName {
  return ROUND_NAMES[count - roundNo] ?? "round_of_256";
}

/** The score from one side's view: side 2 sees the numbers the other way round. */
function scoreFor(
  match: MatchRead,
  format: RemixMatch["match_format"],
  sideNo: 1 | 2,
): [number, number] | null {
  const score = scoreOf(match, format);
  return score === null || sideNo === 1 ? score : [score[1], score[0]];
}

/**
 * BR-100 to BR-104, BR-145, BR-151: one place per player. A knockout player
 * takes the place of the pair of their last match, and the pairs are placed
 * as entries: the final's winners 1st, its losers 2nd, then the third-place
 * match, then the pairs that lost the same earlier round share a place. A
 * player who left and was replaced keeps the worst place of the pairs losing
 * the round their replacement was drawn into (4th for the third-place match
 * and, with one, for the semifinals), outside the numbering and the sharing.
 * The players who did not go through follow in their group-phase order, each
 * counting as one, and earn 0 (BR-110). Simplified: a replacement gets their pair's points, not
 * their own plus what the spot gained. Before the tournament is finished
 * there are no rows.
 */
export function remixPlaces(
  t: StoredTournament,
  table: readonly number[],
): PlacesRead {
  if (t.state !== "finished") {
    return { complete: false, rows: [] };
  }
  const phase = need(knockoutPhase(t));
  const group = groupPhase(t);
  const rounds = remixRounds(t);
  const count = remixRoundCount(t);
  const finalRound = need(rounds.at(-1));
  const main = t.entries.filter((entry) => entry.stage === "main");
  const entryOf = new Map(
    main.flatMap((entry) =>
      entry.player_ids.map((player) => [player, entry] as const),
    ),
  );
  const entryIdOf = (player: string) => need(entryOf.get(player)).id;
  const groupPlace = new Map(
    rankingOf(t).rows.map((row) => [row.entry_id, row.place]),
  );
  const rankOf = (player: string): number =>
    groupPlace.get(entryOf.get(player)?.id ?? "") ?? Number.MAX_SAFE_INTEGER;

  // BR-151: who left for whom, and the round and match they were drawn into.
  const kept = new Map<
    string,
    { by: string; roundNo: number; kind: MatchRead["kind"] }
  >();
  const cameInFor = new Map<string, string>();
  const stored = replacementsOf(t);
  for (const round of rounds) {
    for (const match of round.matches) {
      for (const r of stored.get(match.id) ?? []) {
        kept.set(r.replaced_player_id, {
          by: r.player_id,
          roundNo: round.round_no,
          kind: match.kind,
        });
        cameInFor.set(r.player_id, r.replaced_player_id);
      }
    }
  }

  // The player's own last match, for the place, the reason and the score.
  const lastMatch = new Map<string, { match: MatchRead; roundNo: number }>();
  for (const round of rounds) {
    for (const match of inOrder(round)) {
      if (!isBye(match)) {
        for (const player of match.sides.flatMap((s) => s.player_ids)) {
          lastMatch.set(player, { match, roundNo: round.round_no });
        }
      }
    }
  }
  const partnerIn = (match: MatchRead, player: string): string | null =>
    match.sides
      .find((s) => s.player_ids.includes(player))
      ?.player_ids.find((other) => other !== player) ?? null;

  const extra = (player: string): Partial<PlaceReason> => {
    const entry = need(entryOf.get(player));
    const cameFor = cameInFor.get(player);
    return {
      group_place: groupPlace.get(entry.id) ?? null,
      group_format: group?.format ?? null,
      came_in_for_entry_id: cameFor === undefined ? null : entryIdOf(cameFor),
    };
  };
  const reasonOfPlayer = (player: string, partner: string | null) => {
    const last = lastMatch.get(player);
    if (!last) {
      return reasonOf("group_place", extra(player));
    }
    const { match, roundNo } = last;
    const sideNo = match.sides[0].player_ids.includes(player) ? 1 : 2;
    const won = playersOf(winnerOf(match)).includes(player);
    const kind: PlaceReason["kind"] =
      match.kind === "third_place"
        ? won
          ? "won_third_place"
          : "lost_third_place"
        : roundNo === count
          ? won
            ? "won_final"
            : "lost_final"
          : "lost_in_round";
    return reasonOf(kind, {
      ...extra(player),
      round: roundNameOf(roundNo, count),
      score: scoreFor(match, formatOf(phase, match, roundNo === count), sideNo),
      partner_entry_id: partner === null ? null : entryIdOf(partner),
    });
  };

  // The pairs in place order, each block sharing a place.
  const blocks: { match: MatchRead; team: string[] }[][] = inOrder(
    finalRound,
  ).flatMap((match) =>
    [winnerOf(match), loserOf(match)].flatMap((team) =>
      team ? [[{ match, team: team.player_ids }]] : [],
    ),
  );
  const earlier = rounds.slice(0, phase.third_place_match ? -2 : -1);
  for (const round of [...earlier].reverse()) {
    blocks.push(
      round.matches.flatMap((match) => {
        const loser = loserOf(match);
        return loser ? [{ match, team: loser.player_ids }] : [];
      }),
    );
  }

  const decided: { place: number; entry_id: string; reason: PlaceReason }[] =
    [];
  const units = new Map<number, number>();
  const losersOf = new Map<string, number>();
  let place = 1;
  for (const block of blocks) {
    for (const { match, team } of block) {
      // The final's round by match kind, the others by round; a loser's
      // place comes after the winner's, so it is the one kept.
      if (match.round_id === finalRound.id) {
        losersOf.set(match.kind, place);
      } else {
        losersOf.set(match.round_id, place);
      }
      const placed = [...team]
        .filter(
          (player) =>
            !kept.has(player) && lastMatch.get(player)?.match.id === match.id,
        )
        .sort(
          (a, b) =>
            rankOf(a) - rankOf(b) ||
            (entryOf.get(a)?.seed ?? 0) - (entryOf.get(b)?.seed ?? 0),
        );
      for (const player of placed) {
        decided.push({
          place,
          entry_id: entryIdOf(player),
          reason: reasonOfPlayer(player, partnerIn(match, player)),
        });
      }
    }
    units.set(place, block.length);
    place += block.length;
  }
  const pairs = place - 1;

  // BR-151: the worst place the spot could still finish when the player left.
  const thirdLosers = losersOf.get("third_place");
  for (const [player, { by, roundNo, kind }] of kept) {
    const keptPlace =
      roundNo === count
        ? kind === "third_place"
          ? thirdLosers
          : losersOf.get("standard")
        : roundNo === count - 1 && thirdLosers !== undefined
          ? thirdLosers
          : losersOf.get(need(rounds.find((r) => r.round_no === roundNo)).id);
    const last = lastMatch.get(player);
    const partner = last ? partnerIn(last.match, player) : null;
    decided.push({
      place: need(keptPlace),
      entry_id: entryIdOf(player),
      reason: reasonOf("replaced", {
        ...extra(player),
        round: roundNameOf(roundNo, count),
        partner_entry_id: partner === null ? null : entryIdOf(partner),
        replaced_by_entry_id: entryIdOf(by),
      }),
    });
  }

  // BR-103: those who did not go through follow in their group-phase order.
  const inKnockout = new Set(decided.map((row) => row.entry_id));
  const rest = rankingOf(t).rows.filter((row) => !inKnockout.has(row.entry_id));
  let sharedPlace = 0;
  rest.forEach((row, index) => {
    if (row.place !== sharedPlace) {
      sharedPlace = row.place;
      place = pairs + index + 1;
    }
    const player = need(
      main.find((entry) => entry.id === row.entry_id)?.player_ids[0],
    );
    units.set(place, (units.get(place) ?? 0) + 1);
    decided.push({
      place,
      entry_id: row.entry_id,
      reason: reasonOfPlayer(player, null),
    });
  });

  // BR-110, BR-111: a pair (or a player who did not go through) is one unit,
  // and the units sharing a place share the points of the places they cover;
  // the players who did not go through, placed after the pairs, earn 0.
  return {
    complete: true,
    rows: decided
      .sort((a, b) => a.place - b.place)
      .map((row): PlaceDetail => ({
        place: row.place,
        entry_id: row.entry_id,
        points_per_player:
          row.place > pairs
            ? 0
            : splitPlacementPoints(table, row.place, units.get(row.place) ?? 1),
        reason: row.reason,
      })),
  };
}
