import {
  type APIRequestContext,
  expect,
  type Locator,
  type Page,
  test,
} from "@playwright/test";

import {
  accessTokenOf,
  addPlayers,
  createLeague,
  matchesOf,
  type Organizer,
  playerIdsOf,
  setUpKnockoutOnly,
  signUp,
  startDypRoundRobin,
  startSetUp,
  startSinglesSwiss,
} from "./support/api";
import { logIn } from "./support/session";
import { setSignupCode } from "./support/stack";

// FR-082 on a phone: a simple result takes three taps from the schedule, a
// field, a round or the bracket (open the match, choose the result, save),
// plus entering scores where the phase needs them, and those three controls
// are at least 44 × 44 px (ADR-013; axe checks only
// the 24 px of WCAG 2.5.8). The page counts the taps itself, so a tap the
// test did not mean to make would show. The API sets up a DYP round robin,
// a Swiss and a knockout.

test.describe.configure({ mode: "serial" });
// Taps need a touch screen: the phone projects only.
// eslint-disable-next-line playwright/no-skipped-test -- a desktop has no touch screen to count taps on
test.skip(({ isMobile }) => !isMobile, "FR-082 counts taps on a phone");

declare global {
  interface Window {
    /** Touches the page received since it loaded. */
    e2eTaps?: number;
  }
}

const PLAYERS = [
  "Alois Kovář",
  "Běla Pokorná",
  "Cecil Holub",
  "Daniela Kopecká",
  "Erik Jelínek",
  "Fanny Růžičková",
  "Gustav Beneš",
  "Helena Doležalová",
] as const;

// The projects load this file in parallel workers: the time alone could repeat.
const run = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
const organizer: Organizer = {
  email: `taps-${run}@example.test`,
  password: `pw-${crypto.randomUUID()}`,
};
const league = { id: "", roundRobin: "", swiss: "", cup: "" };

const tournamentPath = (id: string) =>
  `/leagues/${league.id}/tournaments/${id}`;

/** Counts every touch from the start of each page load. */
async function countTaps(page: Page) {
  await page.addInitScript(() => {
    window.e2eTaps = 0;
    window.addEventListener(
      "touchstart",
      (event) => {
        if (event.isTrusted) {
          window.e2eTaps = (window.e2eTaps ?? 0) + 1;
        }
      },
      { capture: true, passive: true },
    );
  });
}

/** Fails unless the control is at least 44 × 44 CSS px (FR-082). */
async function expectThumbSized(control: Locator, what: string) {
  const box = await control.boundingBox();
  expect(box, what).not.toBeNull();
  expect(box?.width ?? 0, `${what}: width`).toBeGreaterThanOrEqual(44);
  expect(box?.height ?? 0, `${what}: height`).toBeGreaterThanOrEqual(44);
}

/** The bead of a pair's goals: the label wrapping the visually hidden radio. */
function bead(sheet: Locator, goals: number, pair: "first" | "last") {
  const radios = sheet.getByRole("radio", {
    name: new RegExp(`^${String(goals)} goals? for`),
  });
  // eslint-disable-next-line playwright/no-raw-locators -- the label wrapping a visually hidden radio has no role or name of its own
  return (pair === "first" ? radios.first() : radios.last()).locator(
    "xpath=..",
  );
}

/**
 * Opens the match behind `link`, taps the first pair's tenth goal and saves:
 * three taps, each on a thumb-sized control. A phase that needs every score
 * gets the other pair's goals, `against`, as one more tap on its bead.
 * Returns the match's id.
 */
async function enterInThreeTaps(
  page: Page,
  link: Locator,
  { against }: { against?: number } = {},
): Promise<string> {
  await expect(link).toBeVisible();
  const matchId = /\/matches\/([0-9a-f-]{36})$/.exec(
    (await link.getAttribute("href")) ?? "",
  )?.[1];
  expect(matchId, "the link opens a match").toBeDefined();
  expect(await page.evaluate(() => window.e2eTaps)).toBe(0);

  await expectThumbSized(link, "open the match");
  await link.tap();
  const sheet = page.getByRole("dialog");
  // The sheet grows into place: measured halfway, a bead looks smaller.
  await sheet.evaluate((element) =>
    Promise.all(
      element.getAnimations({ subtree: true }).map((motion) => motion.finished),
    ),
  );
  const winner = bead(sheet, 10, "first");
  await expectThumbSized(winner, "choose the result");
  await winner.tap();
  const scores = against === undefined ? 0 : 1;
  if (against !== undefined) {
    await bead(sheet, against, "last").tap();
  }
  const save = sheet.getByRole("button", { name: "Save result" });
  await expectThumbSized(save, "save");
  await save.tap();

  await expect(sheet).toBeHidden();
  expect(await page.evaluate(() => window.e2eTaps)).toBe(3 + scores);
  return matchId ?? "";
}

/** Whether the group match has a result, over the API. */
async function hasResult(
  request: APIRequestContext,
  tournamentId: string,
  matchId: string,
): Promise<boolean> {
  const token = await accessTokenOf(request, organizer);
  const matches = await matchesOf(request, token, league.id, tournamentId);
  return matches.find((match) => match.id === matchId)?.outcome != null;
}

test("set-up: a DYP round robin, a Swiss and a knockout are running", async ({
  request,
}) => {
  const token = await signUp(request, setSignupCode(), organizer, "Tara Taps");
  league.id = await createLeague(request, token, "Taps League");
  await addPlayers(request, token, league.id, PLAYERS);
  const ids = await playerIdsOf(request, token, league.id);
  const playerIds = PLAYERS.map((name) => ids.get(name) ?? "");

  league.roundRobin = await startDypRoundRobin(request, token, league.id, {
    name: "DYP evening",
    playerIds,
  });
  // 8 players make 4 pairs: 6 matches in 3 rounds.
  expect(
    await matchesOf(request, token, league.id, league.roundRobin),
  ).toHaveLength(6);
  league.swiss = await startSinglesSwiss(request, token, league.id, {
    name: "Swiss evening",
    playerIds: playerIds.slice(0, 5),
  });
  league.cup = await setUpKnockoutOnly(request, token, league.id, {
    name: "Cup night",
    playerIds: playerIds.slice(0, 4),
  });
  await startSetUp(request, token, league.id, league.cup);
});

test("a simple result takes three taps from the schedule (FR-082)", async ({
  page,
  request,
}) => {
  await logIn(page, organizer);
  await countTaps(page);
  await page.goto(`${tournamentPath(league.roundRobin)}/schedule`);

  const matchId = await enterInThreeTaps(
    page,
    page
      .getByRole("region", { name: "Round 1", exact: true })
      .getByRole("link", { name: /^Enter result/ })
      .first(),
  );

  expect(await hasResult(request, league.roundRobin, matchId)).toBe(true);
});

test("a simple result takes three taps from a field (FR-082)", async ({
  page,
  request,
}) => {
  await logIn(page, organizer);
  await countTaps(page);
  await page.goto(`${tournamentPath(league.roundRobin)}/fields`);

  const matchId = await enterInThreeTaps(
    page,
    page
      .getByRole("article", { name: "Field 2", exact: true })
      .getByRole("link", { name: /^Enter result/ }),
  );

  expect(await hasResult(request, league.roundRobin, matchId)).toBe(true);
});

test("a simple result takes three taps and the score from a round (FR-082)", async ({
  page,
  request,
}) => {
  await logIn(page, organizer);
  await countTaps(page);
  await page.goto(`${tournamentPath(league.swiss)}/rounds`);

  // A Swiss round needs a score for every game (FR-051, BR-092).
  const matchId = await enterInThreeTaps(
    page,
    page.getByRole("link", { name: /^Enter result, / }).first(),
    { against: 6 },
  );

  expect(await hasResult(request, league.swiss, matchId)).toBe(true);
});

test("a simple result takes three taps from the bracket (FR-082)", async ({
  page,
  request,
}) => {
  await logIn(page, organizer);
  await countTaps(page);
  await page.goto(`${tournamentPath(league.cup)}/knockout`);

  const matchId = await enterInThreeTaps(
    page,
    page.getByRole("link", { name: "Enter result, Semifinal 1" }).first(),
  );

  // The winner moves on to the final (BR-094).
  const token = await accessTokenOf(request, organizer);
  const response = await request.get(
    `/api/v1/leagues/${league.id}/tournaments/${league.cup}/bracket`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  const bracket = (await response.json()) as {
    rounds: { matches: { match_id: string; state: string }[] }[];
  };
  const played = bracket.rounds
    .flatMap((round) => round.matches)
    .find((match) => match.match_id === matchId);
  expect(played?.state).not.toMatch(/^(ready|on_field)$/);
});
