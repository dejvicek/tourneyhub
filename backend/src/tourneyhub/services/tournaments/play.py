"""The play view and the group standings (round robin, Swiss and Monster DYP)."""

from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass, replace
from typing import assert_never
from uuid import UUID

from sqlalchemy.orm import Session

from tourneyhub.db.models.entries import Entry
from tourneyhub.db.models.leagues import League
from tourneyhub.db.models.matches import Match, MatchSide
from tourneyhub.db.models.tournaments import Tournament, TournamentPhase
from tourneyhub.engine.fields import held_back_to_last, waiting_order
from tourneyhub.engine.ids import EntryId, PlayerId
from tourneyhub.engine.monster_dyp import (
    MonsterMatch,
    MonsterRound,
    MonsterStanding,
    Team,
    monster_standings,
)
from tourneyhub.engine.standings import (
    WALKOVER_GAMES,
    FormResult,
    PlayedMatch,
    RoundRobinTiebreaker,
    StandingRow,
    round_robin_standings,
)
from tourneyhub.engine.swiss import (
    SwissMatch,
    SwissRound,
    SwissStanding,
    swiss_standings,
)
from tourneyhub.engine.tournaments import (
    MatchFormat,
    MatchOutcome,
    Outcome,
    Participation,
    PhaseFormat,
    Tiebreaker,
)
from tourneyhub.services.leagues import get_league
from tourneyhub.services.tournaments.shared import (
    _field_slots,
    _group_phase,
    _is_done,
    _load_tournament,
    _main_entries,
    _match_slots,
)


@dataclass(frozen=True, slots=True, kw_only=True)
class BusyField:
    """A field that holds players of a waiting match (BR-131)."""

    field_id: UUID
    player_ids: tuple[UUID, ...]


@dataclass(frozen=True, slots=True, kw_only=True)
class WaitingMatch:
    """A match waiting for a field, with the fields its players are on (FR-092).

    `held`: the organizer took it off its field, so no field takes it by itself
    until it is placed or released (BR-136). `held_back_to_last`: a round
    robin's match of seeds 1 and 2 that no field takes by itself while a match
    before it still waits (BR-051, BR-130).
    """

    match_id: UUID
    busy: tuple[BusyField, ...]
    held: bool
    held_back_to_last: bool


@dataclass(frozen=True, slots=True, kw_only=True)
class GroupStandingRow:
    """One entry's line in the group-phase standings, of any format (FR-060).

    A round robin's rows come from BR-101, a Swiss's and a Monster DYP's from
    BR-070 to BR-074; a Monster DYP's row is a player's, by their main entry.
    `place` is shared by entries still level (BR-074). `form` and `ahead_by`
    are the round robin's: a Swiss and a Monster DYP have an empty form and no
    `ahead_by`, since their tie-breakers are the phase's own (FR-043). `bh1`
    and `bh2` are the Swiss's and the Monster DYP's (BR-073), None in a round
    robin. `game_difference` is games won minus games lost (BR-101), a Monster
    DYP player's those of their team in each match; it ranks only a round
    robin.
    """

    place: int
    entry_id: EntryId
    played: int
    won: int
    drawn: int
    lost: int
    sat_out: int
    points: int
    game_difference: int
    score_difference: int
    form: tuple[FormResult, ...]
    ahead_by: RoundRobinTiebreaker | None
    bh1: int | None
    bh2: int | None


@dataclass(frozen=True, slots=True, kw_only=True)
class PlayView:
    """The running group phase as the play screens read it, computed on read.

    `standings` are the group phase's: a round robin's (BR-101), a Swiss's or
    a Monster DYP's (BR-070 to BR-074). `group_done` says every
    group-phase match has a result (FR-040); in a Swiss and a Monster DYP,
    every match of the newest round, since the rounds before it are complete.
    """

    waiting: tuple[WaitingMatch, ...]
    standings: tuple[GroupStandingRow, ...]
    group_done: bool


def _played_match(match: Match) -> PlayedMatch:
    """A round-robin match with its result, as the standings read it."""
    side_1, side_2 = (side.entry_id for side in match.sides)
    if side_1 is None or side_2 is None or match.outcome is None:
        msg = f"match {match.id} has no result between two entries"
        raise ValueError(msg)
    return PlayedMatch(
        side_1=EntryId(side_1),
        side_2=EntryId(side_2),
        outcome=match.outcome,
        games=tuple(game.winner for game in match.games),
        is_walkover=match.is_walkover,
        scores=tuple(
            (game.score_1, game.score_2)
            for game in match.games
            if game.score_1 is not None and game.score_2 is not None
        ),
    )


def _standings_of(
    tournament: Tournament, phase: TournamentPhase
) -> tuple[StandingRow, ...]:
    """The round robin's standings now (BR-070, BR-101).

    A sit-out is counted once every match of its round has a result: the schedule
    holds every round from the start, and a sit-out in a round still to come
    has not happened yet. It earns no points in a round robin (BR-071).
    """
    main = sorted(
        _main_entries(tournament), key=lambda e: (e.seed is None, e.seed or 0, e.id)
    )
    return round_robin_standings(
        (EntryId(entry.id) for entry in main),
        matches=[
            _played_match(match)
            for round_ in phase.rounds
            for match in round_.matches
            if match.outcome is not None
        ],
        match_format=phase.match_format,
        sit_outs=[
            EntryId(row.entry_id)
            for round_ in phase.rounds
            if all(match.outcome is not None for match in round_.matches)
            for row in round_.participation
            if row.status is Participation.SAT_OUT
        ],
    )


def _swiss_rounds(phase: TournamentPhase) -> tuple[SwissRound, ...]:
    """A Swiss phase's stored rounds as the engine reads them (D5, D11).

    A match's score difference sums the games that have a score (BR-073); a
    walkover has none. The entries sitting a round out are its `sat_out` rows;
    a disabled or not yet joined entry is in neither list (BR-064, BR-067).
    """
    rounds: list[SwissRound] = []
    for round_ in phase.rounds:
        matches: list[SwissMatch] = []
        for match in round_.matches:
            side_1, side_2 = (side.entry_id for side in match.sides)
            if side_1 is None or side_2 is None:
                msg = f"Swiss match {match.id} has a side without an entry"
                raise ValueError(msg)
            matches.append(
                SwissMatch(
                    side_1=EntryId(side_1),
                    side_2=EntryId(side_2),
                    outcome=None
                    if match.outcome is None
                    else MatchOutcome(match.outcome),
                    score_difference=sum(
                        game.score_1 - game.score_2
                        for game in match.games
                        if game.score_1 is not None and game.score_2 is not None
                    ),
                )
            )
        rounds.append(
            SwissRound(
                round_no=round_.round_no,
                matches=tuple(matches),
                sat_out=tuple(
                    EntryId(row.entry_id)
                    for row in sorted(round_.participation, key=lambda r: r.entry_id)
                    if row.status is Participation.SAT_OUT
                ),
            )
        )
    return tuple(rounds)


def _swiss_standings_of(
    tournament: Tournament, phase: TournamentPhase
) -> tuple[SwissStanding, ...]:
    """The Swiss standings now, by position (BR-070 to BR-074, BR-076, FR-043).

    Every main entry is in them, disabled ones included (BR-064). A sit-out
    earns the phase's points as soon as its round is drawn (BR-076); the
    tie-breakers are the phase's, in its order; the lot uses the tournament's
    seed (ADR-010).
    """
    return swiss_standings(
        (EntryId(entry.id) for entry in _main_entries(tournament)),
        _swiss_rounds(phase),
        tiebreakers=[Tiebreaker(t) for t in phase.tiebreakers or ()],
        sit_out_points=phase.sit_out_points or 0,  # the CHECK sets it for Swiss
        rng_seed=tournament.rng_seed,
    )


def _swiss_game_differences(
    tournament: Tournament, phase: TournamentPhase
) -> dict[EntryId, int]:
    """Each entry's games won minus games lost in a Swiss (BR-101).

    Shown only, never a Swiss tie-breaker (BR-072). The round-robin tally
    counts the games the same way, a walkover counting the games needed to
    win, so only its `game_difference` is read here.
    """
    return {
        row.entry_id: row.game_difference
        for row in round_robin_standings(
            (EntryId(entry.id) for entry in _main_entries(tournament)),
            matches=[
                _played_match(match)
                for round_ in phase.rounds
                for match in round_.matches
                if match.outcome is not None
            ],
            match_format=phase.match_format,
            sit_outs=[],
        )
    }


def _player_of(entry: Entry) -> PlayerId:
    """The one player of a Monster DYP main entry (DATA-MODEL §4.4)."""
    [member] = entry.members
    return PlayerId(member.player_id)


def _team(side: MatchSide) -> Team:
    """A Monster DYP side's two players (DATA-MODEL D2)."""
    players = sorted(PlayerId(row.player_id) for row in side.players)
    if len(players) != 2:  # noqa: PLR2004  (a team is two partners, BR-060)
        msg = f"side {side.side} of match {side.match_id} has {len(players)} players"
        raise ValueError(msg)
    return players[0], players[1]


def monster_rounds(
    tournament: Tournament, group: TournamentPhase
) -> tuple[MonsterRound, ...]:
    """A Monster DYP phase's stored rounds as the engine reads them (D2, D5, D11).

    A team is the players of a side, which has no entry (D2). A match's score
    difference sums the games that have a score (BR-073); a walkover has
    none. The players who sat a round out are those of its `sat_out` rows; a
    disabled or not yet joined player is in neither list (BR-064, BR-067).
    """
    player_of = {entry.id: _player_of(entry) for entry in _main_entries(tournament)}
    rounds: list[MonsterRound] = []
    for round_ in group.rounds:
        matches: list[MonsterMatch] = []
        for match in round_.matches:
            side_1, side_2 = sorted(match.sides, key=lambda side: side.side)
            matches.append(
                MonsterMatch(
                    team_1=_team(side_1),
                    team_2=_team(side_2),
                    outcome=None
                    if match.outcome is None
                    else MatchOutcome(match.outcome),
                    score_difference=sum(
                        game.score_1 - game.score_2
                        for game in match.games
                        if game.score_1 is not None and game.score_2 is not None
                    ),
                )
            )
        rounds.append(
            MonsterRound(
                round_no=round_.round_no,
                matches=tuple(matches),
                sat_out=tuple(
                    player_of[row.entry_id]
                    for row in sorted(round_.participation, key=lambda r: r.entry_id)
                    if row.status is Participation.SAT_OUT
                ),
            )
        )
    return tuple(rounds)


def monster_standings_of(
    tournament: Tournament, group: TournamentPhase
) -> tuple[MonsterStanding, ...]:
    """The Monster DYP standings now, one line per player, by position.

    Every main entry's player is in them, disabled ones included (BR-064).
    Both players of a team get its points (BR-070), and a player who sits out
    gets the phase's points as soon as the round is drawn (BR-076, BR-077);
    the tie-breakers are the phase's, in its order (BR-072, FR-043); the lot
    uses the tournament's seed (BR-074, ADR-010).
    """
    return monster_standings(
        (_player_of(entry) for entry in _main_entries(tournament)),
        monster_rounds(tournament, group),
        tiebreakers=[Tiebreaker(t) for t in group.tiebreakers or ()],
        sit_out_points=group.sit_out_points or 0,  # the CHECK sets it for Monster DYP
        rng_seed=tournament.rng_seed,
    )


def _side_1_games(match: Match, match_format: MatchFormat) -> int:
    """Side 1's games won minus games lost in one match (BR-101).

    A walkover counts the games needed to win, as the round-robin tally does.
    """
    if match.is_walkover:
        games = WALKOVER_GAMES[match_format]
        return games if match.outcome is Outcome.SIDE_1 else -games
    winners = [game.winner for game in match.games]
    return winners.count(Outcome.SIDE_1) - winners.count(Outcome.SIDE_2)


def _monster_game_differences(group: TournamentPhase) -> Counter[PlayerId]:
    """Each player's games won minus games lost by their team (BR-101).

    Shown only, never a Monster DYP tie-breaker (BR-072).
    """
    differences: Counter[PlayerId] = Counter()
    for round_ in group.rounds:
        for match in round_.matches:
            if match.outcome is None:
                continue
            games = _side_1_games(match, group.match_format)
            for side in match.sides:
                for row in side.players:
                    differences[PlayerId(row.player_id)] += (
                        games if side.side == 1 else -games
                    )
    return differences


def _monster_rows(
    tournament: Tournament, group: TournamentPhase
) -> tuple[GroupStandingRow, ...]:
    """The Monster DYP standings as rows, one per player's main entry (FR-060)."""
    entry_of = {
        _player_of(entry): EntryId(entry.id) for entry in _main_entries(tournament)
    }
    games = _monster_game_differences(group)
    return tuple(
        GroupStandingRow(
            place=row.place,
            entry_id=entry_of[row.player_id],
            played=row.played,
            won=row.won,
            drawn=row.drawn,
            lost=row.lost,
            sat_out=row.sat_out,
            points=row.points,
            game_difference=games[row.player_id],
            score_difference=row.score_difference,
            form=(),
            ahead_by=None,
            bh1=row.bh1,
            bh2=row.bh2,
        )
        for row in monster_standings_of(tournament, group)
    )


def group_standings(
    tournament: Tournament, phase: TournamentPhase
) -> tuple[GroupStandingRow, ...]:
    """The group phase's standings now, best first (FR-060, ADR-009).

    A round robin's by BR-101 (`_standings_of`), a Swiss's by BR-070 to
    BR-074 (`_swiss_standings_of`), a Monster DYP's by the same rules, one
    row per player (`monster_standings_of`).
    """
    match phase.format:
        case PhaseFormat.ROUND_ROBIN:
            return tuple(
                GroupStandingRow(
                    place=row.place,
                    entry_id=row.entry_id,
                    played=row.played,
                    won=row.won,
                    drawn=row.drawn,
                    lost=row.lost,
                    sat_out=row.sat_out,
                    points=row.points,
                    game_difference=row.game_difference,
                    score_difference=row.score_difference,
                    form=row.form,
                    ahead_by=row.ahead_by,
                    bh1=None,
                    bh2=None,
                )
                for row in _standings_of(tournament, phase)
            )
        case PhaseFormat.SWISS:
            games = _swiss_game_differences(tournament, phase)
            return tuple(
                GroupStandingRow(
                    place=row.place,
                    entry_id=row.entry_id,
                    played=row.played,
                    won=row.won,
                    drawn=row.drawn,
                    lost=row.lost,
                    sat_out=row.sat_out,
                    points=row.points,
                    game_difference=games[row.entry_id],
                    score_difference=row.score_difference,
                    form=(),
                    ahead_by=None,
                    bh1=row.bh1,
                    bh2=row.bh2,
                )
                for row in _swiss_standings_of(tournament, phase)
            )
        case PhaseFormat.MONSTER_DYP:
            return _monster_rows(tournament, phase)
        case PhaseFormat.SINGLE_ELIMINATION:
            return ()
        case _:
            assert_never(phase.format)


def tie_groups(rows: Iterable[GroupStandingRow]) -> tuple[tuple[EntryId, ...], ...]:
    """The standings as tie groups by place, best first (BR-074, BR-103).

    The knockout's cut and the places take these; where a strict order is
    needed, they apply their own lot (BR-074).
    """
    groups: dict[int, list[EntryId]] = {}
    for row in rows:
        groups.setdefault(row.place, []).append(row.entry_id)
    return tuple(tuple(groups[place]) for place in sorted(groups))


def read_play(
    session: Session, *, league_id: UUID, tournament_id: UUID, user_id: UUID
) -> PlayView:
    """Return the waiting list, the standings and the phase's end (FR-040, FR-060, FR-092).

    Read without a lock. Each waiting match names the fields its players are
    on, which is why it waits (BR-131). A field that points at a match the read
    did not see counts as free.
    """
    league = get_league(session, league_id=league_id, user_id=user_id)
    tournament = _load_tournament(session, league=league, tournament_id=tournament_id)
    slots = _match_slots(tournament)
    players = {slot.match_id: slot.player_ids or frozenset() for slot in slots}
    # The tournament is read in separate queries, so a write that commits between
    # them can leave a field pointing at a match that was not loaded; such a field
    # counts as free instead of failing the read.
    fields = [
        replace(field, match_id=None)
        if field.match_id is not None and field.match_id not in players
        else field
        for field in sorted(_field_slots(tournament), key=lambda f: f.number)
    ]
    on_fields = [
        (field.field_id, players[field.match_id])
        for field in fields
        if field.match_id is not None
    ]
    held_back = held_back_to_last(matches=slots, fields=fields)
    waiting = tuple(
        WaitingMatch(
            match_id=slot.match_id,
            busy=tuple(
                BusyField(field_id=field_id, player_ids=tuple(sorted(shared)))
                for field_id, on_field in on_fields
                if (shared := players[slot.match_id] & on_field)
            ),
            held=slot.held,
            held_back_to_last=slot.match_id in held_back,
        )
        for slot in waiting_order(matches=slots, fields=fields)
    )
    group = _group_phase(tournament)
    return PlayView(
        waiting=waiting,
        standings=() if group is None else group_standings(tournament, group),
        group_done=group is not None and bool(group.rounds) and _is_done(group),
    )


def view_group_standings(
    session: Session, *, league: League, tournament_id: UUID, past_setup: bool = False
) -> tuple[GroupStandingRow, ...]:
    """Return the group phase's standings now, of any group format (FR-060).

    The same standings as the play read's (`read_play`); none without a group
    phase. With `past_setup`, a tournament in setup is 404
    `tournament_not_found` (FR-070).
    """
    tournament = _load_tournament(
        session, league=league, tournament_id=tournament_id, past_setup=past_setup
    )
    group = _group_phase(tournament)
    return () if group is None else group_standings(tournament, group)
