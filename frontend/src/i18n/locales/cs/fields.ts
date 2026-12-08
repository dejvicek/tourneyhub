import type { CsMessages, Messages } from "../en";

export const fields: CsMessages<Messages["fields"]> = {
  now: {
    title: "Hřiště: hraje se a čeká",
    summary_one: "{{count}} hřiště, hraje se na {{playing}}",
    summary_other: "{{count}} hřišť, hraje se na {{playing}}",
    summary_few: "{{count}} hřiště, hraje se na {{playing}}",
    summary_many: "{{count}} hřišť, hraje se na {{playing}}",
  },
  card: {
    free: "Volné",
    freeHint: "Dostane další zápas, který jde hrát.",
    freeHintLast:
      "Poslední zápas čeká, až všechny zápasy před ním dostanou hřiště.",
    putHere: "Dát sem zápas",
    blocked: "Jeho hráči jsou na jiném hřišti.",
    putOn: "Dát na hřiště {{number}}",
    detail: "{{round}}. kolo, {{format}}",
    move: "Přesunout",
  },
  waiting: {
    title: "Čeká na hřiště",
    rule: "Nikdo nehraje na dvou hřištích najednou. Uvolněné hřiště dostane první zápas, jehož hráči jsou všichni volní, a odložené zápasy přeskočí. Ve hře každý s každým se zápas nasazených 1 a 2 hraje jako poslední: čeká, až všechny zápasy před ním dostanou hřiště.",
    none: "Žádný zápas nečeká.",
    position: "{{position}}. v pořadí: ",
    put: "Dát na hřiště",
    reasonFree:
      "{{round}}. kolo. Hráči jsou volní: dostane další volné hřiště.",
    reasonBusy_one:
      "{{round}}. kolo. Čeká: {{names}}. Hraje na hřišti {{field}}.",
    reasonBusy_other:
      "{{round}}. kolo. Čeká: {{names}}. Hrají na hřišti {{field}}.",
    reasonBusy_few:
      "{{round}}. kolo. Čeká: {{names}}. Hrají na hřišti {{field}}.",
    reasonBusy_many:
      "{{round}}. kolo. Čeká: {{names}}. Hrají na hřišti {{field}}.",
    reasonBoth: "{{round}}. kolo. Obě strany ještě hrají na hřišti.",
    reasonLast:
      "{{round}}. kolo. Hraje se jako poslední: čeká, až všechny zápasy před ním dostanou hřiště.",
    held: "Odloženo",
    reasonHeld:
      "{{round}}. kolo. Odloženo: hřiště dostane, až ho na něj dáte nebo ho vrátíte do pořadí.",
    release: "Vrátit do pořadí",
  },
  move: {
    title: "Přesunout zápas",
    putTitle: "Dát zápas na hřiště",
    nowOn: "{{match}}, teď na hřišti {{number}}.",
    nowWaiting: "{{match}}, {{position}}. v pořadí.",
    nowHeld:
      "{{match}}, odloženo: drží si místo mezi čekajícími, ale hřiště dostane, až ho na něj dáte nebo ho vrátíte do pořadí.",
    options: "Kam zápas půjde",
    here: "Tady se hraje teď.",
    busySwap: "Hraje se tu {{match}}; vyberte ho a zápasy se prohodí.",
    busy: "Hraje se tu {{match}}",
    blocked_one: "{{names}} hraje na hřišti {{field}}.",
    blocked_other: "{{names}} hrají na hřišti {{field}}.",
    blocked_few: "{{names}} hrají na hřišti {{field}}.",
    blocked_many: "{{names}} hrají na hřišti {{field}}.",
    free: "Volné.",
    waitingTitle: "Zpět mezi čekající",
    waitingText:
      "Pryč z hřiště a odloženo. Drží si místo mezi čekajícími, ale hřiště dostane, až ho na něj dáte nebo ho vrátíte do pořadí.",
    to: "Přesunout na hřiště {{number}}",
    swap: "Prohodit s hřištěm {{number}}",
    stay: "Nechat na hřišti {{number}}",
    toWaiting: "Vrátit mezi čekající",
    choose: "Vyberte hřiště",
  },
  edit: {
    title: "Hřiště: přidat nebo odebrat",
    heading: "Hřiště",
    description:
      "Zápasy začínají jen na hřišti. Přidejte ho, když se v herně uvolní další hřiště.",
    removeField: "Odebrat hřiště {{number}}",
    remove: "Odebrat",
    lastField: "Poslední hřiště nejde odebrat.",
    add: "Přidat hřiště",
    addHint: "Bude to hřiště {{number}} a dostane další zápas, který jde hrát.",
    limit: "Turnaj může mít nejvýš {{max}} hřišť.",
    noticeTitle: "Odebrání hřiště, na kterém se hraje",
    noticeBody:
      "Zápas se vrátí na začátek čekajících. Ostatní hřiště si nechají svá čísla. Poslední hřiště nejde odebrat.",
    added: "Hřiště {{number}} přidáno.",
    removed: "Hřiště {{number}} odebráno.",
    done: "Hotovo",
    confirmTitle: "Odebrat hřiště {{number}}?",
    confirmBusy:
      "{{match}} se vrátí na začátek čekajících. Ostatní hřiště si nechají svá čísla.",
    confirmFree: "Ostatní hřiště si nechají svá čísla.",
    cancel: "Zrušit",
    confirmAction: "Odebrat hřiště {{number}}",
  },
  errors: {
    changed: "Hřiště se mezitím změnila. Byla znovu načtena.",
    placementChanged: "Hřiště se mezitím změnila, obrazovka byla obnovena.",
    notInProgress: "Turnaj už neprobíhá, například proto, že byl ukončen.",
    fieldRemoved: "Toto hřiště už bylo odebráno. Hřiště byla znovu načtena.",
    twoFields: "Tím by hráč hrál na dvou hřištích najednou.",
    lastField: "Poslední hřiště nejde odebrat.",
    sidesUnknown:
      "Tenhle zápas zatím nejde hrát: jedna strana ještě není známá.",
    generic: "Hřiště se nepodařilo změnit. Zkuste to znovu.",
  },
};
