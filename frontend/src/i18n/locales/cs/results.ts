import type { CsMessages, Messages } from "../en";

export const results: CsMessages<Messages["results"]> = {
  enter: { title: "Zadat výsledek" },
  bestOf: {
    belowGoals:
      "Hra {{number}}: ani jedna strana nedala {{goals}} gólů. Výsledek se přesto uloží.",
    title: "Výsledky na více her: BO2, BO3, BO5",
    mode: "Jak zadat hry",
    goals: "Góly",
    winnersOnly: "Jen vítězové",
    scoresRequired: "Tato fáze potřebuje góly každé hry.",
    gameList: "Hry",
    game: "{{number}}. hra",
    now: "Teď",
    editing: "Upravujete {{number}}. hru. Jinou hru vyberete nahoře.",
    games: "{{a}} : {{b}} na hry",
    open: "Zatím {{a}}:{{b}} na hry.",
    win: "{{names}} vyhrávají {{score}} na hry.",
    draw_one: "Remíza 1:1 na hry. Každá dvojice dostane {{count}} bod.",
    draw_other: "Remíza 1:1 na hry. Každá dvojice dostane {{count}} bodů.",
    draw_few: "Remíza 1:1 na hry. Každá dvojice dostane {{count}} body.",
    draw_many: "Remíza 1:1 na hry. Každá dvojice dostane {{count}} bodů.",
    drawNotAllowed:
      "Remízy tu nejsou povolené: jedna strana musí vyhrát obě hry.",
    notNeeded_one: "Není potřeba. Vítěz: {{names}}, vyhrané hry: {{count}}",
    notNeeded_other: "Není potřeba. Vítěz: {{names}}, vyhrané hry: {{count}}",
    notNeeded_few: "Není potřeba. Vítěz: {{names}}, vyhrané hry: {{count}}",
    notNeeded_many: "Není potřeba. Vítěz: {{names}}, vyhrané hry: {{count}}",
    winnerOf: "Vítěz {{number}}. hry",
  },
  documentTitle: "Výsledek: {{match}}",
  subtitle: {
    bo1: "{{tournament}}.",
    bo2: "Na 2 hry: vždy dvě hry. {{tournament}}.",
    bo3: "Na 3 hry. {{tournament}}.",
    bo5: "Na 5 her. {{tournament}}.",
  },
  subtitleOnField: {
    bo1: "Hřiště {{field}}. {{tournament}}.",
    bo2: "Hřiště {{field}}. Na 2 hry: vždy dvě hry. {{tournament}}.",
    bo3: "Hřiště {{field}}. Na 3 hry. {{tournament}}.",
    bo5: "Hřiště {{field}}. Na 5 her. {{tournament}}.",
  },
  seed: "Nasazení {{seed}}",
  goalsFor: "Góly: {{names}}",
  noScore: "–",
  save: "Uložit výsledek",
  unknownSides: "Výsledek jde zadat, až budou známé obě strany.",
  beads: {
    legend: "Góly: {{names}}",
    bead_one: "{{count}} gól: {{names}}",
    bead_other: "{{count}} gólů: {{names}}",
    bead_few: "{{count}} góly: {{names}}",
    bead_many: "{{count}} gólů: {{names}}",
  },
  belowGoals:
    "Ani jedna strana nedala {{goals}} gólů. Výsledek se přesto uloží.",
  simple: {
    hint: "Ťukněte na kuličku se skóre každé dvojice.",
    drawsAllowed:
      "V této lize jsou remízy povolené: dejte oběma dvojicím stejné skóre.",
    drawsNotAllowed: "V této lize nejsou remízy povolené.",
    empty:
      "Ťukněte na poslední kuličku vítěze, góly druhé dvojice můžete doplnit.",
    incomplete: "Doplňte i góly druhé dvojice.",
    needsScores: "Doplňte góly druhé dvojice: tato fáze potřebuje každé skóre.",
    winnerOnly:
      "{{names}} vyhrávají. Uložte hned, nebo doplňte góly druhé dvojice.",
    win: "{{names}} vyhrávají {{score}}.",
    winTop_one:
      "{{names}} vyhrávají {{score}} a jdou do čela s {{count}} bodem.",
    winTop_other:
      "{{names}} vyhrávají {{score}} a jdou do čela s {{count}} body.",
    winTop_few:
      "{{names}} vyhrávají {{score}} a jdou do čela s {{count}} body.",
    winTop_many:
      "{{names}} vyhrávají {{score}} a jdou do čela s {{count}} body.",
    draw_one: "Remíza {{score}}. Každá dvojice dostane {{count}} bod.",
    draw_other: "Remíza {{score}}. Každá dvojice dostane {{count}} bodů.",
    draw_few: "Remíza {{score}}. Každá dvojice dostane {{count}} body.",
    draw_many: "Remíza {{score}}. Každá dvojice dostane {{count}} bodů.",
    drawNotAllowed:
      "V této lize nejsou remízy povolené: jedna dvojice potřebuje víc gólů.",
  },
  walkover: {
    open: "Zapsat raději kontumaci",
    hint: "Kontumace se počítá jako běžná výhra a prohra, bez skóre.",
    legend: "Kdo vyhrává kontumačně",
    option: "{{names}} vyhrávají kontumačně",
    save: "Uložit kontumaci",
    cancel: "Zadat raději skóre",
  },
  clear: {
    open: "Smazat výsledek",
    title: "Smazat tento výsledek?",
    body: "{{match}} se vrátí mezi čekající. Hned půjde na volné hřiště, pokud jeho hráči nehrají jinde.",
    bodyFinished:
      "{{match}} se vrátí mezi čekající a hned půjde na volné hřiště. Ukončený turnaj se znovu otevře.",
    cancel: "Ponechat",
    confirm: "Smazat výsledek",
  },
  locked: {
    group: {
      title: "Výsledky skupiny jsou zamčené",
      body: "Vyřazovací fáze je vylosovaná. Chcete-li výsledek změnit, nejdřív ji smažte.",
    },
    knockout: {
      title: "Tento výsledek je zamčený",
      body: "Pozdější zápas už má výsledek. Chcete-li změnit tento, nejdřív smažte ten.",
    },
    winner: {
      title: "Vítěz je už určený",
      body: "Pozdější kolo vyřazovací části je vylosované. Skóre můžete opravit, dokud vyhrává stejná dvojice. Chcete-li změnit vítěze, smažte kola vyřazovací části po tomto kole.",
    },
  },
  errors: {
    draw: "Remízy tu nejsou povolené.",
    scores: "Zadejte góly obou stran v každé hře.",
    mismatch:
      "Ve hře {{game}} góly neodpovídají vítězi: vítěz dá víc gólů, remíza stejně.",
    format: "Tyto hry nedávají výsledek v tomto formátu zápasu.",
    locked: "Po vylosování vyřazovací fáze jsou výsledky skupiny zamčené.",
    lockedKnockout: "Pozdější zápas už má výsledek. Nejdřív smažte ten.",
    lockedRound:
      "Toto kolo je zamčené, protože už je vylosované kolo {{round}}. Pokud ho chcete změnit, smažte novější kola.",
    lockedWinner:
      "Vítěz je už určený, protože je vylosované pozdější kolo vyřazovací části. Opravte skóre, nebo smažte kola vyřazovací části po tomto kole a změňte vítěze.",
    sidesChanged:
      "Dvojice v tomto zápase se změnily, obrazovka byla znovu načtena.",
    seasonClosed:
      "Sezóna byla mezitím uzavřena. Její výsledky už nejdou změnit.",
    changed: "Zápas se mezitím změnil. Byl znovu načten.",
    generic:
      "Výsledek se nepodařilo uložit. Zkontrolujte ho a zkuste to znovu.",
  },
};
