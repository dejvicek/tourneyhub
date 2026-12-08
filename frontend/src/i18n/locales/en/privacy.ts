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
  },
  stored: {
    heading: "What is stored",
    accounts:
      "Organizer accounts: the email address, the name, the language and a hash of the password (never the password itself).",
    leagues:
      "Leagues: their settings, seasons, tournaments and results, and the players' names as the organizers enter them.",
    security:
      "For security: recent login and sign-up attempts with their email or IP address, and the login sessions.",
    logs: "Server logs: the time, the address and the IP address of each request, to find faults and abuse. They are kept for 30 days, then deleted automatically.",
    admin:
      "Admin actions, such as a password reset by the admin: who did what to which account, and when.",
  },
  why: {
    heading: "Why",
    body: "To run the leagues and tournaments and keep their long-term statistics. The security data protects the accounts from password guessing.",
    legalBasis:
      "The legal basis is the operator's legitimate interest in running the leagues and their statistics. For an organizer's account, it is the service they signed up for.",
  },
  duration: {
    heading: "For how long",
    body: "Accounts, leagues, players and results are kept for as long as the account or league exists. Login and sign-up attempts are deleted regularly once they no longer count toward the limits, and a login session ends after 90 days without use at the latest. Deleted data stays in the backups for up to 30 days.",
  },
  shareLink: {
    heading: "The share link makes results public",
    body: "Each league has a share link. Anyone who has it sees the names of the league's players and their results, without an account. Before an organizer first shares the link, they confirm that the league's players know this.",
  },
  rights: {
    heading: "Your rights",
    body: "You can ask to see your data, to have it corrected and to have it erased, and you can object to its processing.",
    organizers:
      "Organizers: the operator deletes an account or a league on request.",
    players:
      "Players: your name was entered by your league's organizer, so ask them. They can rename you to a neutral name; the tournaments' results, places and points stay.",
    complaint:
      "You can also complain to the supervisory authority in your country; in Czechia, that is the Office for Personal Data Protection.",
  },
  cookies: {
    heading: "Cookies",
    body: "The app sets only the cookie that keeps you logged in. Your choice of language is kept in your browser's local storage. Both are needed for the app to work, so there is nothing to consent to and no cookie banner.",
  },
  hosting: {
    heading: "Where the data is",
    body: "The app, its database and its backups are hosted in the European Union. The hosting provider processes the data on the operator's behalf.",
  },
};
