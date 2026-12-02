import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { tournamentMutations } from "@/features/tournaments/api";
import { errorText } from "@/features/tournaments/finals/errorText";
import { Stepper } from "@/features/tournaments/setup/Stepper";

interface FormProps {
  leagueId: string;
  tournamentId: string;
  goals: number;
  onSaved: () => void;
}

function GoalsForm({ leagueId, tournamentId, goals, onSaved }: FormProps) {
  const { t } = useTranslation();
  const save = useMutation(
    tournamentMutations.goalsPerGame(leagueId, tournamentId),
  );
  const [draft, setDraft] = useState(goals);

  return (
    <>
      <Stepper
        label={t("tournaments.setup.format.goals")}
        hint={t("tournaments.setup.format.goalsHint")}
        decreaseLabel={t("tournaments.setup.format.goalsLess")}
        increaseLabel={t("tournaments.setup.format.goalsMore")}
        value={draft}
        min={1}
        max={30}
        onValueChange={setDraft}
      />
      {save.isError && (
        <p role="alert" className="text-body-sm">
          {errorText(t, save.error)}
        </p>
      )}
      <SheetFooter>
        <Button
          type="button"
          disabled={save.isPending}
          onClick={() => {
            save.mutate({ goals_per_game: draft }, { onSuccess: onSaved });
          }}
        >
          {t("tournaments.header.goalsSave")}
        </Button>
      </SheetFooter>
    </>
  );
}

interface GoalsPerGameSheetProps {
  leagueId: string;
  tournamentId: string;
  goals: number;
}

/**
 * BR-123: the organizer can change goals per game while the tournament runs.
 * It is a guide for the score counter, so played games keep their scores.
 */
export function GoalsPerGameSheet({
  leagueId,
  tournamentId,
  goals,
}: GoalsPerGameSheetProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button type="button" variant="outline">
          {t("tournaments.header.goals", { count: goals })}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>{t("tournaments.header.goalsTitle")}</SheetTitle>
          <SheetDescription>
            {t("tournaments.header.goalsLead")}
          </SheetDescription>
        </SheetHeader>
        {/* The form restarts from the saved number each time the sheet opens. */}
        <GoalsForm
          leagueId={leagueId}
          tournamentId={tournamentId}
          goals={goals}
          onSaved={() => {
            setOpen(false);
          }}
        />
      </SheetContent>
    </Sheet>
  );
}
