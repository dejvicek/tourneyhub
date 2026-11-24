import { useId, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { ChevronDownIcon } from "@/components/ui/icons";
import type { RemixKnockoutData, RemixPlayerData } from "@/features/finals/api";
import { cn } from "@/lib/utils";

interface RemixPlayersProps {
  knockout: RemixKnockoutData;
  playerName: (playerId: string) => string;
  /** A change is being saved: one request at a time, so every button waits. */
  busy: boolean;
  onChange: (player: RemixPlayerData, disabled: boolean) => void;
}

/**
 * The tournament's players with a disable button each (FR-044, BR-147): a
 * player still in who is disabled has left, and the organizer can pick a
 * replacement for them before the next draw (BR-148) or leave them in it
 * (BR-149); a knocked-out player or one who did not qualify is skipped as a
 * replacement while disabled; a replaced player cannot come back unless the
 * round is deleted (BR-153, BR-154). Next to the buttons, what a player who
 * leaves and their replacement earn (FR-049, BR-151). Collapsed by default:
 * the list holds every player of the tournament, 32 or more on a phone.
 */
export function RemixPlayers({
  knockout,
  playerName,
  busy,
  onChange,
}: RemixPlayersProps) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const listId = useId();

  // BR-155: who replaced whom, and in which round.
  const replacedBy = new Map(
    knockout.rounds.flatMap((round) =>
      round.matches.flatMap((match) =>
        match.sides.flatMap((side) =>
          side.replacements.map(
            (r) =>
              [
                r.replaced_player_id,
                { playerId: r.player_id, round: round.name },
              ] as const,
          ),
        ),
      ),
    ),
  );
  // No draw follows the final's round, so nobody comes in any more.
  const lastDrawn = knockout.rounds.length === knockout.round_count;
  // The players of the newest round's matches still to be played.
  const playing = new Set(
    (knockout.rounds.at(-1)?.matches ?? [])
      .filter((match) => match.state === "ready" || match.state === "on_field")
      .flatMap((match) => match.sides.flatMap((side) => side.player_ids)),
  );

  const statusLine = (player: RemixPlayerData): string => {
    if (player.status === "replaced") {
      const by = replacedBy.get(player.player_id);
      return t("finals.remix.players.replaced", {
        name: by === undefined ? "" : playerName(by.playerId),
        round:
          by === undefined
            ? ""
            : t(`finals.roundName.${by.round}`).toLocaleLowerCase(
                i18n.resolvedLanguage,
              ),
      });
    }
    if (player.status === "still_in") {
      if (!player.is_disabled) {
        return t("finals.remix.players.stillIn");
      }
      if (playing.has(player.player_id)) {
        return t("finals.remix.players.leftOpen");
      }
      return lastDrawn
        ? t("finals.remix.players.leftLast")
        : t("finals.remix.players.leftNext");
    }
    const notQualified = player.status === "not_qualified";
    if (lastDrawn) {
      return player.is_disabled
        ? t("finals.remix.players.notHereLast")
        : notQualified
          ? t("finals.remix.players.notQualifiedLast")
          : t("finals.remix.players.knockedOutLast");
    }
    return player.is_disabled
      ? t("finals.remix.players.notHere")
      : notQualified
        ? t("finals.remix.players.notQualified")
        : t("finals.remix.players.knockedOut");
  };

  return (
    <section aria-labelledby={`${listId}-heading`} className="space-y-2">
      <h2 id={`${listId}-heading`}>
        <Button
          type="button"
          variant="ghost"
          aria-expanded={open}
          aria-controls={listId}
          className="h-auto min-h-11 w-full justify-between px-0 font-display text-display-section whitespace-normal hover:bg-transparent has-[>svg]:px-0"
          onClick={() => {
            setOpen(!open);
          }}
        >
          <span className="text-left">{t("finals.remix.players.title")}</span>
          <ChevronDownIcon
            className={cn("transition-transform", open && "rotate-180")}
          />
        </Button>
      </h2>
      <div id={listId} hidden={!open} className="space-y-2">
        <p className="text-body-sm text-muted-foreground">
          {lastDrawn
            ? t("finals.remix.players.helpLast")
            : t("finals.remix.players.help")}
        </p>
        {!lastDrawn && (
          // FR-049, BR-151: no draw follows the final's round, so nobody
          // comes in and the line would not apply.
          <p className="text-body-sm text-muted-foreground">
            {t("finals.remix.players.points")}
          </p>
        )}
        <ul className="border-t border-border">
          {knockout.players.map((player) => {
            const name = playerName(player.player_id);
            const disabled = player.is_disabled;
            return (
              <li
                key={player.player_id}
                className="flex items-center gap-3 border-b border-border py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-body-md font-bold break-words">{name}</p>
                  <p
                    className={
                      disabled
                        ? "text-body-sm text-notice-warning-foreground"
                        : "text-body-sm text-muted-foreground"
                    }
                  >
                    {statusLine(player)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  aria-label={
                    disabled
                      ? t("finals.players.enableFor", { name })
                      : t("finals.players.disableFor", { name })
                  }
                  onClick={() => {
                    // The target state (ADR-008): disabled or not, never a toggle.
                    onChange(player, !disabled);
                  }}
                >
                  {disabled
                    ? t("finals.players.enable")
                    : t("finals.players.disable")}
                </Button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
