import { useTranslation } from "react-i18next";
import { generatePath } from "react-router";

import { Button } from "@/components/ui/button";
import { CheckIcon, LinkIcon } from "@/components/ui/icons";
import { ConfirmShareLinkDialog } from "@/features/leagues/ConfirmShareLinkDialog";
import { useShareLinkCopy } from "@/features/leagues/useShareLinkCopy";
import { paths } from "@/lib/paths";
import { cn } from "@/lib/utils";

/**
 * The share-link icon in a tournament's header (Figma 6 and 10): copies the
 * viewer's link to this tournament (FR-070) and announces the outcome. The
 * first tap asks for the confirmation of FR-102, then copies. A copy shows
 * as the check icon; anything else needs words, so it shows below the icon.
 */
export function ShareLinkButton({
  leagueId,
  tournamentId,
}: {
  leagueId: string;
  tournamentId: string;
}) {
  const { t } = useTranslation();
  const share = useShareLinkCopy(leagueId, (shareToken) =>
    generatePath(paths.publicTournament, { shareToken, tournamentId }),
  );
  const visible = share.status !== null && share.status !== "copied";

  return (
    <div className="relative">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t("tournaments.header.shareLink")}
        disabled={!share.ready}
        onClick={share.start}
      >
        {share.status === "copied" ? <CheckIcon /> : <LinkIcon />}
      </Button>
      <ConfirmShareLinkDialog {...share.dialog} />
      <span
        aria-live="polite"
        className={cn(
          visible
            ? "absolute top-full right-0 z-20 mt-1 w-max max-w-64 rounded-md border bg-popover px-3 py-2 text-caption text-popover-foreground shadow-md"
            : "sr-only",
        )}
      >
        {share.message}
      </span>
    </div>
  );
}
