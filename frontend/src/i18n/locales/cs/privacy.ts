import type { CsMessages, Messages } from "../en";

export const privacy: CsMessages<Messages["privacy"]> = {
  link: "Ochrana osobních údajů",
  title: "Ochrana osobních údajů",
  lead: "Co tento TourneyHub ukládá, proč, jak dlouho a o co můžete požádat.",
  controller: {
    heading: "Kdo za údaje odpovídá",
    named: "Správcem osobních údajů je {{controller}}.",
    unnamed: "Správcem osobních údajů je provozovatel této instance.",
    contact: "Kontakt: {{contact}}",
    noContact: "Organizátor vaší ligy ví, jak provozovatele kontaktovat.",
  },
  stored: {
    heading: "Co se ukládá",
    accounts:
      "Účty organizátorů: e-mail, jméno, jazyk a otisk (hash) hesla, nikdy heslo samotné.",
    leagues:
      "Ligy: jejich nastavení, sezóny, turnaje a výsledky a jména hráčů tak, jak je zadali organizátoři.",
    security:
      "Kvůli bezpečnosti: nedávné pokusy o přihlášení a registraci s e-mailem nebo IP adresou a přihlášení na zařízeních.",
  },
  why: {
    heading: "Proč",
    body: "Aby šly vést ligy a turnaje a jejich dlouhodobé statistiky. Bezpečnostní údaje chrání účty před hádáním hesel.",
  },
  duration: {
    heading: "Jak dlouho",
    body: "Účty, ligy, hráči a výsledky zůstávají, dokud účet nebo liga existuje. Pokusy o přihlášení se mažou, jakmile už se nepočítají do limitů, a přihlášení na zařízení skončí nejpozději po 90 dnech bez použití.",
  },
  shareLink: {
    heading: "Odkaz ke sdílení zveřejňuje výsledky",
    body: "Každá liga má odkaz ke sdílení. Kdo ho má, uvidí jména hráčů ligy a jejich výsledky, a to bez účtu. Než organizátor odkaz poprvé nasdílí, potvrdí, že to hráči ligy vědí.",
  },
  rights: {
    heading: "Vaše práva",
    body: "Můžete požádat o přístup ke svým údajům, o jejich opravu i o jejich výmaz.",
    organizers: "Organizátoři: účet nebo ligu na žádost smaže provozovatel.",
    players:
      "Hráči: vaše jméno zadal organizátor vaší ligy, obraťte se proto na něj. Může vás přejmenovat na neutrální jméno; výsledky, umístění a body z turnajů zůstanou.",
    complaint:
      "Můžete si také stěžovat u úřadu pro ochranu osobních údajů ve své zemi.",
  },
  cookies: {
    heading: "Cookies",
    body: "Aplikace nastavuje jen cookie, která vás drží přihlášené. Zvolený jazyk si pamatuje místní úložiště vašeho prohlížeče. Obojí je pro fungování aplikace nutné, proto není k čemu dávat souhlas a není tu žádná cookie lišta.",
  },
  hosting: {
    heading: "Kde údaje jsou",
    body: "Aplikace, její databáze i zálohy běží v Evropské unii.",
  },
};
