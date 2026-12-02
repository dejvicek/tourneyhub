// The league shell: navigation, league switcher, share link and user.
export const shell = {
  nav: {
    label: "Main",
    tournaments: "Tournaments",
    standings: "Standings",
    seasonStandings: "Season standings",
    players: "Players",
    league: "League",
    leagueSettings: "League settings",
  },
  seasonName: "Season {{number}}",
  leagueContext: "{{league}}, {{season}}",
  switchLeague: "Switch league",
  myLeagues: "My leagues",
  copyShareLink: "Copy share link",
  shareLinkCopied: "Share link copied",
  shareLinkFailed: "The link could not be copied",
  shareLinkConfirmed: "Confirmed. Tap again to copy the link.",
  shareLinkConfirmFailed: "The confirmation was not saved. Try again.",
  // FR-102: asked once per league, before its share link is first shown.
  confirmShare: {
    title: "Before you share the link",
    body: "The players of this league know that the share link makes their names and results public.",
    cancel: "Cancel",
    confirm: "Confirm",
  },
  signedInAs: "Signed in as {{name}}",
};
