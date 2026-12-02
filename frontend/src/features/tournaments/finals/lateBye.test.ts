import { describe, expect, it } from "vitest";

import { freeByeHolder, hasBye, knockedOut } from "./lateBye";

type State = "bye" | "played" | "ready";

const side = (seed: number | null) => ({
  entry_id: seed === null ? null : `e${String(seed)}`,
  seed,
  is_bye: seed === null,
});

const match = (
  position: number,
  state: State,
  seeds: [number | null, number | null],
) => ({
  position,
  state,
  kind: "standard" as const,
  outcome: state === "played" ? ("side_1" as const) : null,
  sides: seeds.map(side),
});

/** 5 entries in 8: 1 v bye, 4 v 5, 2 v bye, 3 v bye; round 2: 1 v ?, 2 v 3. */
const bracket = (
  fourFive: State,
  twoThree: State,
  oneFour: State = "ready",
) => ({
  rounds: [
    {
      matches: [
        match(1, "bye", [1, null]),
        match(2, fourFive, [4, 5]),
        match(3, "bye", [2, null]),
        match(4, "bye", [3, null]),
      ],
    },
    {
      matches: [
        match(1, oneFour, [1, fourFive === "played" ? 4 : null]),
        match(2, twoThree, [2, 3]),
      ],
    },
  ],
});

describe("freeByeHolder (BR-045)", () => {
  it("is the lowest seed with a bye while a first-round match has no result", () => {
    expect(freeByeHolder(bracket("ready", "ready"))).toBe("e3");
  });

  it("is null once every first-round match has a result", () => {
    expect(freeByeHolder(bracket("played", "ready"))).toBeNull();
  });

  it("skips the byes whose entries have a second-round result", () => {
    // 2 beat 3 in round 2, so seed 1's bye is the one left.
    expect(freeByeHolder(bracket("ready", "played"))).toBe("e1");
    expect(freeByeHolder(bracket("ready", "played", "played"))).toBeNull();
  });

  it("is null for a bracket of one round", () => {
    expect(
      freeByeHolder({ rounds: [{ matches: [match(1, "ready", [1, 2])] }] }),
    ).toBeNull();
  });
});

describe("hasBye", () => {
  it("tells a bracket with a bye from a full one", () => {
    expect(hasBye(bracket("ready", "ready"))).toBe(true);
    expect(hasBye({ rounds: [{ matches: [match(1, "ready", [1, 2])] }] })).toBe(
      false,
    );
  });
});

describe("knockedOut (BR-043)", () => {
  it("holds the losers with no match left", () => {
    expect([...knockedOut(bracket("played", "played"))].toSorted()).toEqual([
      "e3",
      "e5",
    ]);
  });
});
