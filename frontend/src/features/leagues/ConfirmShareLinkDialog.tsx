import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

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

import { leagueMutations } from "./api";

/** What a confirmation ended with, for the caller to announce. */
export type ConfirmOutcome = "confirmed" | "confirmFailed";

/**
 * FR-102: before the league's share link is first shown, the organizer
 * confirms that the players know the link makes their names and results
 * public. The link is not copied in the same tap: the league reloads with the
 * confirmation, and the next tap copies or opens it.
 */
export function ConfirmShareLinkDialog({
  leagueId,
  open,
  onOpenChange,
  onSettled,
}: {
  leagueId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSettled: (outcome: ConfirmOutcome) => void;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const confirm = useMutation(
    leagueMutations.confirmShareLink(queryClient, leagueId),
  );

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("shell.confirmShare.title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("shell.confirmShare.body")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>
            {t("shell.confirmShare.cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={confirm.isPending}
            onClick={() => {
              confirm.mutate(undefined, {
                onSuccess: () => {
                  onSettled("confirmed");
                },
                onError: () => {
                  onSettled("confirmFailed");
                },
              });
            }}
          >
            {t("shell.confirmShare.confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
