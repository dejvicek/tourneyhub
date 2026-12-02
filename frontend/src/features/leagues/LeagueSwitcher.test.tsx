import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { generatePath } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";

import { i18n } from "@/i18n";
import { paths } from "@/lib/paths";
import { TEST_LEAGUE_ID } from "@/test/fake/ids";
import { renderAt } from "@/test/renderApp";
import { createLeague } from "@/test/setupTestHelpers";

import { switchTarget } from "./switchTarget";

describe("the league dropdown in the header (FR-007)", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  it("lists the organizer's leagues and switches to the same page of the chosen one", async () => {
    const user = userEvent.setup();
    const otherId = await createLeague("Friday Foosball");
    const view = renderAt(
      generatePath(paths.players, { leagueId: TEST_LEAGUE_ID }),
    );

    await user.click(
      await screen.findByRole("button", {
        name: /^Thursday Foosball, Season 1/,
      }),
    );
    const current = await screen.findByRole("menuitemradio", {
      name: "Thursday Foosball",
    });
    expect(current).toBeChecked();
    await user.click(
      await screen.findByRole("menuitemradio", { name: "Friday Foosball" }),
    );

    expect(
      await screen.findByRole("button", {
        name: /^Friday Foosball, Season 1/,
      }),
    ).toBeVisible();
    expect(view.state.location.pathname).toBe(
      generatePath(paths.players, { leagueId: otherId }),
    );
  });

  it("links to the list of leagues", async () => {
    const user = userEvent.setup();
    renderAt(generatePath(paths.players, { leagueId: TEST_LEAGUE_ID }));

    await user.click(
      await screen.findByRole("button", {
        name: /^Thursday Foosball, Season 1/,
      }),
    );

    expect(
      await screen.findByRole("menuitem", { name: "My leagues" }),
    ).toHaveAttribute("href", paths.myLeagues);
  });

  it("keeps the section, and goes to the league's home from a tournament", () => {
    const a = "a";
    const b = "b";
    const at = (path: string, leagueId: string, rest = "") =>
      generatePath(path, { leagueId }) + rest;
    expect(switchTarget(at(paths.seasonStandings, a), a, b)).toBe(
      at(paths.seasonStandings, b),
    );
    expect(switchTarget(at(paths.tournaments, a), a, b)).toBe(
      at(paths.tournaments, b),
    );
    expect(switchTarget(at(paths.tournaments, a, "/x/schedule"), a, b)).toBe(
      at(paths.league, b),
    );
  });
});
