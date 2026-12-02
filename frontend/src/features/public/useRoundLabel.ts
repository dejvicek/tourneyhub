import { useTranslation } from "react-i18next";

import type { PublicTournament } from "./api";

/**
 * A round's label. Both phases count rounds from 1, so with a knockout each
 * label names its phase (FR-070).
 */
export function useRoundLabel(
  tournament: PublicTournament,
): (round: PublicTournament["rounds"][number]) => string {
  const { t } = useTranslation();
  const hasKnockout = tournament.phases.some(
    (phase) => phase.kind === "knockout",
  );
  return (round) => {
    const kind = tournament.phases.find((p) => p.id === round.phase_id)?.kind;
    if (!hasKnockout || kind === undefined) {
      return t("publicView.tournament.round", { number: round.round_no });
    }
    return kind === "knockout"
      ? t("publicView.tournament.knockoutRound", { number: round.round_no })
      : t("publicView.tournament.groupRound", { number: round.round_no });
  };
}
