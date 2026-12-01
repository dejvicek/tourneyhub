import { useTranslation } from "react-i18next";

import type { components } from "@/api/schema";

type RoundName = components["schemas"]["RoundName"];

/** A place row as far as the pairing needs it. */
interface PairableRow {
  entry_id: string;
  place: number;
  reason: { partner_entry_id: string | null };
}

/** A place row as far as its Lord have mercy lines need it (BR-151). */
interface StintRow {
  entry_id: string;
  place: number;
  points_per_player: number;
  reason: {
    kind: string;
    round: RoundName | null;
    replaced_by_entry_id: string | null;
    came_in_for_entry_id: string | null;
  };
}

/**
 * BR-151: a row whose player left and was replaced keeps a place of its own,
 * outside the numbering and the sharing.
 */
export function isKeptPlace(row: StintRow): boolean {
  return row.reason.kind === "replaced";
}

/** One line of a places list: a player, or two partners who share a place. */
export interface PlaceGroup<R extends PairableRow> {
  place: number;
  entryIds: string[];
  /** The first row of the group; its reason and points stand for all of it. */
  first: R;
  /** Every row of the group: the first, then the partner's if any. */
  rows: R[];
}

/**
 * Joins each row with its partner's row of the same place (BR-145), keeping
 * the order. Partners name each other; a row whose partner went on with
 * someone else, as after a player left (BR-151), passes through on its own,
 * as does a row without a partner row.
 */
export function pairPlaces<R extends PairableRow>(
  rows: readonly R[],
): PlaceGroup<R>[] {
  const taken = new Set<string>();
  const groups: PlaceGroup<R>[] = [];
  for (const row of rows) {
    if (taken.has(row.entry_id)) {
      continue;
    }
    taken.add(row.entry_id);
    const partner = rows.find(
      (other) =>
        other.place === row.place &&
        other.entry_id === row.reason.partner_entry_id &&
        other.reason.partner_entry_id === row.entry_id &&
        !taken.has(other.entry_id),
    );
    if (partner !== undefined) {
      taken.add(partner.entry_id);
    }
    groups.push({
      place: row.place,
      entryIds:
        partner === undefined
          ? [row.entry_id]
          : [row.entry_id, partner.entry_id],
      first: row,
      rows: partner === undefined ? [row] : [row, partner],
    });
  }
  return groups;
}

/** The name of a group: one entry's name, or the two partners as a team. */
export function useGroupName(
  entryName: (entryId: string) => string,
): (entryIds: readonly string[]) => string {
  const { t } = useTranslation();
  return (entryIds) => {
    const [first, second] = entryIds;
    if (first === undefined) {
      return "";
    }
    return second === undefined
      ? entryName(first)
      : t("finals.common.names.team", {
          first: entryName(first),
          second: entryName(second),
        });
  };
}

/**
 * BR-151: why a player who left keeps their place, "Left before the final,
 * replaced by B". A semifinal loser replaced in the third-place match keeps
 * 4th; the API names the final's round, so the place tells the two apart.
 */
export function useLeftBeforeText(
  entryName: (entryId: string) => string,
): (row: StintRow) => string {
  const { t } = useTranslation();
  return ({ place, reason }) => {
    const name =
      reason.replaced_by_entry_id === null
        ? ""
        : entryName(reason.replaced_by_entry_id);
    const round = reason.round ?? "final";
    return round === "final" && place === 4
      ? t("finals.finished.reason.leftBeforeThirdPlace", { name })
      : t(`finals.finished.reason.leftBefore.${round}`, { name });
  };
}

/**
 * The season points a place shows (BR-151): those of a player who neither
 * left nor came in, as a replacement earns their own points plus what the
 * spot gained, not the place's.
 */
export function placePoints(rows: readonly StintRow[]): number {
  const plain = rows.find(
    (row) => !isKeptPlace(row) && row.reason.came_in_for_entry_id === null,
  );
  return (plain ?? rows[0])?.points_per_player ?? 0;
}

/**
 * The Lord have mercy lines of a place row (BR-151): "A: Left before the
 * final, replaced by B" for a player who left, "B: Came in for A" for their
 * replacement; a replacement who left in turn has both, and every other row
 * none. A row whose points differ from the place's (`placePoints`) ends
 * with its own: "B: Came in for A (+7)".
 */
export function useStintLines(
  entryName: (entryId: string) => string,
): (row: StintRow, shownPoints: number) => string[] {
  const { t } = useTranslation();
  const leftBefore = useLeftBeforeText(entryName);
  return (row, shownPoints) => {
    const { reason } = row;
    const name = entryName(row.entry_id);
    const lines: string[] = [];
    if (isKeptPlace(row)) {
      lines.push(
        t("finals.finished.reason.named", {
          name,
          reason: leftBefore(row),
        }),
      );
    }
    if (reason.came_in_for_entry_id !== null) {
      lines.push(
        t("finals.finished.reason.named", {
          name,
          reason: t("finals.finished.reason.cameInFor", {
            name: entryName(reason.came_in_for_entry_id),
          }),
        }),
      );
    }
    const last = lines.pop();
    if (last === undefined) {
      return lines;
    }
    return [
      ...lines,
      row.points_per_player === shownPoints
        ? last
        : t("finals.finished.reason.withPoints", {
            line: last,
            points:
              row.points_per_player === 0
                ? t("finals.finished.pointsNone")
                : t("finals.finished.pointsOwn", {
                    points: row.points_per_player,
                  }),
          }),
    ];
  };
}
