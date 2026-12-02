import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { generatePath } from "react-router";

import { Button } from "@/components/ui/button";
import { leagueQueries } from "@/features/leagues/api";
import {
  type ConfirmOutcome,
  ConfirmShareLinkDialog,
} from "@/features/leagues/ConfirmShareLinkDialog";
import { paths } from "@/lib/paths";

/**
 * Copies the league's share link (FR-070) and announces the outcome. The
 * first tap asks for the confirmation of FR-102 instead.
 */
export function CopyShareLink({ leagueId }: { leagueId: string }) {
  const { t } = useTranslation();
  const league = useQuery(leagueQueries.detail(leagueId));
  const [status, setStatus] = useState<
    "copied" | "failed" | ConfirmOutcome | null
  >(null);
  const [asking, setAsking] = useState(false);
  const shareToken = league.data?.share_token;
  const confirmed = Boolean(league.data?.share_link_confirmed_at);

  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={shareToken === undefined}
        onClick={() => {
          if (shareToken === undefined) {
            return;
          }
          setStatus(null);
          if (!confirmed) {
            setAsking(true);
            return;
          }
          const url = new URL(
            generatePath(paths.publicLeague, { shareToken }),
            window.location.origin,
          );
          navigator.clipboard.writeText(url.href).then(
            () => {
              setStatus("copied");
            },
            () => {
              setStatus("failed");
            },
          );
        }}
      >
        {t("shell.copyShareLink")}
      </Button>
      <ConfirmShareLinkDialog
        leagueId={leagueId}
        open={asking}
        onOpenChange={setAsking}
        onSettled={setStatus}
      />
      <p role="status" className="text-caption text-muted-foreground">
        {status === "copied" && t("shell.shareLinkCopied")}
        {status === "failed" && t("shell.shareLinkFailed")}
        {status === "confirmed" && t("shell.shareLinkConfirmed")}
        {status === "confirmFailed" && t("shell.shareLinkConfirmFailed")}
      </p>
    </div>
  );
}
