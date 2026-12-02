import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { generatePath, useNavigate } from "react-router";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreIcon } from "@/components/ui/icons";
import { AccountMenuItems } from "@/features/auth/AccountMenu";
import { setupMutations } from "@/features/tournaments/api";
import { GoalsPerGameSheet } from "@/features/tournaments/GoalsPerGameSheet";
import { isLanguage, LANGUAGES, rememberLanguage } from "@/i18n/language";
import { paths } from "@/lib/paths";

interface TournamentMenuProps {
  /** The phone has no league header, so the menu also carries language and account. */
  shell: boolean;
  /** Goals per game of a running tournament (BR-123); null when it cannot change. */
  goals: { leagueId: string; tournamentId: string; value: number } | null;
  /** FR-036: set while no match has a result (BR-096); null otherwise. */
  backToSetup: { leagueId: string; tournamentId: string } | null;
}

/**
 * Inside a tournament the phone has no league header, which carries the
 * language switch and the account menu everywhere else. This overflow menu
 * in the tournament's header keeps both within reach. It also holds the
 * goals per game of a running tournament, which opens a sheet outside the menu,
 * and "Back to setup" (FR-036) while no match has a result, after a confirmation.
 */
export function TournamentMenu({
  shell,
  goals,
  backToSetup,
}: TournamentMenuProps) {
  const { t, i18n } = useTranslation();
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [confirmingBack, setConfirmingBack] = useState(false);
  const navigate = useNavigate();
  const back = useMutation(
    setupMutations.backToSetup(
      backToSetup?.leagueId ?? "",
      backToSetup?.tournamentId ?? "",
    ),
  );
  const current = isLanguage(i18n.resolvedLanguage)
    ? i18n.resolvedLanguage
    : undefined;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("tournaments.header.menu")}
          >
            <MoreIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-56">
          {goals !== null && (
            <DropdownMenuItem
              className="text-body-md"
              onSelect={() => {
                setGoalsOpen(true);
              }}
            >
              {t("tournaments.header.goals", { count: goals.value })}
            </DropdownMenuItem>
          )}
          {backToSetup !== null && (
            <DropdownMenuItem
              className="text-body-md"
              onSelect={() => {
                setConfirmingBack(true);
              }}
            >
              {t("tournaments.list.backToSetup")}
            </DropdownMenuItem>
          )}
          {(goals !== null || backToSetup !== null) && shell && (
            <DropdownMenuSeparator />
          )}
          {shell && (
            <>
              <DropdownMenuLabel className="text-body-sm font-normal text-muted-foreground">
                {t("language.switchLabel")}
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={current}
                onValueChange={(language) => {
                  if (isLanguage(language)) {
                    rememberLanguage(language);
                    void i18n.changeLanguage(language);
                  }
                }}
              >
                {LANGUAGES.map((language) => (
                  <DropdownMenuRadioItem
                    key={language}
                    value={language}
                    lang={language}
                    className="text-body-md"
                  >
                    {t(`language.${language}.name`)}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <AccountMenuItems />
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {backToSetup !== null && (
        <AlertDialog open={confirmingBack} onOpenChange={setConfirmingBack}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t("tournaments.header.backToSetupTitle")}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {t("tournaments.header.backToSetupBody")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>
                {t("tournaments.header.backToSetupKeep")}
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  back.mutate("in_progress", {
                    onSuccess: () => {
                      void navigate(
                        generatePath(paths.setupReview, {
                          leagueId: backToSetup.leagueId,
                          tournamentId: backToSetup.tournamentId,
                        }),
                      );
                    },
                  });
                }}
              >
                {t("tournaments.list.backToSetup")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      {goals !== null && (
        <GoalsPerGameSheet
          leagueId={goals.leagueId}
          tournamentId={goals.tournamentId}
          goals={goals.value}
          open={goalsOpen}
          onOpenChange={setGoalsOpen}
        />
      )}
    </>
  );
}
