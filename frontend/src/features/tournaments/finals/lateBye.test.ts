import { describe, expect, it } from "vitest";

import { hasFreeBye } from "./lateBye";

type State = "bye" | "played" | "ready";

const match = (position: number, state: State) => ({
  position,
  state,
  kind: "standard" as const,
  outcome: state === "played" ? ("side_1" as const) : null,
});

/** 5 entries in 8: 1 v bye, 4 v 5, 2 v bye, 3 v bye. */
const bracket = (fourFive: State, twoThree: State) => ({
  rounds: [
    {
      matches: [
        match(1, "bye"),
        match(2, fourFive),
        match(3, "bye"),
        match(4, "bye"),
      ],
    },
    { matches: [match(1, "ready"), match(2, twoThree)] },
  ],
});

describe("hasFreeBye (BR-045)", () => {
  it("is true while a first-round match has no result", () => {
    expect(hasFreeBye(bracket("ready", "ready"))).toBe(true);
  });

  it("is false once every first-round match has a result", () => {
    expect(hasFreeBye(bracket("played", "ready"))).toBe(false);
  });

  it("skips the byes whose entries have a second-round result", () => {
    // 2 v 3 is played, but seed 1's bye is still free.
    expect(hasFreeBye(bracket("ready", "played"))).toBe(true);
    const lateRoundTwo = bracket("ready", "played");
    const [, second] = lateRoundTwo.rounds;
    second?.matches.splice(0, 1, match(1, "played"));
    expect(hasFreeBye(lateRoundTwo)).toBe(false);
  });

  it("is false for a bracket of one round", () => {
    expect(hasFreeBye({ rounds: [{ matches: [match(1, "ready")] }] })).toBe(
      false,
    );
  });
});
