import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { leagueQueries } from "./api";
import type { ConfirmOutcome } from "./ConfirmShareLinkDialog";

type CopyStatus = "copied" | "failed" | "confirmedTapAgain" | "confirmFailed";

/**
 * Copies a share link of the league (FR-070) and says how it went. Until the
 * organizer has confirmed FR-102, a tap opens the confirmation instead, and a
 * successful confirmation copies at once. A browser that refuses the copy
 * after the request (it no longer counts as the tap) gets "tap again".
 */
export function useShareLinkCopy(
  leagueId: string,
  pathOf: (shareToken: string) => string,
) {
  const { t } = useTranslation();
  const league = useQuery(leagueQueries.detail(leagueId));
  const [status, setStatus] = useState<CopyStatus | null>(null);
  const [asking, setAsking] = useState(false);
  const shareToken = league.data?.share_token;
  const confirmed = Boolean(league.data?.share_link_confirmed_at);

  function copy(token: string, refused: CopyStatus) {
    const url = new URL(pathOf(token), window.location.origin);
    navigator.clipboard.writeText(url.href).then(
      () => {
        setStatus("copied");
      },
      () => {
        setStatus(refused);
      },
    );
  }

  const messages: Record<CopyStatus, string> = {
    copied: t("shell.shareLinkCopied"),
    failed: t("shell.shareLinkFailed"),
    confirmedTapAgain: t("shell.shareLinkConfirmed"),
    confirmFailed: t("shell.shareLinkConfirmFailed"),
  };

  return {
    ready: shareToken !== undefined,
    status,
    message: status === null ? null : messages[status],
    start: () => {
      if (shareToken === undefined) {
        return;
      }
      setStatus(null);
      if (confirmed) {
        copy(shareToken, "failed");
      } else {
        setAsking(true);
      }
    },
    dialog: {
      leagueId,
      open: asking,
      onOpenChange: setAsking,
      onSettled: (outcome: ConfirmOutcome) => {
        if (outcome === "confirmed" && shareToken !== undefined) {
          copy(shareToken, "confirmedTapAgain");
        } else {
          setStatus("confirmFailed");
        }
      },
    },
  };
}
