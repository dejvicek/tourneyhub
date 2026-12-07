import { describe, expect, it } from "vitest";

import { ApiError } from "@/api/client";
import { i18n } from "@/i18n";

import { errorText } from "./errorText";

const refused = (code: string) => new ApiError(422, { code, detail: {} });

describe("errorText", () => {
  it.each([
    ["en", "late_entry_not_allowed", "This tournament takes no late players."],
    [
      "en",
      "player_already_in_tournament",
      "This player is already in the tournament.",
    ],
    [
      "cs",
      "late_entry_not_allowed",
      "Do tohoto turnaje se hráči přihlásit později nemohou.",
    ],
    ["cs", "player_already_in_tournament", "Tento hráč už v turnaji je."],
    [
      "en",
      "no_bye_free",
      "No bye is free. A late player plays in place of a bye only until every first-round match has a result.",
    ],
    [
      "cs",
      "no_bye_free",
      "Žádný volný los není k dispozici. Pozdní hráč může nastoupit místo volného losu, jen dokud nemají výsledek všechny zápasy 1. kola.",
    ],
  ])(
    "shows its own text in %s for %s (FR-047, BR-045)",
    (language, code, text) => {
      expect(errorText(i18n.getFixedT(language), refused(code))).toBe(text);
    },
  );
});

describe("errorText for a batch larger than the free byes (FR-047, BR-045)", () => {
  it.each([
    ["en", 2, "Only 2 byes are free. Add at most that many at once."],
    ["cs", 2, "Volné jsou jen 2 losy. Najednou jich přidejte nejvýš tolik."],
  ])("names the free byes in %s", (language, free, text) => {
    const error = new ApiError(422, { code: "no_bye_free", detail: { free } });
    expect(errorText(i18n.getFixedT(language), error)).toBe(text);
  });
});
