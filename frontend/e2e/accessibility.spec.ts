import {
  addPlayers,
  createLeague,
  enterResult,
  matchesOf,
  type Organizer,
  playBracket,
  playerIdsOf,
  setUpKnockoutOnly,
  shareTokenOf,
  signUp,
  startDypRoundRobin,
  startSetUp,
} from "./support/api";
import { expect, test } from "./support/axe";
import { logIn } from "./support/session";
import { setSignupCode } from "./support/stack";

// The accessibility report of ADR-013 and frontend-style §6: axe scans the
// main screens in the light and the dark scheme, and writes what it finds
// to e2e/test-results/axe-report. A violation does not fail a test until
// RM-11; a screen that does not load does. The API sets up a DYP round
// robin in progress and a finished knockout, so that the tables have rows.

test.describe.configure({ mode: "serial" });
// Scans the sheets after their animation, not halfway through it.
test.use({ reducedMotion: "reduce" });

const PLAYERS = [
  "Adéla Černá",
  "Boris Novák",
  "Cyril Krejčí",
  "Dita Malá",
  "Ema Svobodová",
  "Franta Bílý",
  "Gita Horká",
  "Hugo Říha",
] as const;
const LEAGUE_NAME = "Monday Foosball";
const ROUND_ROBIN = "DYP evening";
const CUP = "Cup night";

// The projects load this file in parallel workers: the time alone could repeat.
const run = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
const organizer: Organizer = {
  email: `axe-${run}@example.test`,
  password: `pw-${crypto.randomUUID()}`,
};

/** What the scans need from the set-up. */
const league = {
  id: "",
  shareToken: "",
  roundRobin: "",
  openMatch: "",
  cup: "",
};

const tournamentPath = (id: string) =>
  `/leagues/${league.id}/tournaments/${id}`;

test("set-up: a DYP round robin with one result and a finished knockout", async ({
  request,
}) => {
  const token = await signUp(
    request,
    setSignupCode(),
    organizer,
    "Alex Access",
  );
  league.id = await createLeague(request, token, LEAGUE_NAME);
  await addPlayers(request, token, league.id, PLAYERS);
  const ids = await playerIdsOf(request, token, league.id);
  const playerIds = PLAYERS.map((name) => ids.get(name) ?? "");

  league.cup = await setUpKnockoutOnly(request, token, league.id, {
    name: CUP,
    playerIds: playerIds.slice(0, 4),
  });
  await startSetUp(request, token, league.id, league.cup);
  expect(await playBracket(request, token, league.id, league.cup)).toBe(3);

  league.roundRobin = await startDypRoundRobin(request, token, league.id, {
    name: ROUND_ROBIN,
    playerIds,
  });
  const [first, second] = await matchesOf(
    request,
    token,
    league.id,
    league.roundRobin,
  );
  await enterResult(
    request,
    token,
    league.id,
    league.roundRobin,
    first?.id ?? "",
    { goals: 10, against: 6 },
  );
  league.openMatch = second?.id ?? "";
  league.shareToken = await shareTokenOf(request, token, league.id);
});

test("login: the report runs target-size, which axe leaves off by default", async ({
  page,
  scanScreen,
}) => {
  await page.goto("/login");
  const { light } = await scanScreen(
    "Login",
    page.getByRole("button", { name: "Log in" }),
  );

  const ran = [...light.passes, ...light.violations, ...light.incomplete];
  expect(ran.map((rule) => rule.id)).toContain("target-size");
});

test("the organizer's league screens", async ({ page, scanScreen }) => {
  await logIn(page, organizer);

  await test.step("my leagues", async () => {
    await scanScreen(
      "My leagues",
      page.getByRole("link", { name: /Monday Foosball/ }),
    );
  });

  await test.step("the league's tournaments", async () => {
    await page.goto(`/leagues/${league.id}/tournaments`);
    await scanScreen(
      "League tournaments",
      page.getByRole("link", { name: /DYP evening/ }),
    );
  });

  await test.step("the season standings", async () => {
    await page.goto(`/leagues/${league.id}/standings`);
    await scanScreen("Season standings", page.getByRole("table"));
  });
});

test("the screens of a running round robin", async ({ page, scanScreen }) => {
  await logIn(page, organizer);
  const tournament = tournamentPath(league.roundRobin);

  await test.step("the schedule", async () => {
    await page.goto(`${tournament}/schedule`);
    await scanScreen(
      "Schedule",
      page.getByRole("region", { name: "Round 1", exact: true }),
    );
  });

  await test.step("the fields", async () => {
    await page.goto(`${tournament}/fields`);
    await scanScreen(
      "Fields",
      page.getByRole("article", { name: "Field 1", exact: true }),
    );
  });

  await test.step("the result sheet (FR-082)", async () => {
    await page.goto(`${tournament}/schedule/matches/${league.openMatch}`);
    await scanScreen(
      "Result sheet",
      page.getByRole("dialog").getByRole("button", { name: "Save result" }),
    );
  });

  await test.step("the standings", async () => {
    await page.goto(`${tournament}/standings`);
    await scanScreen(
      "Tournament standings",
      page.getByRole("table", { name: "Standings" }),
    );
  });
});

test("the screens of a finished knockout", async ({ page, scanScreen }) => {
  await logIn(page, organizer);
  const tournament = tournamentPath(league.cup);

  await test.step("the bracket", async () => {
    await page.goto(`${tournament}/knockout`);
    await scanScreen(
      "Knockout bracket",
      page.getByText("Final", { exact: true }).first(),
    );
  });

  await test.step("the final places", async () => {
    await page.goto(`${tournament}/places`);
    await scanScreen(
      "Final places",
      page.getByRole("region", { name: "Final places" }),
    );
  });
});

test("the share link's screens, without a session (FR-070)", async ({
  page,
  scanScreen,
}) => {
  await test.step("the league", async () => {
    await page.goto(`/public/${league.shareToken}`);
    await expect(
      page.getByRole("heading", { level: 1, name: LEAGUE_NAME }),
    ).toBeVisible();
    await scanScreen(
      "Share link: league",
      page.getByRole("region", { name: "Season standings" }).getByRole("table"),
    );
  });

  await test.step("a tournament in progress", async () => {
    await page.goto(
      `/public/${league.shareToken}/tournaments/${league.roundRobin}`,
    );
    await scanScreen(
      "Share link: tournament",
      page.getByRole("heading", { level: 1, name: ROUND_ROBIN }),
    );
  });
});
