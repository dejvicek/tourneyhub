// The "Privacy" page and its links (FR-100 to FR-104).
export const privacy = {
  link: "Privacy",
  title: "Privacy",
  lead: "What this TourneyHub stores, why, for how long, and what you can ask for.",
  controller: {
    heading: "Who is responsible",
    named: "The data controller is {{controller}}.",
    unnamed: "The data controller is the operator of this instance.",
    contact: "Contact: {{contact}}",
    noContact: "Your league's organizer knows how to reach the operator.",
  },
  stored: {
    heading: "What is stored",
    accounts:
      "Organizer accounts: the email address, the name, the language and a hash of the password (never the password itself).",
    leagues:
      "Leagues: their settings, seasons, tournaments and results, and the players' names as the organizers enter them.",
    security:
      "For security: recent login and sign-up attempts with their email or IP address, and the login sessions.",
  },
  why: {
    heading: "Why",
    body: "To run the leagues and tournaments and keep their long-term statistics. The security data protects the accounts from password guessing.",
  },
  duration: {
    heading: "For how long",
    body: "Accounts, leagues, players and results are kept for as long as the account or league exists. Login attempts are deleted once they no longer count toward the limits, and a login session ends after 90 days without use at the latest.",
  },
  shareLink: {
    heading: "The share link makes results public",
    body: "Each league has a share link. Anyone who has it sees the names of the league's players and their results, without an account. Before an organizer first shares the link, they confirm that the league's players know this.",
  },
  rights: {
    heading: "Your rights",
    body: "You can ask to see your data, to have it corrected and to have it erased.",
    organizers:
      "Organizers: the operator deletes an account or a league on request.",
    players:
      "Players: your name was entered by your league's organizer, so ask them. They can rename you to a neutral name; the tournaments' results, places and points stay.",
    complaint:
      "You can also complain to the data protection authority of your country.",
  },
  cookies: {
    heading: "Cookies",
    body: "The app sets only the cookie that keeps you logged in. Your choice of language is kept in your browser's local storage. Both are needed for the app to work, so there is nothing to consent to and no cookie banner.",
  },
  hosting: {
    heading: "Where the data is",
    body: "The app, its database and its backups are hosted in the European Union.",
  },
};
