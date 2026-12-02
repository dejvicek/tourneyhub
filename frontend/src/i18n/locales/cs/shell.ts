import type { CsMessages, Messages } from "../en";

export const shell: CsMessages<Messages["shell"]> = {
  nav: {
    label: "Hlavní",
    tournaments: "Turnaje",
    standings: "Pořadí",
    seasonStandings: "Pořadí sezóny",
    players: "Hráči",
    league: "Liga",
    leagueSettings: "Nastavení ligy",
  },
  seasonName: "Sezóna {{number}}",
  leagueContext: "{{league}}, {{season}}",
  switchLeague: "Změnit ligu",
  myLeagues: "Moje ligy",
  copyShareLink: "Kopírovat odkaz ke sdílení",
  shareLinkCopied: "Odkaz ke sdílení je zkopírovaný",
  shareLinkFailed: "Odkaz se nepodařilo zkopírovat",
  shareLinkConfirmed: "Potvrzeno. Odkaz zkopírujete dalším klepnutím.",
  shareLinkConfirmFailed: "Potvrzení se neuložilo. Zkuste to znovu.",
  confirmShare: {
    title: "Než odkaz nasdílíte",
    body: "Hráči této ligy vědí, že odkaz ke sdílení zveřejní jejich jména a výsledky.",
    cancel: "Zrušit",
    confirm: "Potvrdit",
  },
  signedInAs: "Přihlášený účet: {{name}}",
};
