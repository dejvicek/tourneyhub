import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { generatePath } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";

import { i18n } from "@/i18n";
import { paths } from "@/lib/paths";
import { TEST_LEAGUE_ID } from "@/test/fake/ids";
import { createSeed } from "@/test/fake/seed";
import { renderAt } from "@/test/renderApp";
import {
  createDraft,
  pickPlayers,
  setupOf,
  startTournament,
} from "@/test/setupTestHelpers";

describe("the tournament header's menu: back to setup (FR-036, BR-096)", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  it("offers it while no match has a result; it confirms, then calls the API", async () => {
    const user = userEvent.setup();
    const id = await createDraft({ name: "Friday DYP" });
    await pickPlayers(id, 12);
    await startTournament(id);
    const view = renderAt(
      generatePath(paths.schedule, {
        leagueId: TEST_LEAGUE_ID,
        tournamentId: id,
      }),
    );

    await user.click(
      await screen.findByRole("button", { name: "Tournament menu" }),
    );
    await user.click(
      await screen.findByRole("menuitem", { name: "Back to setup" }),
    );
    const dialog = await screen.findByRole("alertdialog");
    expect(view.state.location.pathname).toContain(id);
    expect(view.state.location.pathname).not.toBe(
      generatePath(paths.setupReview, {
        leagueId: TEST_LEAGUE_ID,
        tournamentId: id,
      }),
    );
    expect(dialog).toHaveTextContent("Back to setup?");
    await user.click(screen.getByRole("button", { name: "Back to setup" }));

    // The review screen may hand over to the first setup step.
    await waitFor(() => {
      expect(view.state.location.pathname).toMatch(new RegExp(`${id}/setup/`));
    });
    expect((await setupOf(id)).tournament_id).toBe(id);
  });

  it("does not offer it once a match has a result", async () => {
    const user = userEvent.setup();
    const thursday = createSeed().tournaments.find(
      (t) => t.name === "Thursday DYP",
    );
    expect(
      thursday?.rounds.some((round) =>
        round.matches.some((match) => match.outcome !== null),
      ),
    ).toBe(true);
    renderAt(
      generatePath(paths.schedule, {
        leagueId: TEST_LEAGUE_ID,
        tournamentId: thursday?.id ?? "",
      }),
    );

    await user.click(
      await screen.findByRole("button", { name: "Tournament menu" }),
    );
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: "Back to setup" }),
    ).not.toBeInTheDocument();
  });
});
