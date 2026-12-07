import { describe, expect, it } from "vitest";

import { freeByeHolders, hasBye, knockedOut } from "./lateBye";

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

describe("freeByeHolders (BR-045, FR-047)", () => {
  it("lists the seeds with a bye, lowest first, while a first-round match has no result", () => {
    expect(freeByeHolders(bracket("ready", "ready"))).toEqual([
      "e3",
      "e2",
      "e1",
    ]);
  });

  it("is empty once every first-round match has a result", () => {
    expect(freeByeHolders(bracket("played", "ready"))).toEqual([]);
  });

  it("skips the byes whose entries have a second-round result", () => {
    // 2 beat 3 in round 2, so seed 1's bye is the one left.
    expect(freeByeHolders(bracket("ready", "played"))).toEqual(["e1"]);
    expect(freeByeHolders(bracket("ready", "played", "played"))).toEqual([]);
  });

  it("is empty for a bracket of one round", () => {
    expect(
      freeByeHolders({ rounds: [{ matches: [match(1, "ready", [1, 2])] }] }),
    ).toEqual([]);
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
