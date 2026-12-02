import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { generatePath } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";

import { i18n } from "@/i18n";
import { paths } from "@/lib/paths";
import { TEST_LEAGUE_ID } from "@/test/fake/ids";
import { createSeed } from "@/test/fake/seed";
import { stubViewport } from "@/test/media";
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

  it.each([390, 1280])(
    "offers it while no match has a result and calls the API without asking, at %i px",
    async (width) => {
      stubViewport(width);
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

      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
      await waitFor(() => {
        expect(view.state.location.pathname).toBe(
          generatePath(paths.setupReview, {
            leagueId: TEST_LEAGUE_ID,
            tournamentId: id,
          }),
        );
      });
      expect((await setupOf(id)).state).toBe("setup");
      // The guard does not bounce the organizer to the first step afterwards.
      expect(view.state.location.pathname).toBe(
        generatePath(paths.setupReview, {
          leagueId: TEST_LEAGUE_ID,
          tournamentId: id,
        }),
      );
    },
  );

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
