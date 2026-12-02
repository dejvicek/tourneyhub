import { describe, expect, it } from "vitest";

import { nextRoundName, NO_REPLACEMENT, resolvePicks } from "./remix";

describe("nextRoundName", () => {
  it("names the next round from the rounds left (BR-140)", () => {
    const rounds = [{}];
    expect(nextRoundName({ size: 16, round_count: 4, rounds })).toBe(
      "quarterfinal",
    );
    expect(nextRoundName({ size: 16, round_count: 4, rounds: [] })).toBe(
      "round_of_16",
    );
    expect(
      nextRoundName({ size: 16, round_count: 4, rounds: [{}, {}, {}] }),
    ).toBe("final");
    expect(
      nextRoundName({ size: 16, round_count: 4, rounds: [{}, {}, {}, {}] }),
    ).toBeNull();
  });
});

describe("resolvePicks", () => {
  const next = { players_to_replace: ["a", "b"], candidate_ids: ["x", "y"] };

  it("replaces nobody the organizer did not pick for (FR-049, BR-148, BR-149)", () => {
    expect([...resolvePicks(next, {})]).toEqual([
      ["a", null],
      ["b", null],
    ]);
    expect([...resolvePicks(next, { a: NO_REPLACEMENT, b: "y" })]).toEqual([
      ["a", null],
      ["b", "y"],
    ]);
  });

  it("drops a pick the lists no longer hold, and a candidate picked twice (BR-148)", () => {
    expect([...resolvePicks(next, { a: "x", b: "x", c: "y" })]).toEqual([
      ["a", "x"],
      ["b", null],
    ]);
    expect([...resolvePicks(next, { a: "gone" })]).toEqual([
      ["a", null],
      ["b", null],
    ]);
  });
});
