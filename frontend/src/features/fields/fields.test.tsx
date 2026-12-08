import { configure, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";

import { api } from "@/api/client";
import { i18n } from "@/i18n";
import { TEST_LEAGUE_ID } from "@/test/fake/ids";
import {
  holdBackTheLastMatch,
  onField,
  paths,
  playPath,
  runningDyp,
} from "@/test/play";
import { renderAt } from "@/test/renderApp";

/** BR-131: nobody is on two fields at once. */
function playersOnFields(): string[] {
  const t = runningDyp();
  return t.fields.flatMap((field) => {
    const match = t.rounds
      .flatMap((r) => r.matches)
      .find((m) => m.id === field.match_id);
    return match ? match.sides.flatMap((s) => s.player_ids) : [];
  });
}

// The first screen of a file loads its lazy route, slowly under a full run.
configure({ asyncUtilTimeout: 3000 });

describe("fields (screens 6b–6d)", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  it("shows who plays where and why the others wait (6b)", async () => {
    renderAt(playPath(paths.fields));

    expect(await screen.findByText("2 fields, 2 playing")).toBeInTheDocument();
    const waiting = screen.getByRole("region", { name: "Waiting for a field" });
    expect(within(waiting).getAllByRole("listitem").length).toBeGreaterThan(0);
    expect(
      within(waiting).getAllByText(/on Field \d\./).length,
    ).toBeGreaterThan(0);
  });

  it("says the match of seeds 1 and 2 is played last and why it waits (BR-051, BR-130)", async () => {
    holdBackTheLastMatch();
    renderAt(playPath(paths.fields));

    const waiting = await screen.findByRole("region", {
      name: "Waiting for a field",
    });
    expect(
      await within(waiting).findByText(
        "Round 5. Played last: waits until every match before it has a field.",
      ),
    ).toBeInTheDocument();
    expect(
      within(waiting).queryByText(/Its players are free/),
    ).not.toBeInTheDocument();
    expect(
      within(waiting).getByText(/the match of seeds 1 and 2 is played last/),
    ).toBeInTheDocument();
  });

  it("says a free field waits for the match played last (BR-051, BR-130)", async () => {
    holdBackTheLastMatch();
    renderAt(playPath(paths.fields));

    const field2 = await screen.findByRole("article", { name: "Field 2" });
    expect(
      within(field2).getByText(
        "Free. The last match waits until every match before it has a field.",
      ),
    ).toBeInTheDocument();
    expect(
      within(field2).queryByText("Gets the next match that can be played."),
    ).not.toBeInTheDocument();
  });

  it("swaps the matches of two fields without double-booking anyone (FR-093)", async () => {
    const user = userEvent.setup();
    const one = onField(1);
    const two = onField(2);
    renderAt(playPath(paths.moveMatch, { matchId: one.match.id }));

    const sheet = await screen.findByRole("dialog", {
      name: "Move this match",
    });
    await user.click(
      await within(sheet).findByRole("radio", { name: "Field 2" }),
    );
    await user.click(
      within(sheet).getByRole("button", { name: "Swap with Field 2" }),
    );

    await waitFor(() => {
      expect(runningDyp().fields.find((f) => f.number === 2)?.match_id).toBe(
        one.match.id,
      );
    });
    expect(runningDyp().fields.find((f) => f.number === 1)?.match_id).toBe(
      two.match.id,
    );
    const players = playersOnFields();
    expect(new Set(players).size).toBe(players.length);
  });

  it("sends a match back to waiting; its field takes the next match that can be played", async () => {
    const user = userEvent.setup();
    const one = onField(1);
    renderAt(playPath(paths.moveMatch, { matchId: one.match.id }));

    const sheet = await screen.findByRole("dialog", {
      name: "Move this match",
    });
    await user.click(
      await within(sheet).findByRole("radio", { name: "Back to waiting" }),
    );
    await user.click(
      within(sheet).getByRole("button", { name: "Move to waiting" }),
    );

    await waitFor(() => {
      expect(runningDyp().fields.some((f) => f.match_id === one.match.id)).toBe(
        false,
      );
    });
    const players = playersOnFields();
    expect(new Set(players).size).toBe(players.length);
  });

  it("marks a match taken off its field as held and releases it (BR-136, FR-093)", async () => {
    const user = userEvent.setup();
    const one = onField(1);
    const t = runningDyp();
    const placements =
      "/api/v1/leagues/{league_id}/tournaments/{tournament_id}/fields/placements";
    const path = { league_id: TEST_LEAGUE_ID, tournament_id: t.id };
    const off = await api.PUT(placements, {
      params: { path },
      body: {
        placements: [
          {
            match_id: one.match.id,
            field_id: null,
            from_field_id: one.field.id,
          },
        ],
      },
    });
    expect(off.data?.held).toEqual([one.match.id]);
    renderAt(playPath(paths.fields));

    const waiting = await screen.findByRole("region", {
      name: "Waiting for a field",
    });
    await within(waiting).findByText("Held");
    const held = within(waiting)
      .getAllByRole("listitem")
      .find((item) => within(item).queryByText("Held") !== null);
    if (held === undefined) {
      throw new Error("No waiting match is marked held");
    }
    expect(
      within(held).getByText(/Held: it gets a field only when you put it/),
    ).toBeInTheDocument();
    await user.click(within(held).getByRole("button", { name: /^Release/ }));

    await waitFor(() => {
      expect(within(waiting).queryByText("Held")).not.toBeInTheDocument();
    });
    expect(
      within(waiting).queryByRole("button", { name: /^Release/ }),
    ).not.toBeInTheDocument();

    // A repeated release finds the match no longer held (ADR-008).
    const again = await api.PUT(placements, {
      params: { path },
      body: {
        placements: [
          { match_id: one.match.id, field_id: null, from_field_id: null },
        ],
      },
    });
    expect(again.response.status).toBe(409);
    expect(again.error?.code).toBe("placement_changed");
  });

  it("marks a held match on the put-on-a-field sheet and on a free field's picker (BR-136)", async () => {
    const user = userEvent.setup();
    const one = onField(1);
    const t = runningDyp();
    await api.PUT(
      "/api/v1/leagues/{league_id}/tournaments/{tournament_id}/fields/placements",
      {
        params: { path: { league_id: TEST_LEAGUE_ID, tournament_id: t.id } },
        body: {
          placements: [
            {
              match_id: one.match.id,
              field_id: null,
              from_field_id: one.field.id,
            },
          ],
        },
      },
    );
    t.fields.push({ id: "field-3", number: 3, match_id: null });

    const view = renderAt(playPath(paths.moveMatch, { matchId: one.match.id }));
    const sheet = await screen.findByRole("dialog", {
      name: "Put this match on a field",
    });
    expect(
      await within(sheet).findByText(/, held: it keeps its place in line/),
    ).toBeInTheDocument();
    await view.navigate(playPath(paths.fields));
    const free = await screen.findByRole("article", { name: /Field 3/ });
    await user.click(
      within(free).getByRole("button", { name: "Put a match here" }),
    );
    expect(within(free).getByText("Held")).toBeInTheDocument();
  });

  it("does not put a held match on a field that frees up (BR-136)", async () => {
    const one = onField(1);
    const two = onField(2);
    const t = runningDyp();
    const path = { league_id: TEST_LEAGUE_ID, tournament_id: t.id };
    await api.PUT(
      "/api/v1/leagues/{league_id}/tournaments/{tournament_id}/fields/placements",
      {
        params: { path },
        body: {
          placements: [
            {
              match_id: one.match.id,
              field_id: null,
              from_field_id: one.field.id,
            },
          ],
        },
      },
    );

    const result = await api.PUT(
      "/api/v1/leagues/{league_id}/tournaments/{tournament_id}/matches/{match_id}/result",
      {
        params: { path: { ...path, match_id: two.match.id } },
        body: {
          walkover_winner: "side_1",
          games: [],
        },
      },
    );

    expect(result.response.status).toBe(200);
    expect(runningDyp().fields.map((f) => f.match_id)).not.toContain(
      one.match.id,
    );
    const { data: play } = await api.GET(
      "/api/v1/leagues/{league_id}/tournaments/{tournament_id}/play",
      { params: { path } },
    );
    expect(play?.waiting.find((w) => w.match_id === one.match.id)?.held).toBe(
      true,
    );
  });

  it("does not offer a waiting match a field while its players play (BR-131)", async () => {
    // A third, free field.
    const t = runningDyp();
    t.fields.push({ id: "field-3", number: 3, match_id: null });
    const { data: play } = await api.GET(
      "/api/v1/leagues/{league_id}/tournaments/{tournament_id}/play",
      { params: { path: { league_id: TEST_LEAGUE_ID, tournament_id: t.id } } },
    );
    const blocked = play?.waiting.find((w) => w.busy.length > 0);
    renderAt(playPath(paths.moveMatch, { matchId: blocked?.match_id ?? "" }));

    const sheet = await screen.findByRole("dialog", {
      name: "Put this match on a field",
    });
    expect(
      await within(sheet).findByRole("radio", { name: "Field 3" }),
    ).toBeDisabled();

    // The fake API refuses it too.
    const response = await api.PUT(
      "/api/v1/leagues/{league_id}/tournaments/{tournament_id}/fields/placements",
      {
        params: { path: { league_id: TEST_LEAGUE_ID, tournament_id: t.id } },
        body: {
          placements: [
            {
              match_id: blocked?.match_id ?? "",
              field_id: "field-3",
              from_field_id: null,
            },
          ],
        },
      },
    );
    expect(response.response.status).toBe(422);
    expect(response.error?.code).toBe("player_on_another_field");
    expect(response.error?.detail).toHaveProperty("field_ids");
  });

  it("refuses a stale or not allowed placement like the API (ADR-008, FR-093)", async () => {
    const t = runningDyp();
    const [one, two] = t.fields;
    const path = {
      league_id: TEST_LEAGUE_ID,
      tournament_id: t.id,
    };
    const url =
      "/api/v1/leagues/{league_id}/tournaments/{tournament_id}/fields/placements";

    // The screen saw the match waiting, but it is on Field 1.
    const stale = await api.PUT(url, {
      params: { path },
      body: {
        placements: [
          {
            match_id: one?.match_id ?? "",
            field_id: null,
            from_field_id: two?.id ?? null,
          },
        ],
      },
    });
    expect(stale.response.status).toBe(409);
    expect(stale.error?.code).toBe("placement_changed");

    // Two matches on fields that do not swap with each other.
    const rotation = await api.PUT(url, {
      params: { path },
      body: {
        placements: [
          {
            match_id: one?.match_id ?? "",
            field_id: null,
            from_field_id: one?.id ?? null,
          },
          {
            match_id: two?.match_id ?? "",
            field_id: null,
            from_field_id: two?.id ?? null,
          },
        ],
      },
    });
    expect(rotation.response.status).toBe(422);
    expect(rotation.error?.code).toBe("placement_not_allowed");
  });

  it("adds a field and removes it after confirming (FR-090, BR-132)", async () => {
    const user = userEvent.setup();
    renderAt(playPath(paths.editFields));

    const sheet = await screen.findByRole("dialog", { name: "Fields" });
    await user.click(
      await within(sheet).findByRole("button", { name: /^Add a field/ }),
    );
    expect(
      await within(sheet).findByText("Field 3 added."),
    ).toBeInTheDocument();
    expect(runningDyp().fields.map((f) => f.number)).toEqual([1, 2, 3]);

    await user.click(
      within(sheet).getByRole("button", { name: "Remove Field 1" }),
    );
    const confirm = await screen.findByRole("alertdialog", {
      name: "Remove Field 1?",
    });
    await user.click(
      within(confirm).getByRole("button", { name: "Remove Field 1" }),
    );

    expect(
      await within(sheet).findByText("Field 1 removed."),
    ).toBeInTheDocument();
    expect(runningDyp().fields.map((f) => f.number)).toEqual([2, 3]);
  });

  it("adds no field beyond 32 (BR-132)", async () => {
    const t = runningDyp();
    for (let number = t.fields.length + 1; number <= 32; number++) {
      t.fields.push({ id: `field-${String(number)}`, number, match_id: null });
    }
    renderAt(playPath(paths.editFields));

    const sheet = await screen.findByRole("dialog", { name: "Fields" });
    expect(
      await within(sheet).findByRole("button", { name: /^Add a field/ }),
    ).toBeDisabled();
    expect(
      within(sheet).getByText("A tournament has at most 32 fields."),
    ).toBeInTheDocument();
  });

  it("keeps the last field (BR-132)", async () => {
    const t = runningDyp();
    t.fields = t.fields.slice(0, 1);
    renderAt(playPath(paths.editFields));

    const sheet = await screen.findByRole("dialog", { name: "Fields" });
    expect(
      await within(sheet).findByRole("button", { name: "Remove Field 1" }),
    ).toBeDisabled();
    expect(
      within(sheet).getAllByText("The last field can't be removed."),
    ).not.toHaveLength(0);
  });
});
