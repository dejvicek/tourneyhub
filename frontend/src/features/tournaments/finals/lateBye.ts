import type { components } from "@/api/schema";

// Only what the rule reads, so the query's data fits too.
type ByeMatch = Pick<
  components["schemas"]["BracketMatchRead"],
  "state" | "outcome" | "kind" | "position"
>;
interface ByeBracket {
  rounds: readonly { matches: readonly ByeMatch[] }[];
}

/**
 * BR-045: a knockout without a group phase takes a late entry in place of a
 * bye until every first-round match has a result, and only a bye whose entry
 * has no second-round result yet. The backend picks which bye.
 */
export function hasFreeBye(bracket: ByeBracket): boolean {
  const [first, second] = bracket.rounds;
  if (first === undefined || second === undefined) {
    return false;
  }
  const open = first.matches.some(
    (match) => match.state !== "bye" && match.outcome === null,
  );
  const free = first.matches.some(
    (match) =>
      match.state === "bye" &&
      second.matches.find(
        (next) =>
          next.kind === "standard" &&
          next.position === Math.ceil(match.position / 2),
      )?.outcome === null,
  );
  return open && free;
}
