import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { generatePath } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { i18n } from "@/i18n";
import { paths } from "@/lib/paths";
import { TEST_LEAGUE_ID, TEST_SHARE_TOKEN } from "@/test/fake/ids";
import { db, findLeague } from "@/test/fake/store";
import { inLanguage } from "@/test/inLanguage";
import { renderAt } from "@/test/renderApp";
import { server } from "@/test/server";

const settings = generatePath(paths.leagueSettings, {
  leagueId: TEST_LEAGUE_ID,
});
const leagueLink = new URL(
  generatePath(paths.publicLeague, { shareToken: TEST_SHARE_TOKEN }),
  location.origin,
).href;

function confirmedAt(): string | null | undefined {
  return findLeague(TEST_LEAGUE_ID)?.share_link_confirmed_at;
}

async function enabledButton(name: string) {
  const button = await screen.findByRole("button", { name });
  await waitFor(() => {
    expect(button).toBeEnabled();
  });
  return button;
}

describe("FR-102: the share link's confirmation", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
    // The seed's league is confirmed; these tests start before that.
    const league = findLeague(TEST_LEAGUE_ID);
    if (league !== undefined) {
      league.share_link_confirmed_at = null;
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("FR-102: the first copy asks first, sends the confirmation, then copies", async () => {
    const user = userEvent.setup();
    renderAt(settings);

    expect(
      await screen.findByRole("button", { name: "Open the viewer" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Open the viewer" }),
    ).not.toBeInTheDocument();

    await user.click(await enabledButton("Copy share link"));
    const dialog = await screen.findByRole("alertdialog", {
      name: "Before you share the link",
    });
    expect(dialog).toHaveTextContent(
      "The players of this league know that the share link makes their names and results public.",
    );
    expect(await navigator.clipboard.readText()).toBe("");

    await user.click(within(dialog).getByRole("button", { name: "Confirm" }));

    expect(await screen.findByText("Share link copied")).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(leagueLink);
    expect(confirmedAt()).not.toBeNull();
    expect(
      await screen.findByRole("link", { name: "Open the viewer" }),
    ).toHaveAttribute(
      "href",
      generatePath(paths.publicLeague, { shareToken: TEST_SHARE_TOKEN }),
    );

    await navigator.clipboard.writeText("");
    await user.click(screen.getByRole("button", { name: "Copy share link" }));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    await waitFor(async () => {
      expect(await navigator.clipboard.readText()).toBe(leagueLink);
    });
  });

  it("FR-102: confirming from Open the viewer opens it", async () => {
    const user = userEvent.setup();
    const view = renderAt(settings);

    await user.click(await enabledButton("Open the viewer"));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Confirm",
      }),
    );

    await waitFor(() => {
      expect(view.state.location.pathname).toBe(
        generatePath(paths.publicLeague, { shareToken: TEST_SHARE_TOKEN }),
      );
    });
    expect(confirmedAt()).not.toBeNull();
  });

  it("FR-102: cancelling keeps the link hidden and the league unconfirmed", async () => {
    const user = userEvent.setup();
    renderAt(settings);

    await user.click(await enabledButton("Open the viewer"));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });
    expect(
      screen.queryByRole("link", { name: "Open the viewer" }),
    ).not.toBeInTheDocument();
    expect(confirmedAt()).toBeNull();
  });

  it("FR-102: a confirmation that fails is announced and asked again", async () => {
    server.use(
      http.post("/api/v1/leagues/:league_id/share-link/confirm", () =>
        HttpResponse.json(
          { code: "internal_error", detail: {} },
          { status: 500 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderAt(settings);

    await user.click(await enabledButton("Copy share link"));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Confirm",
      }),
    );

    expect(
      await screen.findByText("The confirmation was not saved. Try again."),
    ).toBeInTheDocument();
    expect(confirmedAt()).toBeNull();
    await user.click(await enabledButton("Copy share link"));
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();
  });

  it("FR-102: the tournament's share button asks first too, then copies", async () => {
    const user = userEvent.setup();
    const running = db().tournaments.find((t) => t.state === "in_progress");
    const tournamentId = running?.id ?? "";
    renderAt(
      generatePath(paths.schedule, { leagueId: TEST_LEAGUE_ID, tournamentId }),
    );

    await user.click(await enabledButton("Copy this tournament's share link"));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Confirm",
      }),
    );

    expect(await screen.findByText("Share link copied")).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(
      new URL(
        generatePath(paths.publicTournament, {
          shareToken: TEST_SHARE_TOKEN,
          tournamentId,
        }),
        location.origin,
      ).href,
    );
    expect(confirmedAt()).not.toBeNull();
  });

  it("FR-102: a copy the browser refuses after the confirmation says to tap again, visibly", async () => {
    const user = userEvent.setup();
    const running = db().tournaments.find((t) => t.state === "in_progress");
    renderAt(
      generatePath(paths.schedule, {
        leagueId: TEST_LEAGUE_ID,
        tournamentId: running?.id ?? "",
      }),
    );
    const share = await enabledButton("Copy this tournament's share link");
    await user.click(share);
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(
      new DOMException("Not allowed", "NotAllowedError"),
    );
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Confirm",
      }),
    );

    const message = await screen.findByText(
      "Confirmed. Tap again to copy the link.",
    );
    expect(message).not.toHaveClass("sr-only");

    await user.click(share);

    expect(await screen.findByText("Share link copied")).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("FR-102: a confirmed league copies without asking", async () => {
    const league = findLeague(TEST_LEAGUE_ID);
    if (league !== undefined) {
      league.share_link_confirmed_at = "2026-09-01T18:05:00Z";
    }
    const user = userEvent.setup();
    renderAt(settings);

    await user.click(await enabledButton("Copy share link"));

    expect(await screen.findByText("Share link copied")).toBeInTheDocument();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("FR-102: asks in Czech", async () => {
    await inLanguage("cs");
    const user = userEvent.setup();
    renderAt(settings);

    await user.click(await enabledButton("Kopírovat odkaz ke sdílení"));

    expect(
      await screen.findByRole("alertdialog", { name: "Než odkaz nasdílíte" }),
    ).toHaveTextContent(
      "Hráči této ligy vědí, že odkaz ke sdílení zveřejní jejich jména a výsledky.",
    );
  });
});
