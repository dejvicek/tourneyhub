import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigate } from "react-router";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDownIcon } from "@/components/ui/icons";
import { leagueQueries } from "@/features/leagues/api";
import { switchTarget } from "@/features/leagues/switchTarget";
import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";

interface LeagueSwitcherProps {
  leagueId: string;
  /** The league and season as the trigger shows them. */
  children: React.ReactNode;
  /** Classes of the trigger: the header's and the sidebar's differ. */
  className?: string;
}

/**
 * FR-007: the dropdown of the organizer's leagues in the header. Choosing one
 * opens the same kind of page in it.
 */
export function LeagueSwitcher({
  leagueId,
  children,
  className,
}: LeagueSwitcherProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const leagues = useQuery(leagueQueries.list());

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "flex min-h-11 min-w-0 items-center gap-2 text-left outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          className,
        )}
      >
        <span className="min-w-0 flex-1">{children}</span>
        <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-56">
        <DropdownMenuRadioGroup
          aria-label={t("shell.switchLeague")}
          value={leagueId}
          onValueChange={(next) => {
            if (next !== leagueId) {
              void navigate(switchTarget(pathname, leagueId, next));
            }
          }}
        >
          {(leagues.data ?? []).map((league) => (
            <DropdownMenuRadioItem
              key={league.id}
              value={league.id}
              className="min-h-11 text-body-md"
            >
              {league.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="min-h-11 text-body-md">
          <Link to={paths.myLeagues}>{t("shell.myLeagues")}</Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
