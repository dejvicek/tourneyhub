import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

import { StickyActions } from "@/components/StickyActions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

import { errorText } from "./errorText";
import { Notice } from "./Notice";

export interface LateCandidate {
  id: string;
  name: string;
  rank: number;
  points: number;
}

interface FormProps {
  candidates: readonly LateCandidate[];
  /** The round the players or pairs would start in. */
  fromRound: number;
  /** FR-048: the tie-breakers use BH1 or BH2, so missed rounds are unfair. */
  warn: boolean;
  /** FR-047, BR-030: a Doubles Swiss takes pairs of two players. */
  pair: boolean;
  /**
   * BR-045: in a knockout without a group phase, the entries whose byes late
   * entries play in place of, lowest seed first; null for a Swiss or
   * Monster DYP. As many late entries can join at once as it holds.
   */
  byeOpponents: readonly string[] | null;
  /**
   * FR-047: sends the step, all entries in one request, with their names in
   * the order they were picked.
   */
  onAdd: (entries: string[][], names: readonly string[]) => void;
  /** The request is on its way. */
  pending: boolean;
  /** The refusal or failure of the last request, or null. */
  error: Error | null;
}

interface SheetProps extends Omit<FormProps, "onAdd"> {
  /**
   * Sends the step; `close` closes the sheet once it is stored. The caller
   * owns the request and handles its success, so the success is not lost
   * when the sheet is gone by then: a batch that takes the last free byes
   * removes it (BR-045).
   */
  onAdd: (
    entries: string[][],
    names: readonly string[],
    close: () => void,
  ) => void;
  /** Clears the last refusal when the sheet opens again. */
  onOpen: () => void;
}

function CandidateText({ candidate }: { candidate: LateCandidate }) {
  const { t } = useTranslation();
  return (
    <>
      <span className="w-7 font-display text-score-s">{candidate.rank}</span>
      <span className="flex-1 font-bold">{candidate.name}</span>
      <span className="text-body-sm text-muted-foreground">
        {t("finals.players.latePoints", { count: candidate.points })}
      </span>
    </>
  );
}

function CandidateRow({
  candidate,
  checked,
  disabled,
  onChange,
}: {
  candidate: LateCandidate;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex min-h-11 items-center gap-3 border-b border-border py-1">
      <Checkbox
        id={`late-${candidate.id}`}
        checked={checked}
        disabled={disabled}
        onCheckedChange={(next) => {
          onChange(next === true);
        }}
      />
      <Label
        htmlFor={`late-${candidate.id}`}
        className="flex min-h-11 flex-1 items-center gap-3 text-body-md"
      >
        <CandidateText candidate={candidate} />
      </Label>
    </div>
  );
}

/** The labels of the step's buttons and its FR-048 warning, by what is picked. */
function useLateTexts({
  pair,
  bye,
  names,
  fromRound,
  missed,
}: {
  pair: boolean;
  bye: boolean;
  names: readonly string[];
  fromRound: number;
  missed: number;
}) {
  const { t, i18n } = useTranslation();
  const [only] = names;
  const count = names.length;
  const all = new Intl.ListFormat(i18n.resolvedLanguage, {
    style: "long",
    type: "conjunction",
  }).format(names);
  let confirm: string;
  let warning: string;
  if (only === undefined) {
    confirm = pair
      ? t("finals.players.addLatePair")
      : t("finals.players.addLate");
    warning = "";
  } else if (count === 1) {
    confirm = bye
      ? t("finals.players.addConfirmBye", { name: only })
      : t("finals.players.addConfirm", { name: only, round: fromRound });
    warning = pair
      ? t("finals.players.warnBodyPair", { name: only, count: missed })
      : t("finals.players.warnBody", { name: only, count: missed });
  } else {
    if (bye) {
      confirm = pair
        ? t("finals.players.addConfirmManyPairBye", { count })
        : t("finals.players.addConfirmManyBye", { count });
    } else {
      confirm = pair
        ? t("finals.players.addConfirmManyPair", { count, round: fromRound })
        : t("finals.players.addConfirmMany", { count, round: fromRound });
    }
    // FR-048: one warning for the whole step.
    warning = pair
      ? t("finals.players.warnBodyPair", { name: all, count: missed })
      : t("finals.players.warnBodyMany", { name: all, count: missed });
  }
  return { confirm, warning };
}

function LateForm({
  candidates,
  fromRound,
  warn,
  pair,
  byeOpponents,
  onAdd,
  pending,
  error,
}: FormProps) {
  const { t } = useTranslation();
  // BR-045: no more late entries than free byes.
  const limit = byeOpponents?.length ?? Infinity;
  // The players ticked: every late player, or in Doubles the pair being made.
  const [picked, setPicked] = useState<readonly string[]>([]);
  // Doubles: the ids of the pairs made so far.
  const [pairIds, setPairIds] = useState<readonly (readonly string[])[]>([]);
  // Each in the order it was added; a pair whose player left the list drops out.
  const pairs = pairIds
    .map((ids) => candidates.filter((c) => ids.includes(c.id)))
    .filter((members) => members.length === 2);
  // In the order they were ticked (BR-067), not the list's order.
  const ticked = picked.flatMap((id) => candidates.filter((c) => c.id === id));
  const inPairs = new Set(pairs.flat().map((c) => c.id));
  let entries: (readonly LateCandidate[])[];
  if (pair) {
    entries = ticked.length === 2 ? [...pairs, ticked] : [...pairs];
  } else {
    entries = ticked.map((c) => [c]);
  }
  const nameOf = (members: readonly LateCandidate[]) => {
    const [first, second] = members;
    return pair && first !== undefined && second !== undefined
      ? t("finals.common.names.pair", {
          first: first.name,
          second: second.name,
        })
      : (first?.name ?? "");
  };
  const names = entries.map(nameOf);
  const missed = fromRound - 1;
  const warningId = useId();
  const warns = warn && missed > 0 && names.length > 0;
  const texts = useLateTexts({
    pair,
    bye: byeOpponents !== null,
    names,
    fromRound,
    missed,
  });

  if (candidates.length < (pair ? 2 : 1)) {
    return (
      <p className="text-body-md">
        {pair ? t("finals.players.latePairNone") : t("finals.players.lateNone")}
      </p>
    );
  }
  const toggle = (id: string, checked: boolean) => {
    setPicked((now) =>
      checked ? [...now, id] : now.filter((other) => other !== id),
    );
  };
  return (
    <>
      {pair && pairs.length > 0 && (
        <section aria-labelledby="late-pairs-heading" className="space-y-1">
          <h3 id="late-pairs-heading" className="text-body-sm font-bold">
            {t("finals.players.latePairsMade", { count: pairs.length })}
          </h3>
          <ul className="border-t border-border">
            {pairs.map((members) => {
              const name = nameOf(members);
              return (
                <li
                  key={members.map((c) => c.id).join("+")}
                  className="flex min-h-11 items-center gap-3 border-b border-border py-1"
                >
                  <span className="flex-1 text-body-md font-bold break-words">
                    {name}
                  </span>
                  <Button
                    type="button"
                    variant="text"
                    aria-label={t("finals.players.removePair", { name })}
                    onClick={() => {
                      const ids = members.map((c) => c.id);
                      setPairIds((now) =>
                        now.filter((p) => !ids.every((id) => p.includes(id))),
                      );
                    }}
                  >
                    {t("finals.players.remove")}
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <div
        role="group"
        aria-label={
          pair ? t("finals.players.latePickPair") : t("finals.players.latePick")
        }
      >
        {candidates
          .filter((c) => !inPairs.has(c.id))
          .map((candidate) => {
            const checked = picked.includes(candidate.id);
            const full = pair ? picked.length >= 2 : picked.length >= limit;
            return (
              <CandidateRow
                key={candidate.id}
                candidate={candidate}
                checked={checked}
                disabled={!checked && full}
                onChange={(next) => {
                  toggle(candidate.id, next);
                }}
              />
            );
          })}
      </div>
      {pair && (
        <Button
          type="button"
          variant="outline"
          disabled={ticked.length !== 2 || pairs.length + 1 >= limit}
          onClick={() => {
            setPairIds((now) => [...now, ticked.map((c) => c.id)]);
            setPicked([]);
          }}
        >
          {t("finals.players.anotherPair")}
        </Button>
      )}
      {error !== null && (
        <p role="alert" className="text-body-sm">
          {errorText(t, error)}
        </p>
      )}
      <StickyActions>
        {/* FR-048: next to the button, so a phone never confirms without it. */}
        {warns && (
          <div id={warningId}>
            <Notice tone="warning" title={t("finals.players.warnTitle")}>
              {texts.warning}
            </Notice>
          </div>
        )}
        <Button
          type="button"
          size="lg"
          aria-describedby={warns ? warningId : undefined}
          disabled={names.length === 0 || pending}
          onClick={() => {
            // FR-047: all in one step.
            onAdd(
              entries.map((members) => members.map((c) => c.id)),
              names,
            );
          }}
        >
          {texts.confirm}
        </Button>
        <SheetClose asChild>
          <Button type="button" variant="text">
            {t("finals.common.cancel")}
          </Button>
        </SheetClose>
      </StickyActions>
    </>
  );
}

/**
 * FR-047, FR-048: add late players, or in Doubles late pairs, from the
 * league's list, several in one step, warning once when BH makes it unfair;
 * in a knockout without a group phase they play in place of byes (BR-045).
 */
export function LatePlayerSheet(props: SheetProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { pair, byeOpponents } = props;
  const [opponent] = byeOpponents ?? [];
  const free = byeOpponents?.length ?? 0;
  let lead: string;
  if (opponent !== undefined) {
    lead = pair
      ? t("finals.players.latePairByeLead", { opponent })
      : t("finals.players.lateByeLead", { opponent });
  } else {
    lead = pair
      ? t("finals.players.latePairLead", { round: props.fromRound })
      : t("finals.players.lateLead", { round: props.fromRound });
  }
  let more: string | null = null;
  if (free > 1) {
    more = pair
      ? t("finals.players.latePairByeMore", { count: free })
      : t("finals.players.lateByeMore", { count: free });
  } else if (byeOpponents === null) {
    more = pair
      ? t("finals.players.latePairMore")
      : t("finals.players.lateMore");
  }
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (next) {
          props.onOpen();
        }
        setOpen(next);
      }}
    >
      <SheetTrigger asChild>
        <Button type="button" size="lg" className="w-full">
          {pair ? t("finals.players.addLatePair") : t("finals.players.addLate")}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>
            {pair
              ? t("finals.players.latePairTitle")
              : t("finals.players.lateTitle")}
          </SheetTitle>
          <SheetDescription>{lead}</SheetDescription>
          {more !== null && (
            <p className="text-body-sm text-muted-foreground">{more}</p>
          )}
        </SheetHeader>
        <LateForm
          {...props}
          onAdd={(entries, names) => {
            props.onAdd(entries, names, () => {
              setOpen(false);
            });
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
