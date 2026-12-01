"""Replacements in a Lord have mercy knockout (BR-147 to BR-149, BR-151 to BR-157).

The PRD's worked case below §7.17 and its four variants are exact test
vectors. #n is the player placed nth after the group phase: here player n,
alone at place n of the standing. Players 17 and 18 did not qualify.
"""

from collections.abc import Iterable, Sequence
from dataclasses import replace
from uuid import UUID

import pytest

from tourneyhub.engine.errors import (
    EngineError,
    NotAReplacementCandidateError,
    ReplacedPlayerNotLeftError,
    ReplacementGivenTwiceError,
)
from tourneyhub.engine.ids import EntryId, PlayerId
from tourneyhub.engine.knockout import MatchKey
from tourneyhub.engine.lots import order_by_lot
from tourneyhub.engine.places import PlacingEntry
from tourneyhub.engine.remix import (
    REPLACEMENT_PURPOSE,
    PointsTerm,
    RemixMatch,
    RemixPlace,
    RemixState,
    Replacement,
    check_picks,
    draw_next_round,
    place_remix_players,
    players_to_replace,
    players_who_left,
    remix_season_points,
    remix_state,
    replacement_candidates,
    terms_points,
)
from tourneyhub.engine.season_standings import season_standings
from tourneyhub.engine.tournaments import Outcome

SEED = bytes(range(16))
DEFAULT_TABLE = [10, 8, 6, 4, 2]  # FR-011
W1, W2 = Outcome.SIDE_1, Outcome.SIDE_2
EVERYBODY = range(1, 19)  # 16 qualifiers, and #17 and #18 who did not qualify

type Pair = tuple[int, int]


def pid(n: int) -> PlayerId:
    return PlayerId(UUID(int=n))


def eid(n: int) -> EntryId:
    return EntryId(UUID(int=1000 + n))


def came_in(player: int, replaced: int) -> Replacement:
    return Replacement(player_id=pid(player), replaced_player_id=pid(replaced))


def match(
    round_no: int,
    position: int,
    side_1: Pair | None,
    side_2: Pair | None,
    outcome: Outcome | None = None,
    *,
    third: bool = False,
    replacements: Iterable[Replacement] = (),
) -> RemixMatch:
    return RemixMatch(
        key=MatchKey(round_no=round_no, is_third_place=third, position=position),
        side_1=None if side_1 is None else (pid(side_1[0]), pid(side_1[1])),
        side_2=None if side_2 is None else (pid(side_2[0]), pid(side_2[1])),
        outcome=outcome,
        replacements=tuple(sorted(replacements, key=lambda r: r.player_id)),
    )


def ints(players: Iterable[PlayerId]) -> list[int]:
    return [player_id.int for player_id in players]


def players_of(matches: Iterable[RemixMatch]) -> set[int]:
    return {p.int for m in matches for p in m.players}


def standing(players: Iterable[int] = EVERYBODY) -> list[list[PlayerId]]:
    """A group-phase standing with player n alone at place n."""
    return [[pid(n)] for n in players]


def state_of(
    matches: Iterable[RemixMatch], *, third_place_match: bool = True
) -> RemixState:
    return remix_state(matches, third_place_match=third_place_match)


def leavers(state: RemixState, disabled: Iterable[int]) -> list[int]:
    return ints(
        players_to_replace(
            state,
            disabled=[pid(n) for n in disabled],
            standing=standing(),
            rng_seed=SEED,
        )
    )


def candidates(
    state: RemixState,
    disabled: Iterable[int] = (),
    *,
    players: Iterable[int] = EVERYBODY,
    order: Sequence[Sequence[PlayerId]] | None = None,
) -> list[int]:
    return ints(
        replacement_candidates(
            state,
            players=[pid(n) for n in players],
            disabled=[pid(n) for n in disabled],
            standing=standing() if order is None else order,
            rng_seed=SEED,
        )
    )


def picks_ok(
    state: RemixState, picks: Iterable[Replacement], disabled: Iterable[int]
) -> None:
    check_picks(
        state,
        picks,
        players=[pid(n) for n in EVERYBODY],
        disabled=[pid(n) for n in disabled],
    )


def draw(state: RemixState, *picks: Replacement) -> tuple[RemixMatch, ...]:
    return draw_next_round(state, rng_seed=SEED, replacements=picks)


def places(
    state: RemixState, players: Iterable[int] = EVERYBODY
) -> tuple[RemixPlace, ...]:
    players = list(players)
    return place_remix_players(
        state,
        entries=[
            PlacingEntry(entry_id=eid(n), player_ids=(pid(n),), seed=n) for n in players
        ],
        standing=[[eid(n)] for n in players],
    )


def place_of(rows: Iterable[RemixPlace]) -> dict[int, int]:
    return {row.player_id.int: row.place for row in rows}


def points_of(
    rows: Iterable[RemixPlace], table: Sequence[int] = DEFAULT_TABLE
) -> dict[int, int]:
    return {row.player_id.int: row.points for row in remix_season_points(rows, table)}


def by_player(rows: Iterable[RemixPlace]) -> dict[int, RemixPlace]:
    return {row.player_id.int: row for row in rows}


def own_points(row: RemixPlace) -> int:
    return terms_points(row.own_terms, DEFAULT_TABLE)


# The worked case: 16 players, a third-place match. Step 1, the quarterfinals:
# the pairs of #1, #2, #3, #4, #9, #10, #11 and #12 win.
QUARTERFINALS = [
    match(1, 1, (1, 9), (5, 13), W1),
    match(1, 2, (2, 10), (6, 14), W1),
    match(1, 3, (3, 11), (7, 15), W1),
    match(1, 4, (4, 12), (8, 16), W1),
]
# Step 3, the semifinals, drawn with #6 in for #3: the pairs of #1, #2, #6
# and #9 win; #4, #10, #11 and #12 wait for the third-place match.
SEMIFINALS = [
    match(2, 1, (1, 6), (4, 10), W1, replacements=[came_in(6, 3)]),
    match(2, 2, (2, 9), (11, 12), W1),
]
# Step 5, with #7 in for #2: the pair of #1 and #6 beats #7 and #9, the pair
# of #4 and #10 beats #11 and #12.
FINALS = [
    match(3, 1, (1, 6), (7, 9), W1, replacements=[came_in(7, 2)]),
    match(3, 1, (4, 10), (11, 12), W1, third=True),
]
THIRD_PLACE = FINALS[1]


# The worked case, step by step (BR-145, BR-147, BR-148, BR-151)


def test_br147_br148_worked_case_step_2_3_can_be_replaced_and_5_is_skipped() -> None:
    state = state_of(QUARTERFINALS)

    assert leavers(state, [3, 5]) == [3]
    # The quarterfinal losers but #5, by standing, then the non-qualifiers.
    assert candidates(state, [3, 5]) == [6, 7, 8, 13, 14, 15, 16, 17, 18]
    picks_ok(state, [came_in(6, 3)], [3, 5])


def test_br156_worked_case_step_2_the_semifinals_are_drawn_from_the_new_pool() -> None:
    drawn = draw(state_of(QUARTERFINALS), came_in(6, 3))

    assert players_of(drawn) == {1, 2, 4, 6, 9, 10, 11, 12}
    assert [r for m in drawn for r in m.replacements] == [came_in(6, 3)]
    assert next(m for m in drawn if pid(6) in m.players).replacements == (
        came_in(6, 3),
    )


def test_br147_worked_case_step_3_the_semifinal_losers_are_still_in() -> None:
    state = state_of([*QUARTERFINALS, *SEMIFINALS])

    assert set(ints(state.still_in)) == {1, 2, 4, 6, 9, 10, 11, 12}
    assert set(ints(state.replaced)) == {3}
    assert set(ints(state.knocked_out)) == {5, 7, 8, 13, 14, 15, 16}


def test_br148_worked_case_step_4_7_can_come_in_for_2() -> None:
    state = state_of([*QUARTERFINALS, *SEMIFINALS])

    assert leavers(state, [2, 3, 5]) == [2]
    assert candidates(state, [2, 3, 5]) == [7, 8, 13, 14, 15, 16, 17, 18]
    picks_ok(state, [came_in(7, 2)], [2, 3, 5])


def test_br144_br156_worked_case_step_5_the_final_pools() -> None:
    drawn = draw(state_of([*QUARTERFINALS, *SEMIFINALS]), came_in(7, 2))

    final = [m for m in drawn if not m.key.is_third_place]
    third = [m for m in drawn if m.key.is_third_place]
    assert players_of(final) == {1, 6, 7, 9}
    assert final[0].replacements == (came_in(7, 2),)
    assert players_of(third) == {4, 10, 11, 12}
    assert third[0].replacements == ()


WORKED_CASE_POINTS = {
    1: 10, 6: 7, 7: 1, 9: 8, 2: 8, 4: 6, 10: 6, 11: 4, 12: 4, 3: 4,
    5: 1, 8: 1, 13: 1, 14: 1, 15: 1, 16: 1, 17: 0, 18: 0,
}  # fmt: skip


def test_br145_br151_worked_case_step_6_places_and_points() -> None:
    rows = places(state_of([*QUARTERFINALS, *SEMIFINALS, *FINALS]))

    assert place_of(rows) == {
        1: 1, 6: 1, 7: 2, 9: 2, 2: 2, 4: 3, 10: 3, 11: 4, 12: 4, 3: 4,
        5: 5, 8: 5, 13: 5, 14: 5, 15: 5, 16: 5, 17: 9, 18: 10,
    }  # fmt: skip
    assert points_of(rows) == WORKED_CASE_POINTS
    # As much as without anybody leaving: 10 + 8 + 6 + 4 for both players of
    # a pair, and 1 for each of 8 quarterfinal losers.
    assert sum(points_of(rows).values()) == 64


def test_br151_worked_case_step_6_who_keeps_and_who_came_in() -> None:
    rows = by_player(places(state_of([*QUARTERFINALS, *SEMIFINALS, *FINALS])))

    kept = {n: (row.replaced_by, row.replaced_in_round) for n, row in rows.items()}
    assert {n for n, row in rows.items() if row.is_kept} == {2, 3}
    assert kept[2] == (pid(7), 3)
    assert kept[3] == (pid(6), 2)
    assert (rows[6].came_in_for, own_points(rows[6])) == (pid(3), 1)
    assert (rows[7].came_in_for, own_points(rows[7])) == (pid(2), 1)
    assert rows[1].came_in_for is None
    assert rows[1].own_terms == ()


def test_br145_worked_case_step_6_partners_of_the_last_match() -> None:
    rows = by_player(places(state_of([*QUARTERFINALS, *SEMIFINALS, *FINALS])))

    partners = {n: row.partner_id for n, row in rows.items()}
    assert partners[2] == pid(9)  # the semifinal #2 won before leaving
    assert partners[3] == pid(11)  # the quarterfinal #3 won before leaving
    assert partners[14] == pid(6)  # #6's quarterfinal partner, not #3
    assert partners[6] == pid(1)
    assert partners[17] is None


def test_br145_br151_worked_case_step_6_rows_in_order() -> None:
    rows = places(state_of([*QUARTERFINALS, *SEMIFINALS, *FINALS]))

    # The kept places after the pairs of that place; the pairs sharing 5th
    # by their better player: 5+13, 6+14, 7+15, 8+16, each without the
    # player who has a later place.
    assert ints(row.player_id for row in rows) == [
        1, 6, 7, 9, 2, 4, 10, 11, 12, 3, 5, 13, 14, 15, 8, 16, 17, 18,
    ]  # fmt: skip


def test_br113_br151_worked_case_6_counts_as_a_tournament_winner() -> None:
    points = remix_season_points(
        places(state_of([*QUARTERFINALS, *SEMIFINALS, *FINALS])), DEFAULT_TABLE
    )

    wins = {
        row.player_id.int: row.tournament_wins for row in season_standings([points])
    }
    assert {n for n, count in wins.items() if count} == {1, 6}


# The four variants


def test_br152_variant_1_2_leaves_after_the_draw_and_loses_by_walkover() -> None:
    before_final = state_of([*QUARTERFINALS, *SEMIFINALS])
    drawn = draw(before_final)
    final = [match(3, 1, (1, 6), (2, 9), W1), THIRD_PLACE]  # walkover against #2

    rows = places(state_of([*QUARTERFINALS, *SEMIFINALS, *final]))

    assert players_of(m for m in drawn if not m.key.is_third_place) == {1, 2, 6, 9}
    assert ints(
        players_who_left(state_of([*QUARTERFINALS, *SEMIFINALS, *drawn]), [pid(2)])
    ) == [2]
    assert (place_of(rows)[2], points_of(rows)[2]) == (2, 8)
    assert not by_player(rows)[2].is_kept
    assert (place_of(rows)[7], points_of(rows)[7]) == (5, 1)
    assert sum(points_of(rows).values()) == 64


def test_br152_br156_variant_1_drawn_again_7_comes_in_third_place_stays() -> None:
    before_final = state_of([*QUARTERFINALS, *SEMIFINALS])
    first = draw(before_final)

    again = draw(before_final, came_in(7, 2))

    assert players_of(m for m in again if not m.key.is_third_place) == {1, 6, 7, 9}
    assert [m for m in again if m.key.is_third_place] == [
        m for m in first if m.key.is_third_place
    ]


def test_br153_variant_2_re_enabling_2_changes_nothing() -> None:
    state = state_of([*QUARTERFINALS, *SEMIFINALS, *FINALS])

    rows = places(state)

    assert pid(2) not in state.still_in | state.knocked_out
    assert players_who_left(state, [pid(2)]) == frozenset()
    assert (place_of(rows)[2], points_of(rows)[2]) == (2, 8)


def test_br154_variant_2_deleting_the_last_round_undoes_the_replacement() -> None:
    before_final = state_of([*QUARTERFINALS, *SEMIFINALS])

    drawn = draw(before_final)  # #2 is re-enabled: nobody to replace

    assert leavers(before_final, [3, 5]) == []
    assert pid(7) in before_final.knocked_out
    assert players_of(m for m in drawn if not m.key.is_third_place) == {1, 2, 6, 9}
    assert all(m.replacements == () for m in drawn)


GONE_HOME = [3, 5, 8, 13, 14, 15, 16, 17, 18]  # everybody who could come in but #7


def test_br148_br149_variant_3_only_7_can_come_in() -> None:
    state = state_of([*QUARTERFINALS, *SEMIFINALS])

    assert leavers(state, [1, 2, *GONE_HOME]) == [1, 2]
    assert candidates(state, [1, 2, *GONE_HOME]) == [7]
    picks_ok(state, [came_in(7, 2)], [1, 2, *GONE_HOME])
    drawn = draw(state, came_in(7, 2))
    assert players_of(m for m in drawn if not m.key.is_third_place) == {1, 6, 7, 9}


@pytest.mark.parametrize(
    ("final", "points_of_7"),
    [
        pytest.param(match(3, 1, (6, 7), (1, 9), W1), 1 + 2, id="7-wins-the-walkover"),
        pytest.param(match(3, 1, (1, 7), (6, 9), W2), 1 + 0, id="7-drawn-with-1"),
    ],
)
def test_br145_br151_variant_3_places_and_points(
    final: RemixMatch, points_of_7: int
) -> None:
    final = replace(final, replacements=(came_in(7, 2),))

    rows = places(state_of([*QUARTERFINALS, *SEMIFINALS, final, THIRD_PLACE]))

    points = points_of(rows)
    assert (place_of(rows)[1], points[1]) == (2, 8)  # with their pair
    assert (place_of(rows)[2], points[2]) == (2, 8)  # kept
    assert points[7] == points_of_7
    assert sum(points.values()) == 64


def test_br151_variant_3_it_does_not_matter_who_gets_7() -> None:
    final = match(3, 1, (6, 7), (2, 9), W1, replacements=[came_in(7, 1)])

    rows = places(state_of([*QUARTERFINALS, *SEMIFINALS, final, THIRD_PLACE]))

    assert (points_of(rows)[1], points_of(rows)[2]) == (8, 8)
    assert by_player(rows)[1].is_kept


def test_br149_br157_variant_4_nobody_available() -> None:
    state = state_of([*QUARTERFINALS, *SEMIFINALS])

    drawn = draw(state)

    assert candidates(state, [1, 2, 7, *GONE_HOME]) == []
    assert players_of(m for m in drawn if not m.key.is_third_place) == {1, 2, 6, 9}
    assert all(m.replacements == () for m in drawn)


def test_br145_br157_variant_4_both_take_the_places_of_their_pairs() -> None:
    final = match(3, 1, (1, 6), (2, 9), W2)  # the organizer picks the pair of #2

    rows = places(state_of([*QUARTERFINALS, *SEMIFINALS, final, THIRD_PLACE]))

    assert (place_of(rows)[1], place_of(rows)[2]) == (2, 1)
    assert (points_of(rows)[1], points_of(rows)[2]) == (8, 10)


# Who can be replaced, and who can come in (BR-147, BR-148, BR-153)


def test_br148_the_lists_need_a_round_to_draw() -> None:
    state = state_of([*QUARTERFINALS, *SEMIFINALS, *FINALS])

    with pytest.raises(ValueError, match="cannot be drawn"):
        leavers(state, [1])
    with pytest.raises(ValueError, match="cannot be drawn"):
        candidates(state)
    with pytest.raises(ValueError, match="cannot be drawn"):
        picks_ok(state, [], [])
    with pytest.raises(ValueError, match="cannot be drawn"):
        draw(state)


def test_br147_a_disabled_semifinal_loser_can_be_replaced_for_the_third_place() -> None:
    state = state_of([*QUARTERFINALS, *SEMIFINALS])

    assert leavers(state, [12, 9, 13]) == [9, 12]


def test_br148_the_players_who_left_by_the_lot_when_tied() -> None:
    tied = [[pid(1), pid(2)], *standing(range(3, 19))]
    first, second = order_by_lot(
        [pid(1), pid(2)], rng_seed=SEED, purpose=REPLACEMENT_PURPOSE
    )

    left = players_to_replace(
        state_of(QUARTERFINALS),
        disabled=[pid(1), pid(2)],
        standing=tied,
        rng_seed=SEED,
    )

    assert left == (first, second)


def test_br147_br148_before_the_final_of_4_pairs_with_third_place_only_non_qualifiers() -> (
    None
):
    semifinals = [match(1, 1, (1, 2), (3, 4), W1), match(1, 2, (5, 6), (7, 8), W2)]

    state = state_of(semifinals)

    assert candidates(state, players=range(1, 11)) == [9, 10]


def test_br148_a_replacement_knocked_out_again_is_a_candidate_first() -> None:
    semifinals = [
        match(2, 1, (1, 2), (6, 10), W1, replacements=[came_in(6, 3)]),
        match(2, 2, (9, 11), (4, 12), W1),
    ]
    state = state_of([*QUARTERFINALS, *semifinals], third_place_match=False)

    # Knocked out in the semifinals: #4, #6, #10, #12, then the quarterfinals.
    assert candidates(state) == [4, 6, 10, 12, 5, 7, 8, 13, 14, 15, 16, 17, 18]
    assert pid(6) in state.knocked_out


def test_br148_br153_disabled_and_replaced_players_are_no_candidates() -> None:
    state = state_of([*QUARTERFINALS, *SEMIFINALS], third_place_match=True)

    assert 3 not in candidates(state)  # replaced, even when re-enabled
    assert candidates(state, [5, 17]) == [7, 8, 13, 14, 15, 16, 18]


def test_br148_the_lot_breaks_a_tie_in_the_standing() -> None:
    tied = [[pid(n)] for n in range(1, 5)] + [[pid(5), pid(6), pid(7), pid(8)]]
    tied += [[pid(n)] for n in range(9, 19)]
    expected = order_by_lot(
        [pid(n) for n in (5, 6, 7, 8)], rng_seed=SEED, purpose=REPLACEMENT_PURPOSE
    )

    listed = candidates(state_of(QUARTERFINALS), order=tied)

    assert listed[:4] == ints(expected)


def test_br148_a_player_missing_from_the_standing_comes_last() -> None:
    listed = candidates(state_of(QUARTERFINALS), order=standing(range(6, 19)))

    assert listed == [6, 7, 8, 13, 14, 15, 16, 5, 17, 18]


# The organizer's picks (FR-049)


def test_fr049_any_subset_of_the_players_who_left_can_be_replaced() -> None:
    state = state_of(QUARTERFINALS)

    picks_ok(state, [], [1, 2])
    picks_ok(state, [came_in(17, 2)], [1, 2])
    picks_ok(state, [came_in(17, 2), came_in(5, 1)], [1, 2])


@pytest.mark.parametrize(
    ("picks", "error", "player_ids"),
    [
        pytest.param(
            [came_in(5, 1), came_in(5, 2)],
            ReplacementGivenTwiceError,
            [5],
            id="picked-twice",
        ),
        pytest.param(
            [came_in(5, 1), came_in(6, 1)],
            ReplacementGivenTwiceError,
            [1],
            id="replaced-twice",
        ),
        pytest.param(
            [came_in(1, 2), came_in(5, 1)],
            ReplacementGivenTwiceError,
            [1],
            id="picked-and-replaced",
        ),
        pytest.param(
            [came_in(5, 3)], ReplacedPlayerNotLeftError, [3], id="not-disabled"
        ),
        pytest.param(
            [came_in(7, 6), came_in(8, 13)],
            ReplacedPlayerNotLeftError,
            [6, 13],
            id="knocked-out",
        ),
        pytest.param(
            [came_in(9, 1)], NotAReplacementCandidateError, [9], id="still-in"
        ),
        pytest.param(
            [came_in(6, 1)], NotAReplacementCandidateError, [6], id="disabled"
        ),
        pytest.param(
            [came_in(99, 1)], NotAReplacementCandidateError, [99], id="unknown"
        ),
    ],
)
def test_fr049_br148_check_picks_refuses_a_wrong_pick(
    picks: list[Replacement], error: type[EngineError], player_ids: list[int]
) -> None:
    with pytest.raises(error) as raised:
        picks_ok(state_of(QUARTERFINALS), picks, [1, 2, 6, 13])

    assert raised.value.args == (tuple(pid(n) for n in player_ids),)


def test_br153_check_picks_refuses_a_replaced_player() -> None:
    with pytest.raises(NotAReplacementCandidateError):
        picks_ok(state_of([*QUARTERFINALS, *SEMIFINALS]), [came_in(3, 2)], [2])


def test_br147_check_picks_refuses_a_waiting_semifinal_loser() -> None:
    with pytest.raises(NotAReplacementCandidateError):
        picks_ok(state_of([*QUARTERFINALS, *SEMIFINALS]), [came_in(4, 2)], [2])


@pytest.mark.parametrize(
    ("picks", "message"),
    [
        pytest.param([came_in(5, 1), came_in(5, 2)], "given twice", id="picked-twice"),
        pytest.param(
            [came_in(5, 1), came_in(6, 1)], "given twice", id="replaced-twice"
        ),
        pytest.param([came_in(5, 6)], "not in the next draw", id="outside-the-pool"),
        pytest.param([came_in(9, 1)], "still in or replaced", id="still-in"),
    ],
)
def test_draw_next_round_refuses_picks_the_rounds_cannot_hold(
    picks: list[Replacement], message: str
) -> None:
    with pytest.raises(ValueError, match=message):
        draw(state_of(QUARTERFINALS), *picks)


def test_br153_draw_next_round_refuses_a_replaced_player() -> None:
    with pytest.raises(ValueError, match="still in or replaced"):
        draw(state_of([*QUARTERFINALS, *SEMIFINALS]), came_in(3, 2))


# Places and points of every case of BR-151


def test_br151_a_replacement_who_wins_and_is_later_replaced() -> None:
    semifinals = [
        match(2, 1, (1, 5), (4, 10), W1, replacements=[came_in(5, 3)]),
        match(2, 2, (2, 9), (11, 12), W1),
    ]
    final = match(3, 1, (1, 4), (2, 9), W1, replacements=[came_in(4, 5)])
    state = state_of([*QUARTERFINALS, *semifinals, final], third_place_match=False)

    rows = places(state)

    # Without a third-place match the semifinal losers share 3rd (5 each).
    # #3 keeps that 3rd; #5 keeps 2nd: their own 1 plus 8 - 5; #4 their own
    # 5 plus 10 - 8.
    assert {n: (place_of(rows)[n], points_of(rows)[n]) for n in (3, 4, 5)} == {
        3: (3, 5),
        4: (1, 7),
        5: (2, 4),
    }
    five = by_player(rows)[5]
    assert (five.came_in_for, five.replaced_by, five.replaced_in_round) == (
        pid(3),
        pid(4),
        3,
    )
    assert own_points(five) == 1
    assert own_points(by_player(rows)[4]) == 5
    assert sum(points_of(rows).values()) == 2 * (10 + 8 + 5 + 5) + 8 * 1


def test_br151_a_player_picked_twice() -> None:
    semifinals = [
        match(2, 1, (1, 2), (5, 10), W1, replacements=[came_in(5, 3)]),
        match(2, 2, (9, 11), (4, 12), W1),
    ]
    state = state_of([*QUARTERFINALS, *semifinals], third_place_match=False)
    assert 5 in candidates(state, [1, 3])
    final = match(3, 1, (2, 5), (9, 11), W1, replacements=[came_in(5, 1)])

    rows = places(
        state_of([*QUARTERFINALS, *semifinals, final], third_place_match=False)
    )

    # #5: own 1, then 5 - 5 in the semifinal, then 10 - 8 in the final.
    assert (place_of(rows)[5], points_of(rows)[5]) == (1, 3)
    assert own_points(by_player(rows)[5]) == 1
    assert by_player(rows)[5].came_in_for == pid(1)
    assert (place_of(rows)[1], points_of(rows)[1]) == (2, 8)
    assert (place_of(rows)[3], points_of(rows)[3]) == (3, 5)
    assert (place_of(rows)[10], points_of(rows)[10]) == (3, 5)
    assert sum(points_of(rows).values()) == 2 * (10 + 8 + 5 + 5) + 8 * 1


@pytest.mark.parametrize(
    ("outcome", "place_of_7", "points_of_7"),
    [pytest.param(W1, 3, 1 + 6 - 4, id="won"), pytest.param(W2, 4, 1, id="lost")],
)
def test_br151_a_semifinal_loser_who_left_before_the_third_place_match_keeps_4th(
    outcome: Outcome, place_of_7: int, points_of_7: int
) -> None:
    final = [
        match(3, 1, (1, 6), (2, 9), W1),
        match(
            3, 1, (4, 7), (11, 12), outcome, third=True, replacements=[came_in(7, 10)]
        ),
    ]

    rows = places(state_of([*QUARTERFINALS, *SEMIFINALS, *final]))

    assert (place_of(rows)[10], points_of(rows)[10]) == (4, 4)
    assert by_player(rows)[10].replaced_in_round == 3
    assert (place_of(rows)[7], points_of(rows)[7]) == (place_of_7, points_of_7)
    assert sum(points_of(rows).values()) == 64


def test_br151_a_bye_counts_as_winning_the_round_before() -> None:
    six_pairs = [
        match(1, 1, (1, 2), None),
        match(1, 2, (3, 4), (5, 6), W1),
        match(1, 3, (7, 8), (9, 10), W1),
        match(1, 4, (11, 12), None),
    ]
    rest = [
        match(2, 1, (5, 3), (2, 7), W1, replacements=[came_in(5, 1)]),
        match(2, 2, (4, 8), (11, 12), W2),
        match(3, 1, (5, 11), (3, 12), W1),
    ]

    rows = places(state_of([*six_pairs, *rest], third_place_match=False), range(1, 13))

    # #1 had a bye, then left: they keep the semifinal losers' shared 3rd.
    assert (place_of(rows)[1], points_of(rows)[1]) == (3, 5)
    # #5 lost round 1 (shared 5th, 1) and won the final: 1 + 10 - 5.
    assert (place_of(rows)[5], points_of(rows)[5]) == (1, 6)
    assert sum(points_of(rows).values()) == 2 * (10 + 8 + 5 + 5) + 4 * 1


FOUR_PAIRS = [match(1, 1, (1, 2), (3, 4), W1), match(1, 2, (5, 6), (7, 8), W2)]


def test_br151_br110_a_non_qualifier_comes_into_the_final_with_no_points_of_their_own() -> (
    None
):
    final = [
        match(2, 1, (9, 7), (2, 8), W1, replacements=[came_in(9, 1)]),
        match(2, 1, (3, 5), (4, 6), W1, third=True),
    ]

    rows = places(state_of([*FOUR_PAIRS, *final]), range(1, 11))

    # #9 did not qualify: 5th, but 0 (BR-110), plus 10 - 8 for the final #1
    # left; #10, 6th, moves up to nothing.
    assert (place_of(rows)[1], points_of(rows)[1]) == (2, 8)
    assert (place_of(rows)[9], points_of(rows)[9]) == (1, 2)
    assert own_points(by_player(rows)[9]) == 0
    assert (place_of(rows)[10], points_of(rows)[10]) == (6, 0)
    assert sum(points_of(rows).values()) == 2 * (10 + 8 + 6 + 4)


def test_br151_br110_four_pairs_with_third_place_a_semifinal_loser_replaced() -> None:
    final = [
        match(2, 1, (1, 7), (2, 8), W1),
        match(2, 1, (9, 5), (4, 6), W1, third=True, replacements=[came_in(9, 3)]),
    ]

    rows = places(state_of([*FOUR_PAIRS, *final]), range(1, 11))

    assert (place_of(rows)[3], points_of(rows)[3]) == (4, 4)
    assert (place_of(rows)[9], points_of(rows)[9]) == (3, 0 + 6 - 4)


def test_br151_four_pairs_without_third_place_a_finalist_replaced() -> None:
    final = match(2, 1, (3, 7), (2, 8), W2, replacements=[came_in(3, 1)])

    rows = places(state_of([*FOUR_PAIRS, final], third_place_match=False), range(1, 9))

    # #3 lost a semifinal: shared 3rd, 5; then 8 - 8 for the final's loss.
    assert (place_of(rows)[1], points_of(rows)[1]) == (2, 8)
    assert (place_of(rows)[3], points_of(rows)[3]) == (2, 5)
    assert sum(points_of(rows).values()) == 2 * (10 + 8 + 5 + 5)


def test_br151_a_kept_place_is_never_shared_with_other_tables() -> None:
    table = [12, 9, 7, 5, 3, 1]
    rows = places(state_of([*QUARTERFINALS, *SEMIFINALS, *FINALS]))

    points = points_of(rows, table)

    # Shared 5th: 4 pairs cover 5th to 8th, (3 + 1 + 0 + 0) / 4 = 1.
    assert (points[2], points[3]) == (9, 5)
    assert (points[6], points[7]) == (1 + 12 - 5, 1 + 9 - 9)
    assert sum(points.values()) == 2 * (12 + 9 + 7 + 5) + 8 * 1


def test_terms_hold_places_with_their_units() -> None:
    rows = by_player(places(state_of([*QUARTERFINALS, *SEMIFINALS, *FINALS])))

    assert rows[6].terms == (
        PointsTerm(place=5, entry_count=4),
        PointsTerm(place=1, entry_count=1),
        PointsTerm(place=4, entry_count=1, sign=-1),
    )
    assert rows[17].terms == (PointsTerm(place=9, entry_count=1, qualified=False),)


# #129: the two open questions, option A each


def test_129_a_non_qualifier_who_comes_in_keeps_their_unit_nobody_moves_up() -> None:
    semifinals = [
        match(2, 1, (1, 17), (4, 10), W1, replacements=[came_in(17, 3)]),
        match(2, 2, (2, 9), (11, 12), W1),
    ]

    final = match(3, 1, (1, 17), (2, 9), W1)

    rows = places(state_of([*QUARTERFINALS, *semifinals, final, THIRD_PLACE]))

    assert (place_of(rows)[17], points_of(rows)[17]) == (1, 0 + 10 - 4)
    assert by_player(rows)[17].own_terms == (
        PointsTerm(place=9, entry_count=1, qualified=False),
    )
    assert place_of(rows)[18] == 10


def test_129_a_player_who_left_without_a_replacement_is_placed_with_their_pair() -> (
    None
):
    final = [match(3, 1, (1, 6), (2, 9), W1), THIRD_PLACE]  # #2 left, no pick

    rows = places(state_of([*QUARTERFINALS, *SEMIFINALS, *final]))

    assert (place_of(rows)[2], points_of(rows)[2]) == (2, 8)
    assert not by_player(rows)[2].is_kept


# Stored replacements (BR-148, BR-152, BR-153)


def test_br148_remix_state_takes_a_non_qualifier_as_a_replacement() -> None:
    semifinals = [
        match(2, 1, (1, 17), (4, 10), W1, replacements=[came_in(17, 3)]),
        match(2, 2, (2, 9), (11, 12), W1),
    ]

    state = state_of([*QUARTERFINALS, *semifinals])

    assert pid(17) in state.still_in
    assert pid(17) in state.knockout_players
    assert pid(17) not in state.players


def test_place_remix_players_refuses_a_non_qualifier_replacement_outside_the_standing() -> (
    None
):
    semifinals = [
        match(2, 1, (1, 17), (4, 10), W1, replacements=[came_in(17, 3)]),
        match(2, 2, (2, 9), (11, 12), W1),
    ]
    state = state_of(
        [*QUARTERFINALS, *semifinals, match(3, 1, (1, 17), (2, 9), W1), THIRD_PLACE]
    )

    with pytest.raises(ValueError, match="not in the standing"):
        place_remix_players(
            state,
            entries=[
                PlacingEntry(entry_id=eid(n), player_ids=(pid(n),))
                for n in range(1, 18)
            ],
            standing=[[eid(n)] for n in range(1, 17)],
        )


def semifinals_with(*replacements: Replacement) -> list[RemixMatch]:
    return [
        match(2, 1, (1, 6), (4, 10), replacements=replacements),
        match(2, 2, (2, 9), (11, 12)),
    ]


@pytest.mark.parametrize(
    ("matches", "message"),
    [
        pytest.param(
            [
                replace(QUARTERFINALS[0], replacements=(came_in(1, 2),)),
                *QUARTERFINALS[1:],
            ],
            "replacement in round 1",
            id="BR-152-round-1",
        ),
        pytest.param(
            [*QUARTERFINALS, *semifinals_with(came_in(7, 3))],
            "does not play in it",
            id="not-in-the-match",
        ),
        pytest.param(
            [*QUARTERFINALS, *semifinals_with(came_in(6, 13))],
            "not in its pool",
            id="replaced-player-outside-the-pool",
        ),
        pytest.param(
            [
                *QUARTERFINALS,
                match(2, 1, (1, 6), (4, 10), replacements=[came_in(6, 3)]),
                match(2, 2, (2, 9), (11, 3), replacements=[came_in(3, 12)]),
            ],
            "still in or replaced",
            id="BR-153-replaced-in-the-same-round",
        ),
        pytest.param(
            [
                *QUARTERFINALS,
                match(2, 1, (1, 9), (4, 10), replacements=[came_in(9, 3)]),
                match(2, 2, (2, 11), (12, 5)),
            ],
            "still in or replaced",
            id="BR-147-a-winner-of-the-round-before",
        ),
        pytest.param(
            [
                *QUARTERFINALS,
                match(2, 1, (1, 6), (4, 10), replacements=[came_in(6, 3)]),
                match(2, 2, (2, 7), (11, 12), replacements=[came_in(7, 3)]),
            ],
            "given twice",
            id="replaced-twice",
        ),
        pytest.param(
            [
                *QUARTERFINALS,
                match(
                    2, 1, (1, 6), (4, 10), replacements=[came_in(6, 3), came_in(6, 9)]
                ),
                match(2, 2, (2, 7), (11, 12)),
            ],
            "given twice",
            id="coming-in-twice",
        ),
        pytest.param(
            [*QUARTERFINALS, *semifinals_with()],
            "not drawn from the players who went through",
            id="BR-156-unmarked-replacement",
        ),
    ],
)
def test_remix_state_refuses_bad_replacements(
    matches: list[RemixMatch], message: str
) -> None:
    with pytest.raises(ValueError, match=message):
        state_of(matches, third_place_match=False)


def test_br153_remix_state_refuses_a_replaced_player_coming_in_later() -> None:
    semifinals = [
        match(2, 1, (1, 6), (4, 10), W2, replacements=[came_in(6, 3)]),
        match(2, 2, (2, 9), (11, 12), W1),
    ]
    final = [match(3, 1, (4, 3), (2, 9), replacements=[came_in(3, 10)])]

    with pytest.raises(ValueError, match="still in or replaced"):
        state_of([*QUARTERFINALS, *semifinals, *final], third_place_match=False)


def test_br147_remix_state_refuses_a_waiting_semifinal_loser_as_a_replacement() -> None:
    final = [
        match(3, 1, (1, 6), (4, 9), replacements=[came_in(4, 2)]),
        match(3, 1, (10, 11), (12, 7), third=True, replacements=[came_in(7, 4)]),
    ]

    with pytest.raises(ValueError, match="still in or replaced"):
        state_of([*QUARTERFINALS, *SEMIFINALS, *final])


def test_br148_remix_state_refuses_a_third_place_replacement_from_the_final_pool() -> (
    None
):
    final = [
        match(3, 1, (1, 6), (7, 9), replacements=[came_in(7, 4)]),
        match(3, 1, (2, 10), (11, 12), third=True),
    ]

    with pytest.raises(ValueError, match="not in its pool"):
        state_of([*QUARTERFINALS, *SEMIFINALS, *final])


def test_br148_remix_state_refuses_a_third_place_replacement_for_a_finalist() -> None:
    final = [
        match(3, 1, (1, 6), (2, 9)),
        match(3, 1, (4, 10), (11, 7), third=True, replacements=[came_in(7, 2)]),
    ]

    with pytest.raises(ValueError, match="not in its pool"):
        state_of([*QUARTERFINALS, *SEMIFINALS, *final])


def test_br144_remix_state_refuses_an_unmarked_third_place_replacement() -> None:
    final = [
        match(3, 1, (1, 6), (2, 9)),
        match(3, 1, (4, 10), (11, 7), third=True),
    ]

    with pytest.raises(ValueError, match="not between the semifinal losers"):
        state_of([*QUARTERFINALS, *SEMIFINALS, *final])


def test_br147_br153_a_replaced_winner_is_not_still_in() -> None:
    state = state_of([*QUARTERFINALS, *SEMIFINALS])

    assert pid(3) not in state.still_in
    assert players_who_left(state, [pid(3)]) == frozenset()
