import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { generatePath } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { i18n } from "@/i18n";
import { paths } from "@/lib/paths";
import { TEST_LEAGUE_ID } from "@/test/fake/ids";
import { db, outsideDb } from "@/test/fake/store";
import { inLanguage } from "@/test/inLanguage";
import { stubViewport } from "@/test/media";
import { renderAt } from "@/test/renderApp";

async function footerLink(name = "Privacy") {
  const footer = await screen.findByRole("contentinfo");
  return within(footer).getByRole("link", { name });
}

describe("FR-101: the Privacy page", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("FR-101: the footer of a page outside a league links to it, and it opens without an account", async () => {
    outsideDb().signedInUserId = null;
    const user = userEvent.setup();
    const view = renderAt(paths.login);

    const link = await footerLink();
    expect(link).toHaveAttribute("href", paths.privacy);
    await user.click(link);

    expect(
      await screen.findByRole("heading", { level: 1, name: "Privacy" }),
    ).toBeInTheDocument();
    expect(view.state.location.pathname).toBe(paths.privacy);
    for (const heading of [
      "Who is responsible",
      "What is stored",
      "Why",
      "For how long",
      "The share link makes results public",
      "Your rights",
      "Cookies",
      "Where the data is",
    ]) {
      expect(
        screen.getByRole("heading", { level: 2, name: heading }),
      ).toBeInTheDocument();
    }
    expect(
      screen.getByText("The data controller is the operator of this instance."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Anyone who has it sees the names of the league's players/,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^Contact:/)).not.toBeInTheDocument();
    expect(screen.getByText(/^Server logs: /)).toBeInTheDocument();
    expect(
      screen.getByText(/They are kept for 30 days, then deleted/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Deleted data stays in the backups for up to 30 days\./),
    ).toBeInTheDocument();
    expect(screen.getByText(/^The legal basis is /)).toBeInTheDocument();
  });

  it("FR-101: names the controller and the contact this instance is built with", async () => {
    vi.stubEnv("VITE_PRIVACY_CONTROLLER", "Thursday Foosball Club");
    vi.stubEnv("VITE_PRIVACY_CONTACT", "privacy@example.org");
    renderAt(paths.privacy);

    expect(
      await screen.findByText("The data controller is Thursday Foosball Club."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Contact: privacy@example.org"),
    ).toBeInTheDocument();
  });

  it("FR-101: sign-up links to it", async () => {
    outsideDb().signedInUserId = null;
    renderAt(paths.signUp);

    const main = await screen.findByRole("main");
    expect(
      await within(main).findByRole("link", { name: "Privacy" }),
    ).toHaveAttribute("href", paths.privacy);
  });

  it.each([
    ["phone", 390, paths.tournaments],
    ["tablet", 768, paths.players],
    ["desktop", 1280, paths.leagueSettings],
    ["phone inside a tournament", 390, paths.schedule],
  ])(
    "FR-101: the footer inside a league links to it on a %s",
    async (_, width, path) => {
      stubViewport(width);
      const running = db().tournaments.find((t) => t.state === "in_progress");
      renderAt(
        generatePath(path, {
          leagueId: TEST_LEAGUE_ID,
          tournamentId: running?.id ?? "",
        }),
      );

      expect(await footerLink()).toHaveAttribute("href", paths.privacy);
    },
  );

  it("FR-101: is in Czech too", async () => {
    await inLanguage("cs");
    renderAt(paths.privacy);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Ochrana osobních údajů",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Správcem osobních údajů je provozovatel této instance.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Odkaz ke sdílení zveřejňuje výsledky",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Uchovávají se 30 dní, potom se automaticky smažou/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Smazaná data zůstávají v zálohách nejvýš 30 dní\./),
    ).toBeInTheDocument();
    expect(await footerLink("Ochrana osobních údajů")).toHaveAttribute(
      "href",
      paths.privacy,
    );
  });
});
