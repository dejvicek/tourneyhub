import type { components } from "@/api/schema";

// Only what the rules read, so the query's data fits too.
type ByeMatch = Pick<
  components["schemas"]["BracketMatchRead"],
  "state" | "outcome" | "kind" | "position"
> & {
  sides: readonly Pick<
    components["schemas"]["BracketSideRead"],
    "entry_id" | "seed" | "is_bye"
  >[];
};
interface ByeBracket {
  rounds: readonly { matches: readonly ByeMatch[] }[];
}

/**
 * BR-045: the entry whose bye a late entry takes in a knockout without a
 * group phase, or null when none can be taken. Only until every first-round
 * match has a result, and only a bye whose entry has no second-round result
 * yet; of those, the lowest-seeded entry's, as the backend picks it.
 */
export function freeByeHolder(bracket: ByeBracket): string | null {
  const [first, second] = bracket.rounds;
  if (first === undefined || second === undefined) {
    return null;
  }
  const open = first.matches.some(
    (match) => match.state !== "bye" && match.outcome === null,
  );
  if (!open) {
    return null;
  }
  const holders = first.matches.flatMap((match) => {
    const holder = match.sides.find((side) => !side.is_bye);
    const next = second.matches.find(
      (later) =>
        later.kind === "standard" &&
        later.position === Math.ceil(match.position / 2),
    );
    const id = holder?.entry_id ?? null;
    return match.state === "bye" && next?.outcome === null && id !== null
      ? [{ id, seed: holder?.seed ?? 0 }]
      : [];
  });
  return holders.toSorted((a, b) => b.seed - a.seed)[0]?.id ?? null;
}

/** Round 1 still has a bye: the bracket was not full, or not every bye is taken. */
export function hasBye(bracket: ByeBracket): boolean {
  return (bracket.rounds[0]?.matches ?? []).some(
    (match) => match.state === "bye",
  );
}

/**
 * The entries that lost a match and have no match left to play: they are
 * out of the knockout (BR-043). A semifinal loser waiting for the
 * third-place match is still in.
 */
export function knockedOut(bracket: ByeBracket): Set<string> {
  const matches = bracket.rounds.flatMap((round) => round.matches);
  const waiting = new Set(
    matches
      .filter((match) => match.state !== "bye" && match.outcome === null)
      .flatMap((match) => match.sides.map((side) => side.entry_id)),
  );
  return new Set(
    matches.flatMap((match) => {
      if (match.outcome !== "side_1" && match.outcome !== "side_2") {
        return [];
      }
      const loser =
        match.sides[match.outcome === "side_1" ? 1 : 0]?.entry_id ?? null;
      return loser === null || waiting.has(loser) ? [] : [loser];
    }),
  );
}
