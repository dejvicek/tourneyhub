import type { CsMessages, Messages } from "../en";

export const players: CsMessages<Messages["players"]> = {
  list: {
    title: "Hráči",
    lead: "Všichni, koho můžete vybrat do turnaje. Jména jsou jedinečná bez ohledu na velikost písmen.",
    count_one: "{{count}} hráč",
    count_few: "{{count}} hráči",
    count_many: "{{count}} hráče",
    count_other: "{{count}} hráčů",
    empty: "Zatím žádní hráči.",
    emptyBody: "Přidejte lidi, kteří ve vaší skupině hrají.",
    loadFailed: "Hráče se nepodařilo načíst.",
  },
  add: {
    heading: "Přidat hráče",
    name: "Jméno",
    submit: "Přidat",
    adding: "Přidávání…",
    added: "{{name}} je na seznamu.",
  },
  rename: {
    action: "Přejmenovat",
    label: "Přejmenovat: {{name}}",
    name: "Nové jméno pro: {{name}}",
    save: "Uložit",
    cancel: "Zrušit",
    saved: "Přejmenováno na {{name}}.",
  },
  remove: {
    action: "Odebrat",
    label: "Odebrat: {{name}}",
    title: "Odebrat: {{name}}?",
    body: "Dosavadní výsledky, umístění a body zůstanou, ale hráč nepůjde vybrat do nových turnajů. Později ho můžete vrátit. Hráč: {{name}}",
    confirm: "Odebrat",
    cancel: "Ponechat",
    removed: "Odebráno: {{name}}",
    blocked:
      "Tyto turnaje nejsou dokončené a hraje se v nich. Nejdřív je dokončete nebo smažte. Zatím nejde odebrat: {{name}}. Turnaje: {{tournaments}}",
    inTournament: "Hraje v nedokončeném turnaji. Zatím nejde odebrat: {{name}}",
  },
  removed: {
    heading_one: "Odebraný hráč ({{count}})",
    heading_few: "Odebraní hráči ({{count}})",
    heading_many: "Odebraní hráči ({{count}})",
    heading_other: "Odebraní hráči ({{count}})",
    restore: "Vrátit",
    restoreLabel: "Vrátit: {{name}}",
    restored: "Vráceno na seznam: {{name}}",
  },
  errors: {
    taken: "{{name}} už na seznamu je.",
    takenRemoved: "Hráč už je odebraný. Vraťte ho na seznam: {{name}}",
    takenUnknown: "Toto jméno právě někdo použil. Seznam se znovu načetl.",
    limit: "Liga může mít nejvýš 1000 aktivních hráčů. Odebraní se nepočítají.",
    generic: "Nepovedlo se. Zkontrolujte připojení a zkuste to znovu.",
  },
};
