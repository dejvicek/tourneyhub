import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { DocumentTitle } from "@/components/DocumentTitle";
import { Button } from "@/components/ui/button";
import { finalsMutations, finalsQueries } from "@/features/finals/api";
import { standingsQueries } from "@/features/standings/api";
import { tournamentQueries } from "@/features/tournaments/api";
import { useRouteParam } from "@/hooks/useRouteParam";

import { errorText } from "./finals/errorText";
import { freeByeHolders, hasBye, knockedOut } from "./finals/lateBye";
import { LatePlayerSheet } from "./finals/LatePlayerSheet";
import { localDate, shortName, useRoster } from "./finals/names";
import { Notice } from "./finals/Notice";
import { ScreenHeader } from "./finals/ScreenHeader";
import { LoadError, Loading } from "./finals/StateMessage";
import { useEntryCount } from "./play/useEntryNoun";

/**
 * Screen 12: the players of a running Swiss or Monster DYP (FR-044, FR-047,
 * FR-048, BR-064, BR-067): disable and enable, and add late players, several
 * in one step. A Singles or Doubles knockout without a group phase adds them
 * in place of byes (BR-045).
 */
export function LateAndDisabledPage() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <DocumentTitle screen={t("finals.players.title")} />
      <ScreenHeader title={t("finals.players.title")} />
      <PlayersContent />
    </div>
  );
}

function PlayersContent() {
  const { t, i18n } = useTranslation();
  const entryCount = useEntryCount();
  const queryClient = useQueryClient();
  const leagueId = useRouteParam("leagueId");
  const tournamentId = useRouteParam("tournamentId");
  const tournament = useQuery(tournamentQueries.detail(leagueId, tournamentId));
  // BR-045: a knockout without a group phase takes a late entry into a bye.
  const knockoutOnly =
    tournament.data !== undefined &&
    !tournament.data.phases.some((phase) => phase.kind === "group");
  const bracket = useQuery({
    ...finalsQueries.bracket(leagueId, tournamentId),
    enabled: knockoutOnly,
  });
  const participants = useQuery(
    finalsQueries.participants(leagueId, tournamentId),
  );
  const players = useQuery(finalsQueries.players(leagueId));
  const standings = useQuery(
    standingsQueries.season(leagueId, tournament.data?.season_id),
  );
  const roster = useRoster(leagueId, tournament.data?.entries);
  const setDisabled = useMutation(
    finalsMutations.setDisabled(queryClient, leagueId, tournamentId),
  );
  // FR-047: owned here, not by the sheet, which a batch that takes the last
  // free byes removes before the answer is handled (BR-045).
  const addLate = useMutation(
    finalsMutations.addLateEntries(queryClient, leagueId, tournamentId),
  );
  const [announcement, setAnnouncement] = useState("");

  if (tournament.isError || participants.isError || bracket.isError) {
    return (
      <LoadError
        onRetry={() => {
          void tournament.refetch();
          void participants.refetch();
          if (knockoutOnly) {
            void bracket.refetch();
          }
        }}
      />
    );
  }
  const data = tournament.data;
  const rows = participants.data;
  if (
    data === undefined ||
    rows === undefined ||
    (knockoutOnly && bracket.data === undefined)
  ) {
    return <Loading />;
  }

  const group = data.phases.find((phase) => phase.kind === "group");
  const roundsPlayed = data.rounds.filter(
    (r) => r.phase_id === group?.id,
  ).length;
  const takesRounds =
    (group?.format === "swiss" || group?.format === "monster_dyp") &&
    !data.phases.some((phase) => phase.kind === "knockout");
  // FR-047, BR-067: a Singles Swiss or a Monster DYP takes late players, a
  // Doubles Swiss late pairs; a DYP takes none, though its pairs can still be
  // disabled.
  // BR-045: whose byes late entries take, in a Singles or Doubles knockout.
  const byeHolders =
    knockoutOnly &&
    (data.type === "singles" || data.type === "doubles") &&
    bracket.data !== undefined
      ? freeByeHolders(bracket.data)
      : [];
  const takesBye = byeHolders.length > 0;
  const byeOpponents = takesBye
    ? byeHolders.map((holder) => roster.entry(holder))
    : null;
  const out =
    knockoutOnly && bracket.data !== undefined
      ? knockedOut(bracket.data)
      : new Set<string>();
  const takesLate = (takesRounds && data.type !== "dyp") || takesBye;
  // A late entry in place of a bye plays round 1 (BR-045).
  const fromRound = takesBye ? 1 : roundsPlayed + 1;
  const pair = data.type === "doubles";
  const activeCount = rows.filter((row) => row.state !== "disabled").length;
  const inTournament = new Set(data.entries.flatMap((e) => e.player_ids));
  const points = new Map(
    (standings.data ?? []).map((row) => [row.player_id, row.points]),
  );
  const collator = new Intl.Collator(i18n.resolvedLanguage);
  const ranked = [...(players.data ?? [])]
    .filter((p) => p.removed_at === null)
    .sort(
      (a, b) =>
        (points.get(b.id) ?? 0) - (points.get(a.id) ?? 0) ||
        collator.compare(a.name, b.name),
    );
  const candidates = ranked.flatMap((player, index) =>
    inTournament.has(player.id)
      ? []
      : [
          {
            id: player.id,
            name: shortName(player.name),
            rank: index + 1,
            points: points.get(player.id) ?? 0,
          },
        ],
  );
  // FR-048: only BH1 and BH2 make missed rounds unfair.
  const usesBuchholz =
    group?.tiebreakers?.some((key) => key === "bh1" || key === "bh2") ?? false;

  // Doubles and DYP rows are pairs: Czech says "they", not "he" (FR-044).
  const pairIds = new Set(
    data.entries.filter((e) => e.player_ids.length === 2).map((e) => e.id),
  );

  // BR-045: why no late entry can play in place of a bye now.
  let noByeBody: string;
  if (bracket.data !== undefined && hasBye(bracket.data)) {
    noByeBody = pair
      ? t("finals.players.noByeBodyPair")
      : t("finals.players.noByeBody");
  } else {
    noByeBody = pair
      ? t("finals.players.noByeLeftPair")
      : t("finals.players.noByeLeft");
  }

  const statusLine = (row: (typeof rows)[number], isPair: boolean): string => {
    if (row.state === "disabled") {
      return t("finals.players.disabledSince", {
        round: row.disabled_since_round ?? 0,
      });
    }
    if (row.joined_round !== null) {
      const round = row.joined_round;
      return isPair
        ? t("finals.players.joinedPair", { round })
        : t("finals.players.joined", { round });
    }
    if (row.state === "sat_out") {
      const round = row.sat_out_round ?? 0;
      return isPair
        ? t("finals.players.satOutPair", { round })
        : t("finals.players.satOut", { round });
    }
    if (knockoutOnly) {
      // BR-043: the loser is out of a knockout.
      if (out.has(row.entry_id)) {
        return isPair
          ? t("finals.players.knockedOutPair")
          : t("finals.players.knockedOut");
      }
      return isPair
        ? t("finals.players.stillInPair")
        : t("finals.players.stillIn");
    }
    return isPair
      ? t("finals.players.playingPair")
      : t("finals.players.playing");
  };

  const disableLabel = (name: string, isPair: boolean, disabled: boolean) => {
    if (disabled) {
      return isPair
        ? t("finals.players.enableForPair", { name })
        : t("finals.players.enableFor", { name });
    }
    return isPair
      ? t("finals.players.disableForPair", { name })
      : t("finals.players.disableFor", { name });
  };

  // FR-047: what one step of late entries did.
  const lateDoneText = (added: readonly string[]): string => {
    const round = fromRound;
    const [name, ...others] = added;
    const opponent = byeOpponents?.[0];
    if (name === undefined) {
      return "";
    }
    if (others.length > 0) {
      const names = new Intl.ListFormat(i18n.resolvedLanguage, {
        style: "long",
        type: "conjunction",
      }).format(added);
      return opponent === undefined
        ? t("finals.players.lateDoneMany", { names, round })
        : t("finals.players.lateByeDoneMany", { names });
    }
    if (opponent !== undefined) {
      return pair
        ? t("finals.players.lateByeDonePair", { name, opponent })
        : t("finals.players.lateByeDone", { name, opponent });
    }
    return pair
      ? t("finals.players.lateDonePair", { name, round })
      : t("finals.players.lateDone", { name, round });
  };

  const doneText = (name: string, isPair: boolean, enabled: boolean) => {
    if (enabled) {
      return isPair
        ? t("finals.players.enabledDonePair", { name })
        : t("finals.players.enabledDone", { name });
    }
    return isPair
      ? t("finals.players.disabledDonePair", { name })
      : t("finals.players.disabledDone", { name });
  };

  return (
    <div className="space-y-6">
      <p className="text-body-sm text-muted-foreground">
        {t("finals.rounds.summary", {
          date: localDate(data.date),
          entries: entryCount(data.type, rows.length),
        })}
      </p>
      {takesLate ? (
        <LatePlayerSheet
          candidates={candidates}
          fromRound={fromRound}
          warn={usesBuchholz}
          pair={pair}
          byeOpponents={byeOpponents}
          pending={addLate.isPending}
          error={addLate.error}
          onOpen={() => {
            addLate.reset();
          }}
          onAdd={(entries, names, close) => {
            const done = lateDoneText(names);
            // ADR-008: carries the round the entries are expected to start in.
            addLate.mutate(
              { entries, from_round_no: fromRound },
              {
                onSuccess: () => {
                  close();
                  setAnnouncement(done);
                },
              },
            );
          }}
        />
      ) : (
        <Notice
          tone="info"
          title={
            knockoutOnly
              ? t("finals.players.noByeTitle")
              : t("finals.players.notAllowed")
          }
        >
          {knockoutOnly ? noByeBody : undefined}
        </Notice>
      )}
      <section aria-labelledby="players-heading" className="space-y-2">
        <h2 id="players-heading" className="font-display text-display-section">
          {t("finals.players.summary", {
            count: rows.length,
            active: activeCount,
          })}
        </h2>
        {takesRounds && (
          <p className="text-body-sm text-muted-foreground">
            {t("finals.players.help")}
          </p>
        )}
        <p role="status" className="min-h-5 text-body-sm font-bold">
          {announcement}
        </p>
        {setDisabled.isError && (
          <p role="alert" className="text-body-sm">
            {errorText(t, setDisabled.error)}
          </p>
        )}
        <ul className="border-t border-border">
          {rows.map((row) => {
            const name = roster.entry(row.entry_id);
            const disabled = row.state === "disabled";
            const isPair = pairIds.has(row.entry_id);
            const pending =
              setDisabled.isPending &&
              setDisabled.variables.entryId === row.entry_id;
            return (
              <li
                key={row.entry_id}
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
                    {statusLine(row, isPair)}
                  </p>
                </div>
                {takesRounds && (
                  <Button
                    type="button"
                    variant="outline"

                    disabled={pending}
                    aria-label={disableLabel(name, isPair, disabled)}
                    onClick={() => {
                      // The target state (ADR-008): disabled or not, never a toggle.
                      setDisabled.mutate(
                        { entryId: row.entry_id, disabled: !disabled },
                        {
                          onSuccess: () => {
                            setAnnouncement(doneText(name, isPair, disabled));
                          },
                        },
                      );
                    }}
                  >
                    {disabled
                      ? t("finals.players.enable")
                      : t("finals.players.disable")}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
