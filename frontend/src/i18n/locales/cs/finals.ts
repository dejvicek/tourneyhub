import type { CsMessages, Messages } from "../en";

export const finals: CsMessages<Messages["finals"]> = {
  common: {
    loadFailed: "Nepodařilo se to načíst.",
    retry: "Zkusit znovu",
    stale:
      "Na jiném zařízení se to změnilo, proto jsme stránku načetli znovu. Zkontrolujte to a zkuste to ještě jednou.",
    failed: "Nepovedlo se. Zkuste to znovu.",
    refused: "To teď nejde.",
    kicker: "{{league}}, {{season}}",
    date: "{{date, datetime(day: numeric; month: long)}}",
    cancel: "Zrušit",
    back: "Zpět",
    notReady: "Turnaj teď není v tomto kroku.",
    backToTournaments: "Zpět na turnaje",
    names: {
      pair: "{{first}} & {{second}}",
      team: "{{first}} / {{second}}",
    },
    unknown: "Neznámý hráč",
    byLot: "Losem",
  },
  errors: {
    modeRequired: "Vyberte, jak se utvoří týmy.",
    qualifiersOdd: "Dvojice potřebují sudý počet hráčů.",
    groupNotDone:
      "Před losem vyřazovací fáze musí mít výsledek každý zápas skupiny.",
    qualifiers:
      "Do této vyřazovací fáze může postoupit {{minimum}} až {{maximum}} účastníků.",
    formatNotSupported: "Tato vyřazovací fáze pro tento formát zatím není.",
    modeNotApplicable: "Takto se týmy tvoří jen po kolech Monster DYP.",
    phaseNotDeletable:
      "Smazat jde jen vyřazovací fázi, která následuje po skupině.",
    seasonClosed:
      "Sezóna byla mezitím uzavřena, takže v ní už nic nejde změnit.",
    qualifiersChanged:
      "Výsledek ve skupině změnil, kdo postupuje, proto jsme náhled načetli znovu. Zkontrolujte ho a losujte znovu.",
    finalHasResult:
      "Finále už má výsledek, takže jeho formát nejde změnit. Nejdřív výsledek smažte.",
    roundNumberChanged:
      "Kola se změnila na jiném zařízení, proto jsme je načetli znovu. Zkontrolujte je a zkuste to ještě jednou.",
    roundNotComplete:
      "Než se vylosuje další kolo, musí mít výsledek každý zápas tohoto kola.",
    roundNotNewest: "Smazat jde jen poslední kolo. Kola jsme načetli znovu.",
    notEnoughEntries:
      "Další kolo potřebuje aspoň 2 hráče nebo dvojice, kteří nejsou mimo hru.",
    notEnoughPlayers:
      "Další kolo potřebuje aspoň {{minimum}} hráče, kteří nejsou mimo hru.",
    groupPhaseLocked:
      "Vyřazovací fáze je vylosovaná, takže kola i rozhodující pravidla jsou pevná. Nejdřív vyřazovací fázi smažte.",
    lateEntryNotAllowed:
      "Do tohoto turnaje se hráči přihlásit později nemohou.",
    playerAlreadyInTournament: "Tento hráč už v turnaji je.",
    replacementGivenTwice_one:
      "Zkontrolujte výběr a losujte znovu. Víckrát vybráno nebo nahrazeno: {{names}}",
    replacementGivenTwice_few:
      "Zkontrolujte výběr a losujte znovu. Víckrát vybráno nebo nahrazeno: {{names}}",
    replacementGivenTwice_many:
      "Zkontrolujte výběr a losujte znovu. Víckrát vybráno nebo nahrazeno: {{names}}",
    replacementGivenTwice_other:
      "Zkontrolujte výběr a losujte znovu. Víckrát vybráno nebo nahrazeno: {{names}}",
    replacedPlayerNotLeft_one:
      "Náhradníka nelze vybrat za hráče, který už není mimo hru nebo nehraje další kolo. Zkontrolujte výběr a losujte znovu. Týká se: {{names}}",
    replacedPlayerNotLeft_few:
      "Náhradníky nelze vybrat za hráče, kteří už nejsou mimo hru nebo nehrají další kolo. Zkontrolujte výběr a losujte znovu. Týká se: {{names}}",
    replacedPlayerNotLeft_many:
      "Náhradníky nelze vybrat za hráče, kteří už nejsou mimo hru nebo nehrají další kolo. Zkontrolujte výběr a losujte znovu. Týká se: {{names}}",
    replacedPlayerNotLeft_other:
      "Náhradníky nelze vybrat za hráče, kteří už nejsou mimo hru nebo nehrají další kolo. Zkontrolujte výběr a losujte znovu. Týká se: {{names}}",
    notAReplacementCandidate_one:
      "Jako náhradníka nelze vybrat hráče, který je ještě ve hře, je mimo hru nebo už byl nahrazen. Zkontrolujte výběr a losujte znovu. Týká se: {{names}}",
    notAReplacementCandidate_few:
      "Jako náhradníky nelze vybrat hráče, kteří jsou ještě ve hře, jsou mimo hru nebo už byli nahrazeni. Zkontrolujte výběr a losujte znovu. Týká se: {{names}}",
    notAReplacementCandidate_many:
      "Jako náhradníky nelze vybrat hráče, kteří jsou ještě ve hře, jsou mimo hru nebo už byli nahrazeni. Zkontrolujte výběr a losujte znovu. Týká se: {{names}}",
    notAReplacementCandidate_other:
      "Jako náhradníky nelze vybrat hráče, kteří jsou ještě ve hře, jsou mimo hru nebo už byli nahrazeni. Zkontrolujte výběr a losujte znovu. Týká se: {{names}}",
    noByeFree:
      "Žádný volný los není k dispozici. Pozdní hráč může nastoupit místo volného losu, jen dokud nemají výsledek všechny zápasy 1. kola.",
    noByeFreeSome_one:
      "Volný je jen {{count}} los. Najednou jich přidejte nejvýš tolik.",
    noByeFreeSome_few:
      "Volné jsou jen {{count}} losy. Najednou jich přidejte nejvýš tolik.",
    noByeFreeSome_many:
      "Volného je jen {{count}} losu. Najednou jich přidejte nejvýš tolik.",
    noByeFreeSome_other:
      "Volných je jen {{count}} losů. Najednou jich přidejte nejvýš tolik.",
  },
  place: {
    label: "{{place}}{{suffix}}",
    suffix: { one: ".", two: ".", few: ".", other: "." },
    range: "{{from}} až {{to}}",
  },
  format: {
    bo1: "Jedna hra",
    bo2: "Dvě hry",
    bo3: "Na dvě vítězné hry",
    bo5: "Na tři vítězné hry",
  },
  roundName: {
    round_of_256: "1/128 finále",
    round_of_128: "1/64 finále",
    round_of_64: "1/32 finále",
    round_of_32: "Šestnáctifinále",
    round_of_16: "Osmifinále",
    quarterfinal: "Čtvrtfinále",
    semifinal: "Semifinále",
    final: "Finále",
  },
  matchTitle: {
    round_of_256: "1/128 finále, zápas {{n}}",
    round_of_128: "1/64 finále, zápas {{n}}",
    round_of_64: "1/32 finále, zápas {{n}}",
    round_of_32: "Šestnáctifinále, zápas {{n}}",
    round_of_16: "Osmifinále, zápas {{n}}",
    quarterfinal: "Čtvrtfinále {{n}}",
    semifinal: "Semifinále {{n}}",
    final: "Finále",
    third_place: "O 3. místo",
  },
  knockout: {
    title: "Vyřazovací část",
    phases: "Fáze",
    roundRobin: "Každý s každým",
    knockout: "Vyřazovací část",
    rounds: "Kola vyřazovací části",
    bracket: "Pavouk",
    noKnockout: "Tento turnaj nemá vyřazovací část.",
    finishedTitle: "Vyřazovací část je dohraná",
    seePlaces: "Zobrazit konečné pořadí",
    played: "Odehráno",
    ready: "Připraveno ke hře",
    waiting: "Čeká",
    onField: "Na hřišti {{field}}",
    bye: "Volný los",
    byeFor: "{{name}}, volný los",
    tbd: "Bude určeno",
    winner: "Vítěz",
    winnerPlays: "Vítěz hraje: {{match}}",
    enterResult: "Zadat výsledek",
    enterResultFor: "Zadat výsledek, {{match}}",
    changeResult: "Změnit výsledek",
    changeResultFor: "Změnit výsledek, {{match}}",
    locked:
      "Zamčeno: pozdější zápas už má výsledek. Nejdřív smažte ten, pak jde změnit tento.",
    walkover: "Kontumace",
    formatAndField: "{{format}}, hřiště {{field}}",
    placesSoFar: "Dosavadní umístění",
    placesNone: "Zatím není rozhodnuté žádné místo.",
    placesLine: "{{place}}: {{names}}",
    placesLineShared: "{{place}}, společně: {{names}}",
    placesFinal: "1. a 2. místo rozhodne finále.",
    finalFormat: "Formát finále",
    finalFormatHint: "Změnit ho jde, dokud finále nemá výsledek.",
    delete: "Smazat vyřazovací část",
    deleteTitle: "Smazat vyřazovací část?",
    deleteBody:
      "Pavouk i jeho výsledky se odstraní. Základní část se odemkne a znovu si vyberete, co bude dál.",
    deleteConfirm: "Smazat vyřazovací část",
  },
  remix: {
    betweenTitle: "Dohráno: {{round}}",
    drawNext: "Vylosovat: {{name}}",
    inProgressBody_one: "{{count}} zápas ještě nemá výsledek.",
    inProgressBody_few: "{{count}} zápasy ještě nemají výsledek.",
    inProgressBody_many: "{{count}} zápasu ještě nemá výsledek.",
    inProgressBody_other: "{{count}} zápasů ještě nemá výsledek.",
    deleteRound: "Smazat kolo: {{round}}",
    deleteTitle: "Smazat kolo: {{round}}?",
    deleteBody_one:
      "Vylosované dvojice a {{count}} výsledek se odstraní. Vítěze předchozího kola bude možné znovu změnit.",
    deleteBody_few:
      "Vylosované dvojice a {{count}} výsledky se odstraní. Vítěze předchozího kola bude možné znovu změnit.",
    deleteBody_many:
      "Vylosované dvojice a {{count}} výsledku se odstraní. Vítěze předchozího kola bude možné znovu změnit.",
    deleteBody_other:
      "Vylosované dvojice a {{count}} výsledků se odstraní. Vítěze předchozího kola bude možné znovu změnit.",
    deleteBodyNone:
      "Vylosované dvojice se odstraní. Vítěze předchozího kola bude možné znovu změnit.",
    deleteBodyFirstNone:
      "Vylosované dvojice se odstraní. Tím se smaže celá vyřazovací část a základní část se odemkne.",
    deleteBodyFirst_one:
      "Vylosované dvojice a {{count}} výsledek se odstraní. Tím se smaže celá vyřazovací část a základní část se odemkne.",
    deleteBodyFirst_few:
      "Vylosované dvojice a {{count}} výsledky se odstraní. Tím se smaže celá vyřazovací část a základní část se odemkne.",
    deleteBodyFirst_many:
      "Vylosované dvojice a {{count}} výsledku se odstraní. Tím se smaže celá vyřazovací část a základní část se odemkne.",
    deleteBodyFirst_other:
      "Vylosované dvojice a {{count}} výsledků se odstraní. Tím se smaže celá vyřazovací část a základní část se odemkne.",
    leftNotice_one: "Už nehraje, ale zůstává v losování: {{names}}",
    leftNotice_few: "Už nehrají, ale zůstávají v losování: {{names}}",
    leftNotice_many: "Už nehrají, ale zůstávají v losování: {{names}}",
    leftNotice_other: "Už nehrají, ale zůstávají v losování: {{names}}",
    inProgressTitle: "Hraje se: {{round}}",
    winnerFixed: "Vítěz je už určený",
    left: "Už nehraje",
    drawnAfter: "Losuje se po: {{previous}}",
    drawnLater: "Losuje se později",
    cameIn: "{{in}} (náhrada za: {{out}})",
    nextDrawLead: "Vyberte, kdo nastoupí za každého hráče, který odešel.",
    replacementFor: "Náhradník za: {{name}}",
    noReplacement: "Bez náhradníka",
    staysWithout: "Dvojice prohraje kontumačně. Zůstává v losování: {{name}}",
    staysIn: "Dvojice prohraje kontumačně. Bez náhradníka: {{name}}",
    players: {
      title: "Hráči",
      help: "Vypněte hráče, který odešel. Pokud je ještě ve hře, můžete mu před dalším losováním vybrat náhradníka. Pokud už nehraje, jako náhradník se přeskočí.",
      points:
        "Hráč, který odejde a je nahrazen, dostane body za nejhorší umístění, které už má jisté. Náhradník dostane ke svým bodům jen to, o co se umístění ještě zlepší.",
      helpLast:
        "Vypněte hráče, který odešel. Další losování už nebude, takže za něj nikdo nenastoupí.",
      stillIn: "Ve hře.",
      knockedOut: "Vyřazení. Může nastoupit jako náhradník.",
      leftOpen: "Odchod. Dvojice prohraje zápas tohoto kola kontumačně.",
      leftNext: "Odchod. Před dalším losováním můžete vybrat náhradníka.",
      notHere: "Není tu. Jako náhradník se přeskočí.",
      notQualified: "Bez postupu. Může nastoupit jako náhradník.",
      notQualifiedLast: "Bez postupu.",
      knockedOutLast: "Vyřazení.",
      notHereLast: "Není tu.",
      leftLast: "Odchod.",
      replaced:
        "Náhrada: {{name}} (kolo: {{round}}). Vrátit se lze, jen když to kolo smažete.",
    },
  },
  finished: {
    title: "Dohráno",
    winners: "Vítězové",
    wonFinal: "Finále {{score}}, soupeř: {{opponent}}",
    wonFinalScore: "Vítězství ve finále {{score}}",
    wonStandings: "První v tabulce",
    earnsEach_one: "Oba dostanou {{count}} bod do sezóny.",
    earnsEach_few: "Oba dostanou {{count}} body do sezóny.",
    earnsEach_many: "Oba dostanou {{count}} bodu do sezóny.",
    earnsEach_other: "Oba dostanou {{count}} bodů do sezóny.",
    earnsOwn_one: "Dostane {{count}} bod do sezóny.",
    earnsOwn_few: "Dostane {{count}} body do sezóny.",
    earnsOwn_many: "Dostane {{count}} bodu do sezóny.",
    earnsOwn_other: "Dostane {{count}} bodů do sezóny.",
    places: "Konečné pořadí",
    reason: {
      won_final: "Výhra ve finále {{score}}",
      won_final_noscore: "Výhra ve finále",
      lost_final: "Prohra ve finále",
      won_third_place: "Výhra v zápase o 3. místo",
      lost_third_place: "Prohra v zápase o 3. místo",
      lostIn: {
        round_of_256: "Konec v 1/128 finále",
        round_of_128: "Konec v 1/64 finále",
        round_of_64: "Konec v 1/32 finále",
        round_of_32: "Konec v šestnáctifinále",
        round_of_16: "Konec v osmifinále",
        quarterfinal: "Konec ve čtvrtfinále",
        semifinal: "Konec v semifinále",
        final: "Konec ve finále",
      },
      group_round_robin: "{{place}} místo ve hře každý s každým",
      group_standings: "{{place}} místo v tabulce",
      shared: "Společné místo. {{reason}}.",
      leftBefore: {
        round_of_256: "odchod před 1/128 finále, náhrada: {{name}}",
        round_of_128: "odchod před 1/64 finále, náhrada: {{name}}",
        round_of_64: "odchod před 1/32 finále, náhrada: {{name}}",
        round_of_32: "odchod před šestnáctifinále, náhrada: {{name}}",
        round_of_16: "odchod před osmifinále, náhrada: {{name}}",
        quarterfinal: "odchod před čtvrtfinále, náhrada: {{name}}",
        semifinal: "odchod před semifinále, náhrada: {{name}}",
        final: "odchod před finále, náhrada: {{name}}",
      },
      leftBeforeThirdPlace: "odchod před zápasem o 3. místo, náhrada: {{name}}",
      cameInLine: "{{name}} (náhrada za: {{other}})",
      withPoints: "{{line}} ({{points}})",
      named: "{{name}}: {{reason}}",
      leftLine: "{{name}} – {{reason}}",
    },
    pointsEach: "+{{points}} každý",
    pointsOwn: "+{{points}}",
    pointsNone: "0",
    pointsNote:
      "Body jsou z tabulky ligy: {{points}}. Kdo sdílí místo, dělí se o body za místa, která zabírá, zaokrouhleno dolů. S výchozí tabulkou dostane každý na sdíleném 5. místě 1 bod.",
    pointsNoteNonQualifiers:
      "Po vyřazovací části dostanou hráči, kteří do ní nepostoupili, 0 bodů.",
    seasonTitle: "Pořadí: {{season}}",
    seasonLead:
      "Doplněno o body z tohoto turnaje. Prvních {{shown}} z {{total}}.",
    seasonChange: "{{change}}",
    changePoints: "+{{points}}",
    changeUp: "{{points}}, o {{count}} výš",
    changeDown: "{{points}}, o {{count}} níž",
    seasonList: "Pořadí sezóny po tomto turnaji",
    seasonFull: "Celé pořadí sezóny",
    reopenNote:
      "Je potřeba opravit výsledek? Změňte ho v pavouku nebo v rozpisu. Turnaj se vrátí do hry a sezóna se přepočítá.",
    shareLink: "Odkaz ke sdílení",
  },
  rounds: {
    title: "Kola",
    summary: "{{date, datetime(day: numeric; month: long)}}, {{entries}}",
    roundChips: "Kolo",
    chip: "{{round}}",
    matches: "Zápasy kola {{round}}",
    noResult: "Zadat výsledek",
    noResultFor: "Zadat výsledek, {{match}}",
    satOut: "Odpočívali: {{names}}",
    disabled: "Mimo hru: {{names}}",
    noMatches: "V tomto kole nejsou žádné zápasy.",
    decisionTitle: "Kolo {{round}} je hotové",
    decisionBody_one:
      "Aktivní: {{active}}. Doporučujeme alespoň {{count}} kolo, odehráno máte {{played}}. Přidejte další kolo, nebo pokračujte dál.",
    decisionBody_few:
      "Aktivní: {{active}}. Doporučujeme alespoň {{count}} kola, odehráno máte {{played}}. Přidejte další kolo, nebo pokračujte dál.",
    decisionBody_many:
      "Aktivní: {{active}}. Doporučujeme alespoň {{count}} kola, odehráno máte {{played}}. Přidejte další kolo, nebo pokračujte dál.",
    decisionBody_other:
      "Aktivní: {{active}}. Doporučujeme alespoň {{count}} kol, odehráno máte {{played}}. Přidejte další kolo, nebo pokračujte dál.",
    notRounds: "Tento turnaj nemá kola, která by se přidávala.",
    inProgressTitle: "Kolo {{round}} běží",
    inProgressBody_one: "{{count}} zápas ještě nemá výsledek.",
    inProgressBody_few: "{{count}} zápasy ještě nemají výsledek.",
    inProgressBody_many: "{{count}} zápasu ještě nemá výsledek.",
    inProgressBody_other: "{{count}} zápasů ještě nemá výsledek.",
    addRound: "Přidat kolo {{round}}",
    startKnockout: "Začít vyřazovací část",
    finish: "Ukončit turnaj",
    deleteRound: "Smazat kolo {{round}}",
    finishTitle: "Ukončit turnaj?",
    finishBody:
      "Umístění a body do sezóny se spočítají z dnešní tabulky. Výsledek můžete potom ještě opravit.",
    finishConfirm: "Ukončit turnaj",
    deleteTitle: "Smazat kolo {{round}}?",
    deleteBody:
      "Kolo, jeho zápasy i výsledky se odstraní a kolo {{previous}} půjde znovu měnit.",
    deleteBodyFirst:
      "Kolo, jeho zápasy i výsledky se odstraní a turnaj se vrátí do příprav.",
    deleteConfirm: "Smazat kolo {{round}}",
    standings: "Tabulka",
    standingsQualifiers_one: "Tabulka, postupuje nejlepší {{count}}",
    standingsQualifiers_few: "Tabulka, postupují nejlepší {{count}}",
    standingsQualifiers_many: "Tabulka, postupuje nejlepších {{count}}",
    standingsQualifiers_other: "Tabulka, postupuje nejlepších {{count}}",
    knockoutDrawn:
      "Vyřazovací část je rozlosovaná. Smažte ji, pokud chcete přidat kolo nebo změnit výsledky kola {{round}}.",
    goToKnockout: "Přejít na vyřazovací část",
    columns: {
      place: "Místo",
      player: "Hráč",
      points: "Body",
      bh1: "BH1",
      bh2: "BH2",
      score_difference: "Rozdíl",
      satOut: "Volno",
      satOutFull: "Volná kola",
    },
    disabledLabel: "Mimo hru",
    joinedLabel: "Připojen v kole {{round}}",
    cutLine: "Hranice postupu",
  },
  tiebreakers: {
    footnote:
      "Stejně bodů? Rozhodují v tomto pořadí: {{order}}. BH1 je součet bodů všech soupeřů, se kterými jste hráli.",
    footnoteNone: "Stejně bodů? Hráči se dělí o místo.",
    names: { bh1: "BH1", bh2: "BH2", score_difference: "Rozdíl skóre" },
    change: "Změnit rozhodující pravidla",
    locked:
      "Pořadí je pevné, dokud je vyřazovací část rozlosovaná. Chcete-li pořadí změnit, vyřazovací část smažte.",
    title: "Rozhodující pravidla",
    lead: "Každé zapněte nebo vypněte a seřaďte je. Tabulka se hned přepočítá.",
    on: "{{name}} zapnuto",
    moveUp: "Posunout {{name}} nahoru",
    moveDown: "Posunout {{name}} dolů",
    save: "Uložit",
    position: "{{position}}",
  },
  players: {
    title: "Hráči",
    addLate: "Přidat pozdního hráče",
    summary_one: "{{count}} hráč, {{active}} aktivních",
    summary_few: "{{count}} hráči, {{active}} aktivních",
    summary_many: "{{count}} hráče, {{active}} aktivních",
    summary_other: "{{count}} hráčů, {{active}} aktivních",
    help: "Vypněte toho, kdo musí na chvíli odejít. Jeho body zůstanou a po opětovném zapnutí hraje od dalšího kola.",
    playing: "Hraje.",
    playingPair: "Hrají.",
    satOut: "Volno v kole {{round}}.",
    satOutPair: "Volno v kole {{round}}.",
    disabledSince: "Mimo hru od kola {{round}}. Do nových kol se nelosuje.",
    joined: "Příchod později, v kole {{round}}.",
    joinedPair: "Příchod později, v kole {{round}}.",
    disable: "Vypnout",
    enable: "Zapnout",
    disableFor: "Vypnout hráče: {{name}}",
    disableForPair: "Vypnout dvojici: {{name}}",
    enableFor: "Zapnout hráče: {{name}}",
    enableForPair: "Zapnout dvojici: {{name}}",
    disabledDone: "Mimo hru: {{name}}",
    disabledDonePair: "Mimo hru: {{name}}",
    enabledDone: "Znovu zapnuto: {{name}}",
    enabledDonePair: "Znovu zapnuto: {{name}}",
    lateTitle: "Přidat pozdního hráče",
    lateLead:
      "Ze seznamu hráčů ligy. Začne s 0 body a hraje od kola {{round}}.",
    lateNone: "Všichni hráči ligy už v tomto turnaji jsou.",
    lateRank: "{{rank}}",
    latePoints_one: "{{count}} b.",
    latePoints_few: "{{count}} b.",
    latePoints_many: "{{count}} b.",
    latePoints_other: "{{count}} b.",
    latePick: "Pozdní hráči",
    lateMore: "Vyberte jednoho nebo více hráčů: přidají se všichni najednou.",
    latePairMore:
      "Chcete-li přidat více dvojic, vyberte dva hráče, klepněte na „Přidat další dvojici“ a vyberte další dva. Přidají se všechny najednou.",
    lateByeMore_one:
      "Najednou může nastoupit až {{count}} pozdní hráč. Dostanou další nasazení podle žebříčku ligy a nastoupí místo volných losů nejníže nasazených; kdo nastoupí místo kterého losu, pak ukáže pavouk.",
    lateByeMore_few:
      "Najednou mohou nastoupit až {{count}} pozdní hráči. Dostanou další nasazení podle žebříčku ligy a nastoupí místo volných losů nejníže nasazených; kdo nastoupí místo kterého losu, pak ukáže pavouk.",
    lateByeMore_many:
      "Najednou může nastoupit až {{count}} pozdního hráče. Dostanou další nasazení podle žebříčku ligy a nastoupí místo volných losů nejníže nasazených; kdo nastoupí místo kterého losu, pak ukáže pavouk.",
    lateByeMore_other:
      "Najednou může nastoupit až {{count}} pozdních hráčů. Dostanou další nasazení podle žebříčku ligy a nastoupí místo volných losů nejníže nasazených; kdo nastoupí místo kterého losu, pak ukáže pavouk.",
    latePairByeMore_one:
      "Najednou může nastoupit až {{count}} pozdní dvojice. Dostanou další nasazení podle žebříčku ligy a nastoupí místo volných losů nejníže nasazených; kdo nastoupí místo kterého losu, pak ukáže pavouk.",
    latePairByeMore_few:
      "Najednou mohou nastoupit až {{count}} pozdní dvojice. Dostanou další nasazení podle žebříčku ligy a nastoupí místo volných losů nejníže nasazených; kdo nastoupí místo kterého losu, pak ukáže pavouk.",
    latePairByeMore_many:
      "Najednou může nastoupit až {{count}} pozdní dvojice. Dostanou další nasazení podle žebříčku ligy a nastoupí místo volných losů nejníže nasazených; kdo nastoupí místo kterého losu, pak ukáže pavouk.",
    latePairByeMore_other:
      "Najednou může nastoupit až {{count}} pozdních dvojic. Dostanou další nasazení podle žebříčku ligy a nastoupí místo volných losů nejníže nasazených; kdo nastoupí místo kterého losu, pak ukáže pavouk.",
    latePairsMade_one: "{{count}} hotová dvojice",
    latePairsMade_few: "{{count}} hotové dvojice",
    latePairsMade_many: "{{count}} hotové dvojice",
    latePairsMade_other: "{{count}} hotových dvojic",
    anotherPair: "Přidat další dvojici",
    remove: "Odebrat",
    removePair: "Odebrat dvojici {{name}}",
    warnBodyMany_one:
      "{{name}}: zmeškaná kola, která nic nepřinášejí: {{count}}. Hráči, kteří se později potkají s přidanými hráči, dostanou nižší BH1 a BH2. Přidat je lze i tak.",
    warnBodyMany_few:
      "{{name}}: zmeškaná kola, která nic nepřinášejí: {{count}}. Hráči, kteří se později potkají s přidanými hráči, dostanou nižší BH1 a BH2. Přidat je lze i tak.",
    warnBodyMany_many:
      "{{name}}: zmeškaná kola, která nic nepřinášejí: {{count}}. Hráči, kteří se později potkají s přidanými hráči, dostanou nižší BH1 a BH2. Přidat je lze i tak.",
    warnBodyMany_other:
      "{{name}}: zmeškaná kola, která nic nepřinášejí: {{count}}. Hráči, kteří se později potkají s přidanými hráči, dostanou nižší BH1 a BH2. Přidat je lze i tak.",
    addConfirmMany_one: "Přidat {{count}} hráče od kola {{round}}",
    addConfirmMany_few: "Přidat {{count}} hráče od kola {{round}}",
    addConfirmMany_many: "Přidat {{count}} hráče od kola {{round}}",
    addConfirmMany_other: "Přidat {{count}} hráčů od kola {{round}}",
    addConfirmManyPair_one: "Přidat {{count}} dvojici od kola {{round}}",
    addConfirmManyPair_few: "Přidat {{count}} dvojice od kola {{round}}",
    addConfirmManyPair_many: "Přidat {{count}} dvojice od kola {{round}}",
    addConfirmManyPair_other: "Přidat {{count}} dvojic od kola {{round}}",
    addConfirmManyBye_one: "Přidat {{count}} hráče místo volného losu",
    addConfirmManyBye_few: "Přidat {{count}} hráče místo volných losů",
    addConfirmManyBye_many: "Přidat {{count}} hráče místo volných losů",
    addConfirmManyBye_other: "Přidat {{count}} hráčů místo volných losů",
    addConfirmManyPairBye_one: "Přidat {{count}} dvojici místo volného losu",
    addConfirmManyPairBye_few: "Přidat {{count}} dvojice místo volných losů",
    addConfirmManyPairBye_many: "Přidat {{count}} dvojice místo volných losů",
    addConfirmManyPairBye_other: "Přidat {{count}} dvojic místo volných losů",
    lateDoneMany: "Přidáno, hraje od kola {{round}}: {{names}}",
    lateByeDoneMany: "Přidáno, v 1. kole hraje místo volných losů: {{names}}",
    warnTitle: "Ostatním to může připadat nespravedlivé",
    warnBody_one:
      "{{name}}: zmeškaná kola, která nic nepřinášejí: {{count}}. Hráči, kteří se později potkají s přidaným hráčem, dostanou nižší BH1 a BH2. Přidat ho lze i tak.",
    warnBody_few:
      "{{name}}: zmeškaná kola, která nic nepřinášejí: {{count}}. Hráči, kteří se později potkají s přidaným hráčem, dostanou nižší BH1 a BH2. Přidat ho lze i tak.",
    warnBody_many:
      "{{name}}: zmeškaná kola, která nic nepřinášejí: {{count}}. Hráči, kteří se později potkají s přidaným hráčem, dostanou nižší BH1 a BH2. Přidat ho lze i tak.",
    warnBody_other:
      "{{name}}: zmeškaná kola, která nic nepřinášejí: {{count}}. Hráči, kteří se později potkají s přidaným hráčem, dostanou nižší BH1 a BH2. Přidat ho lze i tak.",
    addConfirm: "Přidat {{name}} od kola {{round}}",
    lateDone: "Přidáno, hraje od kola {{round}}: {{name}}",
    addLatePair: "Přidat pozdní dvojici",
    latePairTitle: "Přidat pozdní dvojici",
    latePairLead:
      "Vyberte dva hráče ze seznamu hráčů ligy. Dvojice začne s 0 body a hraje od kola {{round}}.",
    latePairNone:
      "Pozdní dvojice potřebuje dva hráče ligy, kteří ještě v tomto turnaji nejsou.",
    latePickPair: "Hráči pozdní dvojice",
    warnBodyPair_one:
      "{{name}}: zmeškaná kola, která nic nepřinášejí: {{count}}. Dvojice, které se později potkají s přidanou dvojicí, dostanou nižší BH1 a BH2. Přidat ji lze i tak.",
    warnBodyPair_few:
      "{{name}}: zmeškaná kola, která nic nepřinášejí: {{count}}. Dvojice, které se později potkají s přidanou dvojicí, dostanou nižší BH1 a BH2. Přidat ji lze i tak.",
    warnBodyPair_many:
      "{{name}}: zmeškaná kola, která nic nepřinášejí: {{count}}. Dvojice, které se později potkají s přidanou dvojicí, dostanou nižší BH1 a BH2. Přidat ji lze i tak.",
    warnBodyPair_other:
      "{{name}}: zmeškaná kola, která nic nepřinášejí: {{count}}. Dvojice, které se později potkají s přidanou dvojicí, dostanou nižší BH1 a BH2. Přidat ji lze i tak.",
    lateDonePair: "Přidáno, hraje od kola {{round}}: {{name}}",
    notAllowed: "Tento turnaj pozdní hráče nepřijímá.",
    noByeTitle: "Žádný volný los není k dispozici",
    noByeBody:
      "Pozdní hráč může nastoupit místo volného losu, jen dokud nemají výsledek všechny zápasy 1. kola a dokud hráč s volným losem nehrál 2. kolo.",
    noByeBodyPair:
      "Pozdní dvojice může nastoupit místo volného losu, jen dokud nemají výsledek všechny zápasy 1. kola a dokud dvojice s volným losem nehrála 2. kolo.",
    noByeLeft:
      "Pozdní hráč může nastoupit jen místo volného losu a tento pavouk žádný nemá.",
    noByeLeftPair:
      "Pozdní dvojice může nastoupit jen místo volného losu a tento pavouk žádný nemá.",
    stillIn: "Ve hře.",
    stillInPair: "Ve hře.",
    knockedOut: "Vyřazení.",
    knockedOutPair: "Vyřazení.",
    lateByeLead:
      "Ze seznamu hráčů ligy. Nastoupí místo volného losu nejníže nasazeného hráče, který ho má ({{opponent}}), a v 1. kole hraje proti němu. Pokud je jeho zápas 2. kola na hřišti, uvolní hřiště a počká.",
    latePairByeLead:
      "Vyberte dva hráče ze seznamu hráčů ligy. Dvojice nastoupí místo volného losu nejníže nasazené dvojice, která ho má ({{opponent}}), a v 1. kole hraje proti ní. Pokud je její zápas 2. kola na hřišti, uvolní hřiště a počká.",
    addConfirmBye: "Přidat {{name}} místo volného losu",
    lateByeDone: "Přidáno: {{name}} – v 1. kole hraje proti: {{opponent}}",
    lateByeDonePair: "Přidáno: {{name}} – v 1. kole hraje proti: {{opponent}}",
  },
  start: {
    title: "Začít vyřazovací část",
    qualifiersTitle: "Postupující hráči",
    qualifiersTitlePairs: "Postupující dvojice",
    qualifiersHelp: "Nejlepší z tabulky.",
    qualifiersHelpMonster: "Nejlepší z tabulky. Dvojice potřebují sudý počet.",
    decrease: "Méně hráčů",
    decreasePairs: "Méně dvojic",
    increase: "Více hráčů",
    increasePairs: "Více dvojic",
    thirdPlace: "Zápas o 3. místo",
    thirdPlaceOff: "Vypnuto: oba poražení semifinalisté sdílejí 3. místo.",
    thirdPlaceOn: "Zapnuto: poražení semifinalisté hrají o 3. místo.",
    modes: "Jak se složí týmy vyřazovací části?",
    modeSeeded:
      "Při {{count}} hráčích: {{examples}}. Dvojice se nasazují podle lepšího hráče.",
    modeSingles: "Každý hraje 1 na 1, nasazený podle svého místa.",
    modeMercy:
      "Hráči na místech 1 až {{half}} dostanou losem partnera z míst {{from}} až {{to}}.",
    modeLord: "Dvojice se losují úplně náhodně a do pavouka se zařadí losem.",
    asTheyAre:
      "Nejlepší {{count}} hrají dál tak, jak jsou, nasazení podle svého místa.",
    skippedTitle_one: "Bez postupu: {{names}}",
    skippedTitle_few: "Bez postupu: {{names}}",
    skippedTitle_many: "Bez postupu: {{names}}",
    skippedTitle_other: "Bez postupu: {{names}}",
    skippedBody:
      "Hráči mimo hru nepostupují, takže na jejich místo se posune další z tabulky. Pokud jsou zpět, nejdřív je zapněte.",
    preview: "Náhled",
    pairExample: "{{a}} + {{b}}",
    pairNames: "{{first}} + {{second}}",
    previewRow: "{{seed}}",
    previewPlaces: "{{first}} a {{second}}",
    firstRound: {
      round_of_256: "1/128 finále",
      round_of_128: "1/64 finále",
      round_of_64: "1/32 finále",
      round_of_32: "Šestnáctifinále",
      round_of_16: "Osmifinále",
      quarterfinal: "Čtvrtfinále",
      semifinal: "Semifinále",
      final: "Finále",
    },
    versus: "VS",
    versusLong: "proti",
    bye: "Volný los",
    followLead: "Místa {{from}} až {{to}} určuje tabulka kol.",
    lockTitle: "Kolo {{round}} se zamkne",
    lockTitleRoundRobin: "Výsledky skupiny se zamknou",
    lockBodyRoundRobin:
      "Po rozlosování vyřazovací části už nejde měnit žádný výsledek skupiny. Smažte vyřazovací část a výsledky se odemknou.",
    lockBody:
      "Po rozlosování vyřazovací části už nejde měnit výsledky kola {{round}}. Smažte vyřazovací část a výsledky se odemknou.",
    draw: "Rozlosovat vyřazovací část",
    previewLoading: "Načítání náhledu…",
    drawAgain: "Losovat znovu",
    tooFew: "Pro tuto vyřazovací část je málo účastníků.",
    etc: "a tak dále",
  },
};
