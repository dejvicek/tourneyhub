"""Properties and timing of places and points by stints (BR-145, BR-148, BR-151).

Random Lord have mercy knockouts are drawn round by round; before each draw
some players leave and the organizer picks replacements for some of them.
The points are checked against a total computed from the matches alone.
"""

from collections.abc import Callable, Iterable, Sequence
from dataclasses import replace
from time import perf_counter
from uuid import UUID

import pytest
from hypothesis import given, settings
from hypothesis import strategies as st

from tourneyhub.engine.ids import EntryId, PlayerId
from tourneyhub.engine.knockout import MatchKey, draw_bracket
from tourneyhub.engine.leagues import DEFAULT_PLACEMENT_POINTS
from tourneyhub.engine.places import PlacingEntry
from tourneyhub.engine.remix import (
    RemixMatch,
    RemixPlace,
    RemixState,
    Replacement,
    check_picks,
    draw_next_round,
    place_remix_players,
    players_to_replace,
    remix_season_points,
    remix_state,
    replacement_candidates,
    terms_points,
)
from tourneyhub.engine.season_points import shared_place_points
from tourneyhub.engine.tournaments import Outcome

SEED = bytes(range(16))

type Pair = tuple[int, int]
type Choose = Callable[[int], int]
"""Picks a number from 0 to the argument, exclusive."""


def pid(n: int) -> PlayerId:
    return PlayerId(UUID(int=n))


def eid(n: int) -> EntryId:
    return EntryId(UUID(int=1000 + n))


def first_round(pairs: int) -> list[RemixMatch]:
    """Round 1 as `draw_bracket` lays it out; pair k is players 2k - 1 and 2k."""
    bracket = draw_bracket(
        [EntryId(UUID(int=k)) for k in range(1, pairs + 1)], third_place_match=False
    )

    def team(entry_id: EntryId | None) -> tuple[PlayerId, PlayerId] | None:
        if entry_id is None:
            return None
        return pid(2 * entry_id.int - 1), pid(2 * entry_id.int)

    return [
        RemixMatch(
            key=MatchKey(round_no=1, is_third_place=False, position=stored.position),
            side_1=team(stored.side_1),
            side_2=team(stored.side_2),
        )
        for stored in bracket.first_round
    ]


def decide(matches: Iterable[RemixMatch], choose: Choose) -> list[RemixMatch]:
    return [
        m
        if m.has_bye
        else replace(m, outcome=Outcome.SIDE_2 if choose(2) else Outcome.SIDE_1)
        for m in matches
    ]


def play_with_leavers(
    pairs: int,
    *,
    third_place_match: bool,
    others: int,
    choose: Choose,
    rng_seed: bytes = SEED,
) -> RemixState:
    """Play a knockout out; before each draw players leave and some are replaced."""
    players = [pid(n) for n in range(1, 2 * pairs + others + 1)]
    order = [[p] for p in players]
    disabled: set[PlayerId] = set()
    matches = decide(first_round(pairs), choose)
    while (
        state := remix_state(matches, third_place_match=third_place_match)
    ).can_draw_next:
        pools = sorted(state.next_pools[0] | state.next_pools[1])
        disabled.update(pools[choose(len(pools))] for _ in range(choose(3)))
        # Some players who are out go home too, and some come back.
        if players and choose(3) == 0:
            disabled.add(players[choose(len(players))])
        if disabled and choose(3) == 0:
            disabled.discard(sorted(disabled)[choose(len(disabled))])
        left = players_to_replace(
            state, disabled=disabled, standing=order, rng_seed=rng_seed
        )
        free = list(
            replacement_candidates(
                state,
                players=players,
                disabled=disabled,
                standing=order,
                rng_seed=rng_seed,
            )
        )
        picks = [
            Replacement(player_id=free.pop(choose(len(free))), replaced_player_id=p)
            for p in left
            if free and choose(4)
        ]
        check_picks(state, picks, players=players, disabled=disabled)
        drawn = draw_next_round(state, rng_seed=rng_seed, replacements=picks)
        matches += decide(drawn, choose)
    return state


def places_of(state: RemixState, count: int) -> tuple[RemixPlace, ...]:
    return place_remix_players(
        state,
        entries=[
            PlacingEntry(entry_id=eid(n), player_ids=(pid(n),), seed=n)
            for n in range(1, count + 1)
        ],
        standing=[[eid(n)] for n in range(1, count + 1)],
    )


def units_total(state: RemixState, table: Sequence[int]) -> int:
    """The points of every unit, from the round structure alone (BR-102, BR-103).

    The players who did not qualify earn 0 (BR-110), so only the knockout's
    pairs count.
    """
    counts = [1, 1, 1, 1] if state.third_place_match else [1, 1]
    for round_ in reversed(state.rounds[: -2 if state.third_place_match else -1]):
        played = sum(not m.has_bye for m in round_)
        counts.append(played)
    total, place = 0, 1
    for count in counts:
        total += (
            2 * count * shared_place_points(place=place, entry_count=count, table=table)
        )
        place += count
    return total


tables = st.one_of(
    st.just(DEFAULT_PLACEMENT_POINTS),
    st.lists(st.integers(min_value=0, max_value=30), min_size=1, max_size=12).map(
        lambda points: tuple(sorted(points, reverse=True))
    ),
)


@settings(deadline=None, max_examples=300)
@given(
    pairs=st.integers(min_value=2, max_value=16),
    third=st.booleans(),
    others=st.integers(min_value=0, max_value=4),
    table=tables,
    data=st.data(),
)
def test_br145_br148_br151_br110_stints_split_each_spot_and_pay_nothing_twice(
    pairs: int,
    third: bool,
    others: int,
    table: Sequence[int],
    data: st.DataObject,
) -> None:
    third_place_match = third and pairs >= 4

    def choose(below: int) -> int:
        return data.draw(st.integers(min_value=0, max_value=below - 1))

    state = play_with_leavers(
        pairs, third_place_match=third_place_match, others=others, choose=choose
    )
    count = 2 * pairs + others
    rows = places_of(state, count)
    points = {row.player_id: row.points for row in remix_season_points(rows, table)}

    # Every player has exactly one row.
    assert sorted(row.player_id.int for row in rows) == list(range(1, count + 1))
    # Points are whole (typed int) and never negative.
    assert all(p >= 0 for p in points.values())
    # Nothing is paid twice and nothing is lost.
    assert sum(points.values()) == units_total(state, table)
    for row in rows:
        own = terms_points(row.own_terms, table)
        # What a replacement earns on top of their own points: never below 0,
        # so a kept place never exceeds the spot's final value.
        assert points[row.player_id] - own >= 0
        assert own >= 0
        # A kept place is never 1st (BR-113).
        assert not (row.is_kept and row.place == 1)
        assert row.is_kept == (row.player_id in state.replaced)
        # BR-110: a player who did not qualify and never came in earns 0.
        assert row.qualified == (row.player_id in state.knockout_players)
        if not row.qualified:
            assert points[row.player_id] == 0


# Benchmarks (ADR-011's 1 second budget)


def play_chains(pairs: int, others: int) -> tuple[RemixState, float]:
    """A knockout in which two players leave before every draw and are replaced.

    One of them is the newest replacement still in, so replacements leave in
    turn; the first pick is a replacement knocked out since, if any, so
    players come in twice; the second is a player who did not qualify. Returns the state and the slowest candidate listing.
    """
    players = [pid(n) for n in range(1, 2 * pairs + others + 1)]
    order = [[p] for p in players]
    disabled: set[PlayerId] = set()
    came_in: list[PlayerId] = []
    flips = iter(range(10**6))

    def alternate(_: int) -> int:
        return next(flips) % 3 % 2

    slowest = 0.0
    matches = decide(first_round(pairs), alternate)
    while (state := remix_state(matches, third_place_match=True)).can_draw_next:
        pool = state.next_pools[0] | state.next_pools[1]
        newest = [p for p in reversed(came_in) if p in pool][:1]
        disabled.update(newest)
        disabled.update(
            [p for p in sorted(pool) if p not in disabled][: 2 - len(newest)]
        )
        left = players_to_replace(
            state, disabled=disabled, standing=order, rng_seed=SEED
        )
        start = perf_counter()
        free = replacement_candidates(
            state, players=players, disabled=disabled, standing=order, rng_seed=SEED
        )
        slowest = max(slowest, perf_counter() - start)
        outsider = next(p for p in free if p not in state.knockout_players)
        again = next((p for p in free if p in came_in), free[0])
        chosen = [again, outsider]
        picks = [
            Replacement(player_id=player_id, replaced_player_id=leaver)
            for player_id, leaver in zip(chosen, left, strict=True)
        ]
        came_in.extend(chosen)
        check_picks(state, picks, players=players, disabled=disabled)
        drawn = draw_next_round(state, rng_seed=SEED, replacements=picks)
        matches += decide(drawn, alternate)
    return state, slowest


@pytest.mark.benchmark
def test_br151_benchmark_64_players_with_replacement_chains_take_under_a_second() -> (
    None
):
    state, slowest_listing = play_chains(32, 16)
    came_in = [r.player_id for m in state.matches for r in m.replacements]
    # Two players leave and are replaced before every draw; replacements
    # leave in turn, players come in twice, and some did not qualify.
    assert len(came_in) == 2 * (state.round_count - 1)
    assert state.replaced & set(came_in)
    assert len(set(came_in)) < len(came_in)
    assert set(came_in) - state.players

    start = perf_counter()
    rows = places_of(state, 80)
    points = remix_season_points(rows, DEFAULT_PLACEMENT_POINTS)
    elapsed = perf_counter() - start
    print(  # noqa: T201 - the benchmark reports its time, shown by pytest -s
        f"64 players, 32 pairs: places and points {elapsed:.4f} s, "
        f"slowest candidate listing {slowest_listing:.4f} s"
    )

    assert len(points) == 80
    assert elapsed < 1.0
    assert slowest_listing < 1.0
