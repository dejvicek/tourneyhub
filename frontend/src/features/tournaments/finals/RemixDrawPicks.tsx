import { useId } from "react";
import { useTranslation } from "react-i18next";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { NO_REPLACEMENT } from "./remix";

interface RemixDrawPicksProps {
  /** The players who left and are in the next draw, in the API's order. */
  leavers: readonly string[];
  /** The players who can come in, in the API's order. */
  candidates: readonly string[];
  /** Who comes in for each player who left; null for no replacement. */
  picks: ReadonlyMap<string, string | null>;
  playerName: (playerId: string) => string;
  disabled: boolean;
  onPick: (leaverId: string, choice: string) => void;
}

/**
 * The organizer's picks before a Lord have mercy draw (FR-049, BR-148): for
 * each player who left, one candidate by name or no replacement. A candidate
 * another player who left already has cannot be picked again. Without a
 * replacement the player stays in the draw and their pair loses by walkover
 * (BR-149).
 */
export function RemixDrawPicks({
  leavers,
  candidates,
  picks,
  playerName,
  disabled,
  onPick,
}: RemixDrawPicksProps) {
  const { t } = useTranslation();
  const baseId = useId();

  return (
    <div className="mb-3 space-y-3">
      {candidates.length > 0 && (
        <p className="font-bold">{t("finals.remix.nextDrawLead")}</p>
      )}
      <ul className="space-y-3">
        {leavers.map((leaver, index) => {
          const name = playerName(leaver);
          const pick = picks.get(leaver) ?? null;
          if (candidates.length === 0) {
            // BR-149: nobody can come in, so the pair loses by walkover.
            return <li key={leaver}>{t("finals.remix.staysIn", { name })}</li>;
          }
          const id = `${baseId}-${String(index)}`;
          // Candidates another player who left already has.
          const taken = new Set(
            leavers
              .filter((other) => other !== leaver)
              .map((other) => picks.get(other))
              .filter((other) => typeof other === "string"),
          );
          return (
            <li key={leaver} className="space-y-1">
              <label htmlFor={id} className="block text-body-sm font-bold">
                {t("finals.remix.replacementFor", { name })}
              </label>
              <Select
                value={pick ?? NO_REPLACEMENT}
                disabled={disabled}
                onValueChange={(choice) => {
                  onPick(leaver, choice);
                }}
              >
                <SelectTrigger id={id} className="md:max-w-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_REPLACEMENT}>
                    {t("finals.remix.noReplacement")}
                  </SelectItem>
                  {candidates.map((candidate) => (
                    <SelectItem
                      key={candidate}
                      value={candidate}
                      disabled={taken.has(candidate)}
                    >
                      {playerName(candidate)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {pick === null && (
                <p className="text-body-sm">
                  {t("finals.remix.staysWithout", { name })}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
