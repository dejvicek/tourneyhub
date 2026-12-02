import { expect, type Locator, type Page, test } from "@playwright/test";

import {
  accessTokenOf,
  addPlayers,
  createLeague,
  enterResult,
  matchesOf,
  type Organizer,
  playerIdsOf,
  type RemixKnockoutOf,
  remixKnockoutOf,
  signUp,
} from "./support/api";
import { logIn } from "./support/session";
import { setSignupCode } from "./support/stack";

// A Monster DYP evening (P16, #119) on a phone, driven through the real UI
// against the real backend: the tournament is set up and its three rounds
// are played (FR-040, BR-060–BR-063), then a Lord have mercy knockout of
// 4 pairs with a third-place match (FR-045, BR-084, BR-144). A semifinal
// winner leaves, the organizer picks a replacement before the final's draw
// (FR-049, BR-147, BR-148), and the final finishes the tournament (FR-037):
// the player who left keeps 2nd, the replacement who did not qualify earns
// only what the spot gains, and the other non-qualifier earns 0 (BR-151,
// BR-110). The API signs up and adds the players, and enters the bulk of
// the round results.
//
// The draws come from a seed stored per tournament (ADR-010), so the test
// reads who plays with whom from the API, never from a guess.
//
// The parts are tests of one serial group, in the order of the evening, and
// they share one organizer, league and tournament.

test.describe.configure({ mode: "serial" });

// The phone is the reference layout (FR-082): the knockout shows one round
// at a time there (BR-155).
test.use({ viewport: { width: 390, height: 844 } });

// 10 players: two matches a round and two sit out (BR-063); 8 go through,
// so 2 do not qualify.
const PLAYERS = [
  "Adéla Černá",
  "Bedřich Kos",
  "Cyril Hájek",
  "Dita Lukešová",
  "Erik Matoušek",
  "František Pavlík",
  "Gita Rybová",
  "Hugo Šťastný",
  "Ilona Tichá",
  "Jakub Urban",
] as const;
const ROUNDS = 3;
const MATCHES_PER_ROUND = 2;
const QUALIFIERS = 8;
const NAME = "Monster night";

const run = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
const organizer: Organizer = {
  email: `monster-${run}@example.test`,
  password: `pw-${crypto.randomUUID()}`,
};
/** A number in a text: the lint rule keeps numbers out of templates. */
const n = (value: number) => String(value);

/** What the later parts need from the earlier ones. */
const evening = {
  leagueId: "",
  tournamentId: "",
  /** Player names by id, as the screens show them. */
  names: new Map<string, string>(),
  /** The semifinal winner who leaves, their replacement and the other non-qualifier. */
  leaver: "",
  replacement: "",
  otherNonQualifier: "",
  /** The replacement's partner in the final. */
  partner: "",
  /** Each player's place in the group phase's standings, by name. */
  groupPlace: new Map<string, number>(),
};

const tournamentPath = (screen: string) =>
  `/leagues/${evening.leagueId}/tournaments/${evening.tournamentId}/${screen}`;

const nameOf = (playerId: string) => evening.names.get(playerId) ?? playerId;

/** "Anna Nováková" → "Anna N.", as the screens show a player. */
function shortName(fullName: string): string {
  const [first = fullName, ...rest] = fullName.split(" ");
  const last = rest.at(-1);
  return last === undefined ? first : `${first} ${last.charAt(0)}.`;
}

/** Escapes a name for a regular expression. */
const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Taps the 10th bead of the side with the named player, or of the first
 * side for null, and gives the other side 6, since every score is needed here;
 * then saves.
 */
async function saveWin(page: Page, winner: string | null) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const first = winner === null;
  const name = literal(winner ?? "");
  // eslint-disable-next-line playwright/no-raw-locators -- the label wrapping a visually hidden radio has no role or name of its own
  await dialog
    .getByRole("radio", {
      name: first ? /^10 goals for/ : new RegExp(`^10 goals for .*${name}`),
    })
    .first()
    // The input is hidden; its label is the bead the thumb taps.
    .locator("xpath=..")
    .click();
  await dialog
    .getByRole("textbox", {
      name: first ? /^Goals for/ : new RegExp(`^Goals for (?!.*${name})`),
    })
    .last()
    .fill("6");
  await dialog.getByRole("button", { name: "Save result" }).click();
  await expect(dialog).toBeHidden();
}

/**
 * The place of the non-qualifier who did not come in. #129, option A:
 * nobody moves up. The replacement keeps their unit among the
 * non-qualifiers, 5th, so the other one is 6th, or shares 5th when the two
 * were level in the standings (BR-103, BR-104).
 */
function otherNonQualifierPlace(): string {
  return groupPlaceOf(evening.otherNonQualifier) ===
    groupPlaceOf(evening.replacement)
    ? "5th"
    : "6th";
}

/** A player's group-phase place; the standings list every player. */
function groupPlaceOf(name: string): number {
  const place = evening.groupPlace.get(name);
  expect(place, `${name} has a place in the group standings`).toBeDefined();
  return place ?? Number.NaN;
}

/** A player's row in the knockout's list of players (FR-044). */
function playerRow(page: Page, name: string) {
  return page
    .getByRole("region", { name: "Players", exact: true })
    .getByRole("listitem")
    .filter({ hasText: name });
}

/** The knockout as the API reads it. */
async function knockout(page: Page): Promise<RemixKnockoutOf> {
  const token = await accessTokenOf(page.request, organizer);
  return remixKnockoutOf(
    page.request,
    token,
    evening.leagueId,
    evening.tournamentId,
  );
}

/** The rows of the season standings: name, played, wins and points by name. */
async function seasonRows(
  table: Locator,
): Promise<Map<string, { played: number; wins: number; points: number }>> {
  const rows = await table
    .getByRole("row")
    .filter({ has: table.page().getByRole("cell") })
    .evaluateAll((trs) =>
      trs.map((tr) => [...tr.children].map((cell) => cell.textContent)),
    );
  return new Map(
    rows.map(([, name, played, wins, points]) => [
      name ?? "",
      { played: Number(played), wins: Number(wins), points: Number(points) },
    ]),
  );
}

test("the organizer's league has ten players", async ({ request }) => {
  // The CLI on the server, not an HTTP route, sets the code (ADR-007).
  const token = await signUp(
    request,
    setSignupCode(),
    organizer,
    "Monika Monster",
  );
  evening.leagueId = await createLeague(request, token, "Monster Fridays");
  await addPlayers(request, token, evening.leagueId, PLAYERS);
  const ids = await playerIdsOf(request, token, evening.leagueId);
  // The screens show short names; the first names here are all different.
  evening.names = new Map([...ids].map(([name, id]) => [id, shortName(name)]));
  expect(evening.names.size).toBe(PLAYERS.length);
});

test("the organizer sets up and starts a Monster DYP (FR-041)", async ({
  page,
}) => {
  await logIn(page, organizer);

  await test.step("Monster DYP plays its own rounds", async () => {
    await page.goto(`/leagues/${evening.leagueId}/tournaments/new`);
    await page.getByRole("textbox", { name: "Name" }).fill(NAME);
    await page.getByRole("radio", { name: /^Monster DYP/ }).check();
    await expect(
      page.getByText("Monster DYP plays its own rounds"),
    ).toBeVisible();
    await page.getByRole("button", { name: "Next: pick players" }).click();
    await expect(page).toHaveURL(/\/setup\/players$/);
  });

  await test.step("all ten players: two matches in round 1", async () => {
    await page.getByRole("button", { name: "Pick all" }).click();
    await expect(
      page.getByText(
        `Round 1 will have ${n(MATCHES_PER_ROUND)} matches between two teams of two.`,
        { exact: false },
      ),
    ).toBeVisible();
    await page.getByRole("button", { name: "Next: top players" }).click();
    await expect(page).toHaveURL(/\/setup\/draw$/);
  });

  await test.step("the league ranking picks the top players (BR-061)", async () => {
    await expect(
      page.getByRole("heading", {
        name: `Top players (up to ${n(MATCHES_PER_ROUND)})`,
      }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Next: review" }).click();
    await expect(page).toHaveURL(/\/setup\/review$/);
  });

  await test.step("generate and start opens round 1", async () => {
    evening.tournamentId =
      /\/tournaments\/([0-9a-f-]{36})\//.exec(page.url())?.[1] ?? "";
    expect(evening.tournamentId).not.toBe("");
    await page.getByRole("button", { name: "Generate and start" }).click();
    await expect(page).toHaveURL(tournamentPath("rounds"));
    await expect(page.getByText("Round 1 is in progress")).toBeVisible();
    await expect(
      page
        .getByRole("list", { name: "Matches of round 1" })
        .getByRole("listitem"),
    ).toHaveCount(MATCHES_PER_ROUND);
    // Two of the ten sit out (BR-063).
    await expect(page.getByText(/^Sat out: /)).toBeVisible();
  });
});

test(`${n(ROUNDS)} Monster DYP rounds are played (FR-040)`, async ({
  page,
}) => {
  await logIn(page, organizer);
  const token = await accessTokenOf(page.request, organizer);
  await page.goto(tournamentPath("rounds"));

  /** One result on screen, the other over the API. */
  const playRound = async (round: number) => {
    await expect(
      page.getByText(`Round ${n(round)} is in progress`),
    ).toBeVisible();
    await page
      .getByRole("list", { name: `Matches of round ${n(round)}` })
      .getByRole("link", { name: /^Enter result, / })
      .first()
      .click();
    await saveWin(page, null);

    const open = (
      await matchesOf(
        page.request,
        token,
        evening.leagueId,
        evening.tournamentId,
      )
    ).filter((match) => match.outcome === null);
    expect(open).toHaveLength(MATCHES_PER_ROUND - 1);
    for (const [index, match] of open.entries()) {
      await enterResult(
        page.request,
        token,
        evening.leagueId,
        evening.tournamentId,
        match.id,
        { goals: 10, against: round + index },
      );
    }
    await page.reload();
    await expect(
      page.getByRole("heading", { name: `Round ${n(round)} is complete` }),
    ).toBeVisible();
  };

  await test.step("round 1", () => playRound(1));

  for (let round = 2; round <= ROUNDS; round++) {
    await test.step(`round ${n(round)} is added and played`, async () => {
      await page.getByRole("button", { name: `Add round ${n(round)}` }).click();
      await playRound(round);
    });
  }
});

test("a Lord have mercy knockout of 4 pairs with a third-place match is drawn (FR-045, BR-084)", async ({
  page,
}) => {
  await logIn(page, organizer);
  await page.goto(tournamentPath("rounds"));

  // The standings the knockout follows (BR-103), as the screen shows them.
  const table = page.getByRole("table", { name: /^Standings/ });
  await expect(table.getByRole("row")).toHaveCount(PLAYERS.length + 1);
  const standing = await table
    .getByRole("row")
    .filter({ has: page.getByRole("cell") })
    .evaluateAll((trs) =>
      trs.map((tr) => [...tr.children].map((cell) => cell.textContent)),
    );
  evening.groupPlace = new Map(
    standing.map(([place, name]) => [name ?? "", Number(place)]),
  );
  // Every player once, each with a place.
  expect([...evening.groupPlace.keys()].toSorted()).toEqual(
    [...evening.names.values()].toSorted(),
  );
  expect([...evening.groupPlace.values()].every(Number.isInteger)).toBe(true);

  await page.getByRole("link", { name: "Start the knockout" }).click();
  await expect(page).toHaveURL(tournamentPath("knockout/start"));

  await expect(
    page.getByRole("status", { name: "Players who go through" }),
  ).toHaveText(n(QUALIFIERS));
  await page.getByRole("switch", { name: "Third-place match" }).click();
  await expect(
    page.getByText("On: the semifinal losers play for 3rd place."),
  ).toBeVisible();
  await page.getByRole("radio", { name: /^Lord have mercy/ }).click();
  await expect(
    page.getByText(
      "Pairs are drawn completely at random and placed in the bracket by lot.",
    ),
  ).toBeVisible();
  // The preview of the drawn pairs: every partner is drawn by lot (BR-084).
  // The draw button waits for it by itself (ADR-008).
  const preview = page.getByRole("region", { name: "Preview" });
  await expect(preview.getByRole("listitem")).toHaveCount(QUALIFIERS / 2);
  await expect(preview.getByText("By lot", { exact: true })).toHaveCount(
    QUALIFIERS / 2,
  );
  await expect(page.getByRole("heading", { name: "Semifinals" })).toBeVisible();
  await page.getByRole("button", { name: "Draw the knockout" }).click();
  await expect(page).toHaveURL(tournamentPath("knockout"));

  await expect(
    page.getByRole("article", { name: "Semifinal 1", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("article", { name: "Semifinal 2", exact: true }),
  ).toBeVisible();
  const drawn = await knockout(page);
  expect(drawn.rounds).toHaveLength(1);
  const players = drawn.rounds[0]?.matches.flatMap((match) =>
    match.sides.flatMap((side) => side.player_ids),
  );
  expect(new Set(players).size).toBe(QUALIFIERS);
});

test("a semifinal winner leaves and the organizer picks a non-qualifier to replace them (FR-049, BR-147, BR-148)", async ({
  page,
}) => {
  await logIn(page, organizer);
  await page.goto(tournamentPath("knockout"));

  await test.step("both semifinals are won by their first pair", async () => {
    for (const semifinal of ["Semifinal 1", "Semifinal 2"]) {
      await page
        .getByRole("link", { name: `Enter result, ${semifinal}` })
        .click();
      await saveWin(page, null);
    }
    await expect(page.getByText("Semifinals complete")).toBeVisible();
  });

  const semis = (await knockout(page)).rounds[0]?.matches ?? [];
  const winner = semis.find((match) => match.position === 1)?.sides[0];
  const leaverId = winner?.player_ids[0] ?? "";
  evening.leaver = nameOf(leaverId);
  const inKnockout = new Set(
    semis.flatMap((match) => match.sides.flatMap((side) => side.player_ids)),
  );
  // With a third-place match the semifinal losers are still in, so only the
  // two who did not qualify can come in (BR-147, BR-148).
  const nonQualifiers = [...evening.names.keys()]
    .filter((id) => !inKnockout.has(id))
    .map(nameOf)
    .toSorted((a, b) => a.localeCompare(b));
  expect(nonQualifiers).toHaveLength(PLAYERS.length - QUALIFIERS);
  // The best 8 of the standings went through (BR-080, BR-103): no player
  // who qualified stands below one who did not.
  const worstQualifier = Math.max(
    ...[...inKnockout].map((id) => groupPlaceOf(nameOf(id))),
  );
  for (const name of nonQualifiers) {
    expect(groupPlaceOf(name)).toBeGreaterThanOrEqual(worstQualifier);
  }
  // The organizer picks the better of the two, as in #129.
  const [replacement = "", other = ""] = nonQualifiers.toSorted(
    (a, b) => groupPlaceOf(a) - groupPlaceOf(b) || a.localeCompare(b),
  );
  evening.replacement = replacement;
  evening.otherNonQualifier = other;

  await test.step("the organizer disables the player who left", async () => {
    await page.getByRole("button", { name: "Players", exact: true }).click();
    // FR-049: the rule stands next to the disable button.
    await expect(
      page.getByText(
        "A player who leaves and is replaced earns the points of the worst place they are already sure of. Their replacement earns only what the spot gains on top.",
      ),
    ).toBeVisible();
    await page
      .getByRole("button", { name: `Disable ${evening.leaver}` })
      .click();
    await expect(playerRow(page, evening.leaver)).toContainText(
      "Has left. You can pick a replacement before the next draw.",
    );
  });

  await test.step("the organizer picks the replacement from the non-qualifiers", async () => {
    const pick = page.getByRole("combobox", {
      name: `Replacement for ${evening.leaver}`,
    });
    // Nobody comes in unless the organizer picks them (BR-149).
    await expect(pick).toHaveText("No replacement");
    await expect(
      page.getByText(
        `${evening.leaver} stays in the draw, and their pair loses by walkover.`,
      ),
    ).toBeVisible();
    await pick.click();
    const options = page.getByRole("option");
    // "No replacement" first, then the candidates in the API's order.
    await expect(options).toHaveCount(nonQualifiers.length + 1);
    await expect(options.first()).toHaveText("No replacement");
    const offered = (await options.allTextContents()).slice(1);
    expect(offered.toSorted((a, b) => a.localeCompare(b))).toEqual(
      nonQualifiers,
    );
    await options.filter({ hasText: evening.replacement }).click();
    await expect(pick).toHaveText(evening.replacement);
  });

  await test.step("the final and the third-place match are drawn with the replacement (BR-142, BR-144, BR-148)", async () => {
    await page.getByRole("button", { name: "Draw the final" }).click();
    const final = page.getByRole("article", { name: "Final", exact: true });
    await expect(final).toBeVisible();
    await expect(
      page.getByRole("article", { name: "Third place", exact: true }),
    ).toBeVisible();
    // BR-155: the view marks who came in for whom.
    await expect(final).toContainText(
      `${evening.replacement} in for ${evening.leaver}`,
    );

    const finalSides =
      (await knockout(page)).rounds[1]?.matches.find(
        (match) => match.kind === "standard",
      )?.sides ?? [];
    const finalists = finalSides.flatMap((side) => side.player_ids);
    expect(finalists).not.toContain(leaverId);
    expect(finalists.map(nameOf)).toContain(evening.replacement);
    // The leaver's semifinal partner plays on (BR-142).
    expect(finalists).toContain(winner?.player_ids[1]);

    // BR-153: the player who left is replaced and cannot come back by a click.
    await expect(playerRow(page, evening.leaver)).toContainText(
      `Replaced by ${evening.replacement} in the final.`,
    );
  });
});

test("the replacement's pair wins the final; the places and points follow BR-151 and BR-110", async ({
  page,
}) => {
  await logIn(page, organizer);
  await page.goto(tournamentPath("knockout"));
  const lastRound = (await knockout(page)).rounds[1]?.matches ?? [];
  const sidesOf = (kind: string) =>
    lastRound.find((match) => match.kind === kind)?.sides ?? [];
  const finalSides = sidesOf("standard");
  const names = (side: { player_ids: string[] } | undefined) =>
    (side?.player_ids ?? []).map(nameOf);
  const winners = finalSides.find((side) =>
    names(side).includes(evening.replacement),
  );
  const losers = finalSides.find((side) => side !== winners);
  // The third-place match's first pair wins it (saveWin with null).
  const [thirdWinners, thirdLosers] = sidesOf("third_place");
  const partner =
    names(winners).find((name) => name !== evening.replacement) ?? "";
  evening.partner = partner;

  await test.step("the third-place match and the final finish the tournament (FR-037)", async () => {
    await page.getByRole("link", { name: "Enter result, Third place" }).click();
    await saveWin(page, null);
    await page.getByRole("link", { name: "Enter result, Final" }).click();
    await saveWin(page, evening.replacement);
    await expect(page.getByText("The knockout is finished")).toBeVisible();
    await page.getByRole("link", { name: "See the final places" }).click();
    await expect(page).toHaveURL(tournamentPath("places"));
  });

  const lastPlace = otherNonQualifierPlace();

  await test.step("1st to 4th by the knockout, then the other non-qualifier with 0", async () => {
    const rows = page
      .getByRole("region", { name: "Final places" })
      .getByRole("listitem");
    // 1st, 2nd (with the kept place of the player who left), 3rd, 4th and
    // the non-qualifier who did not come in (BR-145, BR-103).
    await expect(rows).toHaveCount(5);
    // BR-151: the kept 2nd is not shared, so 3rd and 4th keep their numbers.
    for (const [index, place] of [
      "1st",
      "2nd",
      "3rd",
      "4th",
      lastPlace,
    ].entries()) {
      await expect(rows.nth(index)).toHaveText(new RegExp(`^${place}`));
    }

    // BR-151: the replacement takes 1st and earns their own 0 plus 10 − 8;
    // the partner earns the full 10.
    const first = rows.nth(0);
    await expect(first).toContainText(evening.replacement);
    await expect(first).toContainText(partner);
    await expect(first).toContainText("Won the final");
    await expect(first).toContainText(
      `${evening.replacement}: Came in for ${evening.leaver} (+2)`,
    );
    await expect(first).toHaveText(/\+10$/);

    // BR-151: the player who left keeps 2nd, the worst a finalist finishes,
    // without sharing it with the final's losers.
    const second = rows.nth(1);
    for (const name of [...names(losers), evening.leaver]) {
      await expect(second).toContainText(name);
    }
    await expect(second).toContainText("Lost the final");
    await expect(second).not.toContainText("Shared");
    await expect(second).toContainText(
      `${evening.leaver}: Left before the final, replaced by ${evening.replacement}`,
    );
    await expect(second).toHaveText(/\+8 each$/);

    for (const name of names(thirdWinners)) {
      await expect(rows.nth(2)).toContainText(name);
    }
    for (const name of names(thirdLosers)) {
      await expect(rows.nth(3)).toContainText(name);
    }
    await expect(rows.nth(2)).toContainText("Won the third-place match");
    await expect(rows.nth(2)).toHaveText(/\+6 each$/);
    await expect(rows.nth(3)).toContainText("Lost the third-place match");
    await expect(rows.nth(3)).toHaveText(/\+4 each$/);

    // BR-103, BR-110: the other non-qualifier earns 0.
    const last = rows.nth(4);
    await expect(last).toContainText(evening.otherNonQualifier);
    await expect(last).toContainText(/in the standings/);
    await expect(last).toHaveText(/0$/);
    await expect(last).not.toContainText("+");
    await expect(
      page.getByText("After a knockout, players who did not qualify earn 0."),
    ).toBeVisible();
  });
});

test("the season standings count the split points and the replacement's win (BR-151, BR-113)", async ({
  page,
}) => {
  await logIn(page, organizer);
  await page.goto(`/leagues/${evening.leagueId}/standings`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Season standings" }),
  ).toBeVisible();
  const rows = await seasonRows(page.getByRole("table"));
  expect(rows.size).toBe(PLAYERS.length);
  // A replacement who wins the final counts as a tournament winner.
  expect(rows.get(evening.replacement)).toEqual({
    played: 1,
    wins: 1,
    points: 2,
  });
  // The partner earns the full 10: the spot's 10 is split between the
  // replacement (2) and the player who left (8), never paid twice.
  expect(rows.get(evening.partner)).toEqual({
    played: 1,
    wins: 1,
    points: 10,
  });
  expect(rows.get(evening.leaver)).toEqual({ played: 1, wins: 0, points: 8 });
  expect(rows.get(evening.otherNonQualifier)).toEqual({
    played: 1,
    wins: 0,
    points: 0,
  });
  // Both winners count a win, the replacement and their partner.
  const wins = [...rows.values()].reduce((sum, row) => sum + row.wins, 0);
  expect(wins).toBe(2);
  // 1st 10 + 2, 2nd 8 + 8 + 8 (the kept place), 3rd 6 + 6, 4th 4 + 4 and
  // the other non-qualifier 0: the table's points once each, plus the kept
  // 2nd (BR-151).
  const total = [...rows.values()].reduce((sum, row) => sum + row.points, 0);
  expect(total).toBe(56);
});
