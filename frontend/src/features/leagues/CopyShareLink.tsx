import { useTranslation } from "react-i18next";
import { generatePath } from "react-router";

import { Button } from "@/components/ui/button";
import { ConfirmShareLinkDialog } from "@/features/leagues/ConfirmShareLinkDialog";
import { useShareLinkCopy } from "@/features/leagues/useShareLinkCopy";
import { paths } from "@/lib/paths";

/**
 * Copies the league's share link (FR-070) and announces the outcome. The
 * first tap asks for the confirmation of FR-102, then copies.
 */
export function CopyShareLink({ leagueId }: { leagueId: string }) {
  const { t } = useTranslation();
  const share = useShareLinkCopy(leagueId, (shareToken) =>
    generatePath(paths.publicLeague, { shareToken }),
  );

  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={!share.ready}
        onClick={share.start}
      >
        {t("shell.copyShareLink")}
      </Button>
      <ConfirmShareLinkDialog {...share.dialog} />
      <p role="status" className="text-caption text-muted-foreground">
        {share.message}
      </p>
    </div>
  );
}
