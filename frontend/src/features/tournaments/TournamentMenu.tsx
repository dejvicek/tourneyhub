import { useState } from "react";
import { useTranslation } from "react-i18next";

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
import { GoalsPerGameSheet } from "@/features/tournaments/GoalsPerGameSheet";
import { isLanguage, LANGUAGES, rememberLanguage } from "@/i18n/language";

interface TournamentMenuProps {
  /** The phone has no league header, so the menu also carries language and account. */
  shell: boolean;
  /** Goals per game of a running tournament (BR-123); null when it cannot change. */
  goals: { leagueId: string; tournamentId: string; value: number } | null;
}

/**
 * Inside a tournament the phone has no league header, which carries the
 * language switch and the account menu everywhere else. This overflow menu
 * in the tournament's header keeps both within reach. It also holds the
 * goals per game of a running tournament, which opens a sheet outside the menu.
 */
export function TournamentMenu({ shell, goals }: TournamentMenuProps) {
  const { t, i18n } = useTranslation();
  const [goalsOpen, setGoalsOpen] = useState(false);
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
          {goals !== null && shell && <DropdownMenuSeparator />}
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
