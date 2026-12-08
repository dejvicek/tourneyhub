// Texts of the finals screens: knockout (9), finished (10), between rounds
// (11), late and disabled players (12) and starting the knockout (13).
export const finals = {
  common: {
    loadFailed: "This could not be loaded.",
    retry: "Try again",
    stale:
      "This changed on another device, so it was reloaded. Check it and try again.",
    failed: "That did not work. Try again.",
    refused: "That is not possible right now.",
    kicker: "{{league}}, {{season}}",
    date: "{{date, datetime(day: numeric; month: long)}}",
    cancel: "Cancel",
    back: "Back",
    notReady: "This tournament is not at this step.",
    backToTournaments: "Back to tournaments",
    names: {
      pair: "{{first}} & {{second}}",
      team: "{{first}} / {{second}}",
    },
    unknown: "Unknown player",
    byLot: "By lot",
  },
  errors: {
    modeRequired: "Pick how the teams are formed.",
    qualifiersOdd: "Pairs need an even number of players.",
    groupNotDone:
      "Every group match needs a result before the knockout is drawn.",
    qualifiers:
      "Between {{minimum}} and {{maximum}} entries can go through to this knockout.",
    formatNotSupported: "This knockout is not available for this format yet.",
    modeNotApplicable:
      "Teams are formed this way only after Monster DYP rounds.",
    phaseNotDeletable: "Only a knockout after a group phase can be deleted.",
    seasonClosed:
      "The season was closed meanwhile, so nothing in it can change.",
    qualifiersChanged:
      "A group result changed who goes through, so the preview was refreshed. Check it and draw again.",
    finalHasResult:
      "The final has a result now, so its format cannot change. Clear the result first.",
    roundNumberChanged:
      "The rounds changed on another device, so they were reloaded. Check them and try again.",
    roundNotComplete:
      "Every match of this round needs a result before the next round is drawn.",
    roundNotNewest:
      "Only the newest round can be deleted. The rounds were reloaded.",
    notEnoughEntries:
      "Another round needs at least 2 players or pairs who are not disabled.",
    notEnoughPlayers:
      "Another round needs at least {{minimum}} players who are not disabled.",
    groupPhaseLocked:
      "The knockout is drawn, so the rounds and the tie-breakers are fixed. Delete the knockout first.",
    lateEntryNotAllowed: "This tournament takes no late players.",
    playerAlreadyInTournament: "This player is already in the tournament.",
    replacementGivenTwice_one:
      "{{names}} is picked or replaced more than once. Check the picks and draw again.",
    replacementGivenTwice_other:
      "{{names}} are picked or replaced more than once. Check the picks and draw again.",
    replacedPlayerNotLeft_one:
      "{{names}} can't be replaced: they are no longer disabled or don't play the next round. Check the picks and draw again.",
    replacedPlayerNotLeft_other:
      "{{names}} can't be replaced: they are no longer disabled or don't play the next round. Check the picks and draw again.",
    notAReplacementCandidate_one:
      "{{names}} can't come in: they are still in, disabled or already replaced. Check the picks and draw again.",
    notAReplacementCandidate_other:
      "{{names}} can't come in: they are still in, disabled or already replaced. Check the picks and draw again.",
    noByeFree:
      "No bye is free. A late player plays in place of a bye only until every first-round match has a result.",
    noByeFreeSome_one:
      "Only {{count}} bye is free. Add at most that many at once.",
    noByeFreeSome_other:
      "Only {{count}} byes are free. Add at most that many at once.",
  },
  place: {
    label: "{{place}}{{suffix}}",
    suffix: { one: "st", two: "nd", few: "rd", other: "th" },
    range: "{{from}} to {{to}}",
  },
  format: {
    bo1: "Single game",
    bo2: "Best of 2",
    bo3: "Best of 3",
    bo5: "Best of 5",
  },
  roundName: {
    round_of_256: "Round of 256",
    round_of_128: "Round of 128",
    round_of_64: "Round of 64",
    round_of_32: "Round of 32",
    round_of_16: "Round of 16",
    quarterfinal: "Quarterfinals",
    semifinal: "Semifinals",
    final: "Final",
  },
  matchTitle: {
    round_of_256: "Round of 256, match {{n}}",
    round_of_128: "Round of 128, match {{n}}",
    round_of_64: "Round of 64, match {{n}}",
    round_of_32: "Round of 32, match {{n}}",
    round_of_16: "Round of 16, match {{n}}",
    quarterfinal: "Quarterfinal {{n}}",
    semifinal: "Semifinal {{n}}",
    final: "Final",
    third_place: "Third place",
  },
  knockout: {
    title: "Knockout",
    phases: "Phases",
    roundRobin: "Round robin",
    knockout: "Knockout",
    rounds: "Rounds of the knockout",
    bracket: "Bracket",
    noKnockout: "This tournament has no knockout.",
    finishedTitle: "The knockout is finished",
    seePlaces: "See the final places",
    played: "Played",
    ready: "Ready to play",
    waiting: "Waiting",
    onField: "On Field {{field}}",
    bye: "Bye",
    byeFor: "{{name}}, bye",
    tbd: "To be decided",
    winner: "Winner",
    winnerPlays: "Winner plays in {{match}}",
    enterResult: "Enter result",
    enterResultFor: "Enter result, {{match}}",
    changeResult: "Change result",
    changeResultFor: "Change result, {{match}}",
    locked:
      "Locked: a later match already has a result. Clear that result first to change this one.",
    walkover: "Walkover",
    formatAndField: "{{format}}, Field {{field}}",
    placesSoFar: "Places so far",
    placesNone: "No place is decided yet.",
    placesLine: "{{place}}: {{names}}",
    placesLineShared: "{{place}}, shared: {{names}}",
    placesFinal: "1st and 2nd are decided by the final.",
    finalFormat: "Format of the final",
    finalFormatHint: "You can change it while the final has no result.",
    delete: "Delete the knockout",
    deleteTitle: "Delete the knockout?",
    deleteBody:
      "The bracket and its results are removed. The group phase is unlocked, and you choose again what comes next.",
    deleteConfirm: "Delete the knockout",
  },
  remix: {
    betweenTitle: "{{round}} complete",
    drawNext: "Draw the {{name}}",
    inProgressBody_one: "{{count}} match has no result yet.",
    inProgressBody_other: "{{count}} matches have no result yet.",
    deleteRound: "Delete the {{round}}",
    deleteTitle: "Delete the {{round}}?",
    deleteBody_one:
      "The drawn pairs and {{count}} result are removed. The winners of the round before can be changed again.",
    deleteBody_other:
      "The drawn pairs and {{count}} results are removed. The winners of the round before can be changed again.",
    deleteBodyNone:
      "The drawn pairs are removed. The winners of the round before can be changed again.",
    deleteBodyFirstNone:
      "The drawn pairs are removed. This deletes the knockout and unlocks the group phase.",
    deleteBodyFirst_one:
      "The drawn pairs and {{count}} result are removed. This deletes the knockout and unlocks the group phase.",
    deleteBodyFirst_other:
      "The drawn pairs and {{count}} results are removed. This deletes the knockout and unlocks the group phase.",
    leftNotice_one: "{{names}} no longer plays but stays in the draw",
    leftNotice_other: "{{names}} no longer play but stay in the draw",
    inProgressTitle: "In progress: the {{round}}",
    winnerFixed: "Winner fixed",
    left: "No longer playing",
    drawnAfter: "Drawn after the {{previous}}",
    drawnLater: "Drawn later",
    cameIn: "{{in}} in for {{out}}",
    nextDrawLead: "Pick who comes in for each player who left.",
    replacementFor: "Replacement for {{name}}",
    noReplacement: "No replacement",
    staysWithout:
      "{{name}} stays in the draw, and their pair loses by walkover.",
    staysIn:
      "{{name}} has left and nobody can come in, so their pair loses by walkover",
    players: {
      title: "Players",
      help: "Disable a player who has left. If they are still in, you can pick a replacement for them before the next draw. If they are out, they are skipped as a replacement.",
      points:
        "A player who leaves and is replaced earns the points of the worst place they are already sure of. Their replacement earns only what the spot gains on top.",
      helpLast:
        "Disable a player who has left. No draw follows, so nobody comes in for them.",
      stillIn: "Still in.",
      knockedOut: "Knocked out. Can come in as a replacement.",
      leftOpen: "Has left. Their pair loses this round's match by walkover.",
      leftNext: "Has left. You can pick a replacement before the next draw.",
      notHere: "Not here. Skipped as a replacement.",
      notQualified: "Did not qualify. Can come in as a replacement.",
      notQualifiedLast: "Did not qualify.",
      knockedOutLast: "Knocked out.",
      notHereLast: "Not here.",
      leftLast: "Has left.",
      replaced:
        "Replaced by {{name}} in the {{round}}. Can come back only if you delete that round.",
    },
  },
  finished: {
    title: "Finished",
    winners: "Winners",
    wonFinal: "Won the final {{score}} against {{opponent}}",
    wonFinalScore: "Won the final {{score}}",
    wonStandings: "First in the standings",
    earnsEach_one: "Both get {{count}} season point.",
    earnsEach_other: "Both get {{count}} season points.",
    earnsOwn_one: "Gets {{count}} season point.",
    earnsOwn_other: "Gets {{count}} season points.",
    places: "Final places",
    reason: {
      won_final: "Won the final {{score}}",
      won_final_noscore: "Won the final",
      lost_final: "Lost the final",
      won_third_place: "Won the third-place match",
      lost_third_place: "Lost the third-place match",
      lostIn: {
        round_of_256: "Lost in the round of 256",
        round_of_128: "Lost in the round of 128",
        round_of_64: "Lost in the round of 64",
        round_of_32: "Lost in the round of 32",
        round_of_16: "Lost in the round of 16",
        quarterfinal: "Lost in the quarterfinals",
        semifinal: "Lost in the semifinals",
        final: "Lost in the final",
      },
      group_round_robin: "{{place}} in the round robin",
      group_standings: "{{place}} in the standings",
      shared: "Shared. {{reason}}.",
      leftBefore: {
        round_of_256: "Left before the round of 256, replaced by {{name}}",
        round_of_128: "Left before the round of 128, replaced by {{name}}",
        round_of_64: "Left before the round of 64, replaced by {{name}}",
        round_of_32: "Left before the round of 32, replaced by {{name}}",
        round_of_16: "Left before the round of 16, replaced by {{name}}",
        quarterfinal: "Left before the quarterfinals, replaced by {{name}}",
        semifinal: "Left before the semifinals, replaced by {{name}}",
        final: "Left before the final, replaced by {{name}}",
      },
      leftBeforeThirdPlace:
        "Left before the third-place match, replaced by {{name}}",
      cameInLine: "{{name}}: Came in for {{other}}",
      withPoints: "{{line}} ({{points}})",
      named: "{{name}}: {{reason}}",
      leftLine: "{{name}}: {{reason}}",
    },
    pointsEach: "+{{points}} each",
    pointsOwn: "+{{points}}",
    pointsNone: "0",
    pointsNote:
      "Points come from the league table: {{points}}. Entries sharing a place split the points of the places they cover and round down. With the default table, a shared 5th place earns 1 point each.",
    pointsNoteNonQualifiers:
      "After a knockout, players who did not qualify earn 0.",
    seasonTitle: "{{season}} standings",
    seasonLead:
      "Updated with this tournament's points. Top {{shown}} of {{total}}.",
    seasonChange: "{{change}}",
    changePoints: "+{{points}}",
    changeUp: "{{points}}, up {{count}}",
    changeDown: "{{points}}, down {{count}}",
    seasonList: "Season standings after this tournament",
    seasonFull: "See the full season standings",
    reopenNote:
      "Need to fix a result? Change it in the bracket or schedule. The tournament goes back in progress and the season is recalculated.",
    shareLink: "Share link",
  },
  rounds: {
    title: "Rounds",
    summary: "{{date, datetime(day: numeric; month: long)}}, {{entries}}",
    roundChips: "Round",
    chip: "{{round}}",
    matches: "Matches of round {{round}}",
    noResult: "Enter result",
    noResultFor: "Enter result, {{match}}",
    satOut: "Sat out: {{names}}",
    disabled: "Disabled: {{names}}",
    noMatches: "This round has no matches.",
    decisionTitle: "Round {{round}} is complete",
    decisionBody_one:
      "Active: {{active}}. We recommend at least {{count}} round, and you have played {{played}}. Add another round, or move on.",
    decisionBody_other:
      "Active: {{active}}. We recommend at least {{count}} rounds, and you have played {{played}}. Add another round, or move on.",
    notRounds: "This tournament has no rounds to add.",
    inProgressTitle: "Round {{round}} is in progress",
    inProgressBody_one: "{{count}} match has no result yet.",
    inProgressBody_other: "{{count}} matches have no result yet.",
    addRound: "Add round {{round}}",
    startKnockout: "Start the knockout",
    finish: "Finish the tournament",
    deleteRound: "Delete round {{round}}",
    finishTitle: "Finish the tournament?",
    finishBody:
      "Places and season points are worked out from the standings now. You can still correct a result afterwards.",
    finishConfirm: "Finish the tournament",
    deleteTitle: "Delete round {{round}}?",
    deleteBody:
      "The round, its matches and its results are removed, and round {{previous}} can be changed again.",
    deleteBodyFirst:
      "The round, its matches and its results are removed, and the tournament goes back to setup.",
    deleteConfirm: "Delete round {{round}}",
    standings: "Standings",
    standingsQualifiers_one: "Standings, top {{count}} goes through",
    standingsQualifiers_other: "Standings, top {{count}} go through",
    knockoutDrawn:
      "The knockout is drawn. Delete it to add rounds or to change the results of round {{round}}.",
    goToKnockout: "Go to the knockout",
    columns: {
      place: "Place",
      player: "Player",
      points: "Pts",
      bh1: "BH1",
      bh2: "BH2",
      score_difference: "Diff",
      satOut: "Out",
      satOutFull: "Rounds sat out",
    },
    disabledLabel: "Disabled",
    joinedLabel: "Joined round {{round}}",
    cutLine: "Qualification line",
  },
  tiebreakers: {
    footnote:
      "Level on points? These decide, in this order: {{order}}. BH1 adds up the points of everyone you played against.",
    footnoteNone: "Level on points? Entries share the place.",
    names: { bh1: "BH1", bh2: "BH2", score_difference: "Score difference" },
    change: "Change the tie-breakers",
    locked:
      "The order is fixed while the knockout is drawn. To change the order, delete the knockout.",
    title: "Tie-breakers",
    lead: "Switch each one on or off and put them in order. The standings change at once.",
    on: "{{name}} on",
    moveUp: "Move {{name}} up",
    moveDown: "Move {{name}} down",
    save: "Save",
    position: "{{position}}",
  },
  players: {
    title: "Players",
    addLate: "Add a late player",
    summary_one: "{{count}} player, {{active}} active",
    summary_other: "{{count}} players, {{active}} active",
    help: "Disable someone who has to leave for a while. Their points stay, and they play again from the next round once enabled.",
    playing: "Playing.",
    playingPair: "Playing.",
    satOut: "Sat out round {{round}}.",
    satOutPair: "Sat out round {{round}}.",
    disabledSince: "Disabled since round {{round}}. Not drawn into new rounds.",
    joined: "Joined late, in round {{round}}.",
    joinedPair: "Joined late, in round {{round}}.",
    disable: "Disable",
    enable: "Enable",
    disableFor: "Disable {{name}}",
    disableForPair: "Disable {{name}}",
    enableFor: "Enable {{name}}",
    enableForPair: "Enable {{name}}",
    disabledDone: "{{name}} is disabled.",
    disabledDonePair: "{{name}} are disabled.",
    enabledDone: "{{name}} is enabled.",
    enabledDonePair: "{{name}} are enabled.",
    lateTitle: "Add a late player",
    lateLead:
      "From the league's player list. They start on 0 points and play from round {{round}}.",
    lateNone: "Every player of the league is already in this tournament.",
    lateRank: "{{rank}}",
    latePoints_one: "{{count}} pt",
    latePoints_other: "{{count}} pts",
    latePick: "Late players",
    lateMore: "Pick one or more: they all join in one step.",
    latePairMore:
      "To add several pairs, pick two players, tap “Add another pair” and pick the next two. They all join in one step.",
    lateByeMore_one:
      "Up to {{count}} late player can join at once. They get the next seeds by league ranking and take the byes of the lowest seeds; the bracket then shows who takes which bye.",
    lateByeMore_other:
      "Up to {{count}} late players can join at once. They get the next seeds by league ranking and take the byes of the lowest seeds; the bracket then shows who takes which bye.",
    latePairByeMore_one:
      "Up to {{count}} late pair can join at once. They get the next seeds by league ranking and take the byes of the lowest seeds; the bracket then shows who takes which bye.",
    latePairByeMore_other:
      "Up to {{count}} late pairs can join at once. They get the next seeds by league ranking and take the byes of the lowest seeds; the bracket then shows who takes which bye.",
    latePairsMade_one: "{{count}} pair ready",
    latePairsMade_other: "{{count}} pairs ready",
    anotherPair: "Add another pair",
    remove: "Remove",
    removePair: "Remove the pair {{name}}",
    warnBodyMany_one:
      "{{name}} missed {{count}} round, which earns nothing. Players who meet them later get a lower BH1 and BH2. You can add them anyway.",
    warnBodyMany_other:
      "{{name}} missed {{count}} rounds, which earn nothing. Players who meet them later get a lower BH1 and BH2. You can add them anyway.",
    addConfirmMany_one: "Add {{count}} player from round {{round}}",
    addConfirmMany_other: "Add {{count}} players from round {{round}}",
    addConfirmManyPair_one: "Add {{count}} pair from round {{round}}",
    addConfirmManyPair_other: "Add {{count}} pairs from round {{round}}",
    addConfirmManyBye_one: "Add {{count}} player in place of a bye",
    addConfirmManyBye_other: "Add {{count}} players in place of byes",
    addConfirmManyPairBye_one: "Add {{count}} pair in place of a bye",
    addConfirmManyPairBye_other: "Add {{count}} pairs in place of byes",
    lateDoneMany: "{{names}} were added and play from round {{round}}.",
    lateByeDoneMany:
      "{{names}} were added and play in place of byes in round 1.",
    warnTitle: "This may be unfair to others",
    warnBody_one:
      "{{name}} missed {{count}} round, which earns nothing. Players who meet them later get a lower BH1 and BH2. You can add them anyway.",
    warnBody_other:
      "{{name}} missed {{count}} rounds, which earn nothing. Players who meet them later get a lower BH1 and BH2. You can add them anyway.",
    addConfirm: "Add {{name}} from round {{round}}",
    lateDone: "{{name}} was added and plays from round {{round}}.",
    addLatePair: "Add a late pair",
    latePairTitle: "Add a late pair",
    latePairLead:
      "Pick two players from the league's player list. The pair starts on 0 points and plays from round {{round}}.",
    latePairNone:
      "A late pair needs two players of the league who are not in this tournament yet.",
    latePickPair: "Players of the late pair",
    warnBodyPair_one:
      "{{name}} missed {{count}} round, which earns nothing. Pairs who meet them later get a lower BH1 and BH2. You can add them anyway.",
    warnBodyPair_other:
      "{{name}} missed {{count}} rounds, which earn nothing. Pairs who meet them later get a lower BH1 and BH2. You can add them anyway.",
    lateDonePair: "{{name}} were added and play from round {{round}}.",
    notAllowed: "This tournament takes no late players.",
    noByeTitle: "No bye is free",
    noByeBody:
      "A late player plays in place of a bye only until every first-round match has a result, and only while the player with the bye has not played round 2.",
    noByeBodyPair:
      "A late pair plays in place of a bye only until every first-round match has a result, and only while the pair with the bye has not played round 2.",
    noByeLeft:
      "A late player can only play in place of a bye, and this bracket has none.",
    noByeLeftPair:
      "A late pair can only play in place of a bye, and this bracket has none.",
    stillIn: "Still in.",
    stillInPair: "Still in.",
    knockedOut: "Knocked out.",
    knockedOutPair: "Knocked out.",
    lateByeLead:
      "From the league's player list. They play in place of the bye of {{opponent}}, the lowest seed with one, and meet {{opponent}} in round 1. If the round 2 match of {{opponent}} is on a field, it leaves the field and waits.",
    latePairByeLead:
      "Pick two players from the league's player list. The pair plays in place of the bye of {{opponent}}, the lowest seed with one, and meets {{opponent}} in round 1. If the round 2 match of {{opponent}} is on a field, it leaves the field and waits.",
    addConfirmBye: "Add {{name}} in place of a bye",
    lateByeDone: "{{name}} was added and plays {{opponent}} in round 1.",
    lateByeDonePair: "{{name}} were added and play {{opponent}} in round 1.",
  },
  start: {
    title: "Start the knockout",
    qualifiersTitle: "Players who go through",
    qualifiersTitlePairs: "Pairs who go through",
    qualifiersHelp: "The best in the standings.",
    qualifiersHelpMonster:
      "The best in the standings. Paired options need an even number.",
    decrease: "Fewer players",
    decreasePairs: "Fewer pairs",
    increase: "More players",
    increasePairs: "More pairs",
    thirdPlace: "Third-place match",
    thirdPlaceOff: "Off: both semifinal losers share 3rd place.",
    thirdPlaceOn: "On: the semifinal losers play for 3rd place.",
    modes: "How are the knockout teams formed?",
    modeSeeded:
      "With {{count}} players: {{examples}}. Pairs are seeded by their better player.",
    modeSingles: "Everyone plays 1 vs 1, seeded by their place.",
    modeMercy:
      "Places 1 to {{half}} are each drawn a partner from places {{from}} to {{to}} by lot.",
    modeLord:
      "Pairs are drawn completely at random and placed in the bracket by lot.",
    asTheyAre: "The best {{count}} play on as they are, seeded by their place.",
    skippedTitle_one: "{{names}} can't go through",
    skippedTitle_other: "{{names}} can't go through",
    skippedBody:
      "Disabled players don't go through, so the next player in the standings moves up. Enable them first if they are back.",
    preview: "Preview",
    pairExample: "{{a}} + {{b}}",
    pairNames: "{{first}} + {{second}}",
    previewRow: "{{seed}}",
    previewPlaces: "{{first}} and {{second}}",
    firstRound: {
      round_of_256: "Round of 256",
      round_of_128: "Round of 128",
      round_of_64: "Round of 64",
      round_of_32: "Round of 32",
      round_of_16: "Round of 16",
      quarterfinal: "Quarterfinals",
      semifinal: "Semifinals",
      final: "Final",
    },
    versus: "VS",
    versusLong: "versus",
    bye: "Bye",
    followLead: "Places {{from}} to {{to}} follow the standings.",
    lockTitle: "Round {{round}} locks",
    lockTitleRoundRobin: "Round robin results lock",
    lockBodyRoundRobin:
      "Once the knockout is drawn, no round robin result can be changed. Delete the knockout to unlock them.",
    lockBody:
      "Once the knockout is drawn, round {{round}} results can't be changed. Delete the knockout to unlock them.",
    draw: "Draw the knockout",
    previewLoading: "Loading the preview…",
    drawAgain: "Draw again",
    tooFew: "There are too few entries for this knockout.",
    etc: "and so on",
  },
};
