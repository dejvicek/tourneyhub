import type { components } from "@/api/schema";

type PhaseRead = components["schemas"]["PhaseRead"];
type RoundName = components["schemas"]["RoundName"];

/** BR-084, BR-140: a knockout in the Lord have mercy mode is drawn round by round. */
export function isLordHaveMercy(phases: readonly PhaseRead[]): boolean {
  return phases.some(
    (phase) =>
      phase.kind === "knockout" &&
      phase.monster_knockout_mode === "lord_have_mercy",
  );
}

const NAMES: Partial<Record<number, RoundName>> = {
  1: "final",
  2: "semifinal",
  3: "quarterfinal",
  4: "round_of_16",
  5: "round_of_32",
  6: "round_of_64",
  7: "round_of_128",
  8: "round_of_256",
};

/**
 * What the next round to draw is called, by the rounds left (BR-140), or null
 * when every round is drawn.
 */
export function nextRoundName(k: {
  size: number;
  round_count: number;
  rounds: readonly unknown[];
}): RoundName | null {
  const left = k.round_count - k.rounds.length;
  return left < 1 ? null : (NAMES[left] ?? null);
}

/** The organizer's choices for the next draw (FR-049), as the API lists them. */
interface NextDrawChoices {
  players_to_replace: readonly string[];
  candidate_ids: readonly string[];
}

/** The select value for "no replacement" (BR-149); never a player id. */
export const NO_REPLACEMENT = "none";

/**
 * FR-049, BR-148, BR-149: who comes in for each player who left, from the
 * organizer's choices (`chosen`, by the player who left). Nobody comes in
 * unless the organizer picks them: a player without a choice, or whose
 * choice no longer fits the lists or names a candidate an earlier choice
 * took, gets null, no replacement. Each candidate comes in for one player
 * at most.
 */
export function resolvePicks(
  next: NextDrawChoices,
  chosen: Readonly<Record<string, string>>,
): Map<string, string | null> {
  const taken = new Set<string>();
  return new Map(
    next.players_to_replace.map((leaver) => {
      const choice = chosen[leaver];
      if (
        choice === undefined ||
        !next.candidate_ids.includes(choice) ||
        taken.has(choice)
      ) {
        return [leaver, null] as const;
      }
      taken.add(choice);
      return [leaver, choice] as const;
    }),
  );
}
