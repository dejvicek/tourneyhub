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
  },
  stored: {
    heading: "Co se ukládá",
    accounts:
      "Účty organizátorů: e-mail, jméno, jazyk a otisk (hash) hesla, nikdy heslo samotné.",
    leagues:
      "Ligy: jejich nastavení, sezóny, turnaje a výsledky a jména hráčů tak, jak je zadali organizátoři.",
    security:
      "Kvůli bezpečnosti: nedávné pokusy o přihlášení a registraci s e-mailem nebo IP adresou a aktivní přihlášení na vašich zařízeních.",
    logs: "Záznamy serveru: čas, adresa a IP adresa každého požadavku, kvůli hledání chyb a zneužití. Uchovávají se 30 dní, potom se automaticky smažou.",
    admin:
      "Úkony správce, například obnovení hesla správcem: kdo co udělal s kterým účtem a kdy.",
  },
  why: {
    heading: "Proč",
    body: "Aby šly vést ligy a turnaje a jejich dlouhodobé statistiky. Bezpečnostní údaje chrání účty před hádáním hesel.",
    legalBasis:
      "Právním základem je oprávněný zájem provozovatele na vedení lig a jejich statistik. U účtu organizátora je to služba, ke které se zaregistroval.",
  },
  duration: {
    heading: "Jak dlouho",
    body: "Účty, ligy, hráči a výsledky zůstávají, dokud účet nebo liga existuje. Pokusy o přihlášení a registraci se pravidelně mažou, když se už nepočítají do limitů, a přihlášení na zařízení skončí nejpozději po 90 dnech bez použití. Smazaná data zůstávají v zálohách nejvýš 30 dní.",
  },
  shareLink: {
    heading: "Odkaz ke sdílení zveřejňuje výsledky",
    body: "Každá liga má odkaz ke sdílení. Kdo ho má, uvidí jména hráčů ligy a jejich výsledky, a to bez účtu. Než organizátor odkaz poprvé nasdílí, potvrdí, že to hráči ligy vědí.",
  },
  rights: {
    heading: "Vaše práva",
    body: "Můžete požádat o přístup ke svým údajům, o jejich opravu i o jejich výmaz a můžete vznést námitku proti jejich zpracování.",
    organizers: "Organizátoři: účet nebo ligu na žádost smaže provozovatel.",
    players:
      "Hráči: vaše jméno zadal organizátor vaší ligy, obraťte se proto na něj. Může vás přejmenovat na neutrální jméno; výsledky, umístění a body z turnajů zůstanou.",
    complaint:
      "Můžete také podat stížnost u dozorového úřadu ve své zemi, v Česku u Úřadu pro ochranu osobních údajů.",
  },
  cookies: {
    heading: "Cookies",
    body: "Aplikace nastavuje jen cookie, která vás drží přihlášené. Zvolený jazyk si pamatuje místní úložiště vašeho prohlížeče. Obojí je pro fungování aplikace nutné, proto není k čemu dávat souhlas a není tu žádná cookie lišta.",
  },
  hosting: {
    heading: "Kde údaje jsou",
    body: "Aplikace, její databáze i zálohy běží v Evropské unii. Poskytovatel hostingu zpracovává údaje jménem provozovatele.",
  },
};
