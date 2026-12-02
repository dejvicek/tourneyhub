import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

import { StickyActions } from "@/components/StickyActions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { finalsMutations } from "@/features/finals/api";

import { errorText } from "./errorText";
import { Notice } from "./Notice";

export interface LateCandidate {
  id: string;
  name: string;
  rank: number;
  points: number;
}

interface FormProps {
  leagueId: string;
  tournamentId: string;
  candidates: readonly LateCandidate[];
  /** The round the player or pair would start in. */
  fromRound: number;
  /** FR-048: the tie-breakers use BH1 or BH2, so missed rounds are unfair. */
  warn: boolean;
  /** FR-047, BR-030: a Doubles Swiss takes a pair of two players. */
  pair: boolean;
  /**
   * BR-045: in a knockout without a group phase, the entry whose bye the late
   * entry plays in place of; null for a Swiss or Monster DYP.
   */
  byeOpponent: string | null;
  onAdded: (name: string) => void;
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

function LateForm({
  leagueId,
  tournamentId,
  candidates,
  fromRound,
  warn,
  pair,
  byeOpponent,
  onAdded,
}: FormProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const add = useMutation(
    finalsMutations.addLatePlayer(queryClient, leagueId, tournamentId),
  );
  const size = pair ? 2 : 1;
  const [selected, setSelected] = useState<readonly string[]>(() => {
    const first = candidates[0];
    return pair || first === undefined ? [] : [first.id];
  });
  // In league-ranking order, whatever order they were picked in.
  const chosen = candidates.filter((c) => selected.includes(c.id));
  const [first, second] = chosen;
  let name: string | undefined;
  if (pair) {
    name =
      first !== undefined && second !== undefined
        ? t("finals.common.names.pair", {
            first: first.name,
            second: second.name,
          })
        : undefined;
  } else {
    name = first?.name;
  }
  const missed = fromRound - 1;
  const warningId = useId();
  const warns = warn && missed > 0 && name !== undefined;

  if (candidates.length < size) {
    return (
      <p className="text-body-md">
        {pair ? t("finals.players.latePairNone") : t("finals.players.lateNone")}
      </p>
    );
  }
  return (
    <>
      {pair ? (
        <div role="group" aria-label={t("finals.players.latePickPair")}>
          {candidates.map((candidate) => {
            const checked = selected.includes(candidate.id);
            return (
              <div
                key={candidate.id}
                className="flex min-h-11 items-center gap-3 border-b border-border py-1"
              >
                <Checkbox
                  id={`late-${candidate.id}`}
                  checked={checked}
                  disabled={!checked && selected.length >= size}
                  onCheckedChange={(next) => {
                    setSelected((now) =>
                      next === true
                        ? [...now, candidate.id]
                        : now.filter((id) => id !== candidate.id),
                    );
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
          })}
        </div>
      ) : (
        <RadioGroup
          aria-label={t("finals.players.latePick")}
          value={selected[0]}
          onValueChange={(value) => {
            setSelected([value]);
          }}
        >
          {candidates.map((candidate) => (
            <div
              key={candidate.id}
              className="flex min-h-11 items-center gap-3 border-b border-border py-1"
            >
              <RadioGroupItem
                value={candidate.id}
                id={`late-${candidate.id}`}
              />
              <Label
                htmlFor={`late-${candidate.id}`}
                className="flex min-h-11 flex-1 items-center gap-3 text-body-md"
              >
                <CandidateText candidate={candidate} />
              </Label>
            </div>
          ))}
        </RadioGroup>
      )}
      {add.isError && (
        <p role="alert" className="text-body-sm">
          {errorText(t, add.error)}
        </p>
      )}
      <StickyActions>
        {/* FR-048: next to the button, so a phone never confirms without it. */}
        {warns && (
          <div id={warningId}>
            <Notice tone="warning" title={t("finals.players.warnTitle")}>
              {pair
                ? t("finals.players.warnBodyPair", { name, count: missed })
                : t("finals.players.warnBody", { name, count: missed })}
            </Notice>
          </div>
        )}
        <Button
          type="button"
          size="lg"
          aria-describedby={warns ? warningId : undefined}
          disabled={name === undefined || add.isPending}
          onClick={() => {
            if (name === undefined) {
              return;
            }
            // ADR-008: carries the round the entry is expected to start in.
            add.mutate(
              {
                player_ids: chosen.map((c) => c.id),
                from_round_no: fromRound,
              },
              {
                onSuccess: () => {
                  onAdded(name);
                },
              },
            );
          }}
        >
          {name !== undefined &&
            (byeOpponent !== null
              ? t("finals.players.addConfirmBye", { name })
              : t("finals.players.addConfirm", { name, round: fromRound }))}
          {name === undefined &&
            (pair
              ? t("finals.players.addLatePair")
              : t("finals.players.addLate"))}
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

interface LatePlayerSheetProps extends Omit<FormProps, "onAdded"> {
  onAdded: (name: string) => void;
}

/**
 * FR-047, FR-048: add a late player, or in Doubles a late pair, from the
 * league's list, warning when BH makes it unfair; in a knockout without a
 * group phase the entry plays in place of a bye (BR-045).
 */
export function LatePlayerSheet(props: LatePlayerSheetProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { pair, byeOpponent } = props;
  let lead: string;
  if (byeOpponent !== null) {
    const opponent = byeOpponent;
    lead = pair
      ? t("finals.players.latePairByeLead", { opponent })
      : t("finals.players.lateByeLead", { opponent });
  } else {
    lead = pair
      ? t("finals.players.latePairLead", { round: props.fromRound })
      : t("finals.players.lateLead", { round: props.fromRound });
  }
  return (
    <Sheet open={open} onOpenChange={setOpen}>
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
        </SheetHeader>
        <LateForm
          {...props}
          onAdded={(name) => {
            setOpen(false);
            props.onAdded(name);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
