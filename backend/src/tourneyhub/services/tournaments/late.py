"""Late entries: a running Swiss or Monster DYP, or a knockout's byes (FR-047).

BR-045, BR-067, ADR-008.
"""

from collections.abc import Sequence
from datetime import datetime
from uuid import UUID

from sqlalchemy.orm import Session

from tourneyhub.db.models.entries import Entry
from tourneyhub.db.models.leagues import League, Player
from tourneyhub.db.models.matches import MatchSidePlayer, RoundParticipation
from tourneyhub.db.models.tournaments import Tournament, TournamentPlayer
from tourneyhub.engine.errors import EngineError
from tourneyhub.engine.ids import EntryId, PlayerId
from tourneyhub.engine.knockout import MatchKey, byes_for_late_entries
from tourneyhub.engine.seeding import SeedingEntry, seed_by_ranking
from tourneyhub.engine.tournaments import (
    Participation,
    PhaseFormat,
    TournamentState,
    TournamentType,
)
from tourneyhub.errors import (
    ConflictError,
    ErrorCode,
    RuleViolationError,
)
from tourneyhub.services.engine_errors import to_app_error
from tourneyhub.services.tournaments.entries import _league_players, _new_entry
from tourneyhub.services.tournaments.fields import _fill_fields
from tourneyhub.services.tournaments.participants import Participant, _participants
from tourneyhub.services.tournaments.places import _current_ranking
from tourneyhub.services.tournaments.rounds import (
    _require_no_knockout,
    _require_round_by_round,
)
from tourneyhub.services.tournaments.shared import (
    Clock,
    _group_phase,
    _lock_tournament,
    _main_entries,
    _match_slots,
    _require_open_season,
    knockout_bracket,
)


def add_late_entries(
    session: Session,
    *,
    league_id: UUID,
    tournament_id: UUID,
    user_id: UUID,
    entries: Sequence[Sequence[UUID]],
    from_round_no: int,
    clock: Clock,
) -> list[Participant]:
    """Add late entries to a Swiss or Monster DYP, or in place of byes (FR-047).

    Several entries join in one step, all or none: any refusal stores
    nothing. Each entry is one player, or in a Doubles Swiss a pair of two
    different players (BR-030); `entries` names their players, no player
    twice in the request (the request model checks that). Locks the league,
    then the tournament. The players come from the league's list: an
    unknown one, or one of another league, is 404 `player_not_found`, a
    removed one 409 `player_removed`. A closed season is 409
    `season_closed`, a tournament not in progress 409
    `tournament_not_in_progress`. A group phase that is not a Swiss or
    Monster DYP is 422 `format_not_supported`; once the knockout is drawn,
    422 `group_phase_locked` (BR-086). A DYP takes no late entry: 422
    `late_entry_not_allowed`. An entry of a number of players the type does
    not enter (two in Doubles, else one) is 422 `wrong_entry_size` (detail
    `expected`), a player who is already picked 422
    `player_already_in_tournament`. The request carries the round the
    entries are expected to start in, the newest group round's number plus
    one: any other is 409 `round_number_changed` (detail `current_round_no`),
    so a repeat adds nobody (ADR-008).

    The newest round need not be complete: a late entry is drawn from the
    next round on (BR-067). It starts on 0 points, has a `not_joined`
    participation row for every round so far, and so counts each missed round
    as a sit-out for the sit-out order only; the engine reads all of this from
    the stored facts (ADR-009). A Swiss entry, Singles or Doubles, gets the
    seed after the highest, a Monster DYP entry none (BR-063). Entries that
    join together take the next seeds in the order of the league ranking as
    of now (BR-020, BR-021), as the start would order them, whatever the
    tournament's seeding method. Deleting round 1, or going back to setup,
    makes the entries ordinary picked players or pairs again and seeds every
    main entry again by the seeding method (DATA-MODEL §4.5).

    A Singles or Doubles knockout without a group phase takes late entries
    only in place of byes (BR-045): see `_take_byes`. Their `from_round_no`
    is 1, the round they play. Going back to setup keeps those entries as
    picked ones with the last seeds; the organizer can reorder the seeds by
    hand (FR-034).

    Returns:
        The new entries' participants, in seed order.
    """
    league, tournament = _lock_tournament(
        session,
        league_id=league_id,
        tournament_id=tournament_id,
        user_id=user_id,
        rounds=True,
    )
    by_id = {
        player.id: player
        for player in _league_players(
            session,
            league=league,
            player_ids=[player_id for entry in entries for player_id in entry],
        )
    }
    for player in sorted(by_id.values(), key=lambda player: player.id):
        if player.removed_at is not None:
            raise ConflictError(ErrorCode.PLAYER_REMOVED, player_id=str(player.id))
    groups = [
        sorted((by_id[player_id] for player_id in entry), key=lambda p: p.id)
        for entry in entries
    ]
    _require_open_season(league, tournament)
    if tournament.state is not TournamentState.IN_PROGRESS:
        raise ConflictError(
            ErrorCode.TOURNAMENT_NOT_IN_PROGRESS, state=tournament.state
        )
    if _group_phase(tournament) is None:
        if tournament.type not in {TournamentType.SINGLES, TournamentType.DOUBLES}:
            raise RuleViolationError(
                ErrorCode.LATE_ENTRY_NOT_ALLOWED, type=tournament.type
            )
        _require_new_entries(tournament, groups)
        if from_round_no != 1:
            raise ConflictError(ErrorCode.ROUND_NUMBER_CHANGED, current_round_no=0)
        return _take_byes(
            session,
            tournament,
            groups=_by_ranking(session, league, tournament, groups),
            now=clock(),
        )
    group = _require_round_by_round(tournament)
    _require_no_knockout(tournament)
    if tournament.type is TournamentType.DYP:
        raise RuleViolationError(ErrorCode.LATE_ENTRY_NOT_ALLOWED, type=tournament.type)
    _require_new_entries(tournament, groups)
    newest = group.rounds[-1]  # a running Swiss or Monster DYP has round 1 (FR-046)
    if from_round_no != newest.round_no + 1:
        raise ConflictError(
            ErrorCode.ROUND_NUMBER_CHANGED, current_round_no=newest.round_no
        )
    now = clock()
    joined: list[Entry] = []
    for players in _by_ranking(session, league, tournament, groups):
        entry = _join(
            tournament, players, now, seeded=group.format is PhaseFormat.SWISS
        )
        for round_ in group.rounds:
            round_.participation.append(
                RoundParticipation(
                    entry_id=entry.id,
                    status=Participation.NOT_JOINED,
                    created_at=now,
                )
            )
        joined.append(entry)
    session.flush()
    return _participants_of(tournament, joined)


def _by_ranking(
    session: Session,
    league: League,
    tournament: Tournament,
    groups: Sequence[Sequence[Player]],
) -> list[Sequence[Player]]:
    """The entries that join together in league-ranking order (FR-047, BR-021).

    The order of the start's seeding by ranking, with the ranking as of now
    (BR-020); a single entry needs no ranking.
    """
    if len(groups) == 1:
        return list(groups)
    order = seed_by_ranking(
        (
            SeedingEntry(
                entry_id=EntryId(players[0].id),
                player_ids=tuple(PlayerId(player.id) for player in players),
            )
            for players in groups
        ),
        _current_ranking(session, league=league, tournament=tournament),
    )
    by_first = {players[0].id: players for players in groups}
    return [by_first[entry_id] for entry_id in order]


def _take_byes(
    session: Session,
    tournament: Tournament,
    *,
    groups: Sequence[Sequence[Player]],
    now: datetime,
) -> list[Participant]:
    """Put late entries in place of byes of a knockout without a group phase.

    BR-045, FR-047. Once every first-round match has a result, or when fewer
    entries with a bye and no second-round result are left than entries
    come, it is 422 `no_bye_free` (detail `free`, the byes free now), and
    nobody joins.

    The entries, in `groups`' order, get the seeds after the highest and take
    the byes of the lowest-seeded entries that have one and no second-round
    result, the first entry the lowest seed's (`byes_for_late_entries`). Only
    the bye sides are rewritten: each gets its entry and its players, and the
    match becomes an ordinary first-round match without a result
    (DATA-MODEL §4.5). The second-round match it feeds has derived sides
    (D4), so its side waits for the new match's winner from the next read
    on; if that match was on a field, the field lets go of it, and the free
    fields are filled, the new matches included (BR-130).
    """
    knockout = knockout_bracket(tournament)
    if knockout is None:
        msg = "a knockout without a group phase in progress has its bracket"
        raise ValueError(msg)
    try:
        positions = byes_for_late_entries(
            knockout.bracket, knockout.outcomes, len(groups)
        )
    except EngineError as err:
        raise to_app_error(err) from err
    joined: list[Entry] = []
    for players, position in zip(groups, positions, strict=True):
        entry = _join(tournament, players, now, seeded=True)
        key = MatchKey(round_no=1, is_third_place=False, position=position)
        side = next(side for side in knockout.rows[key].sides if side.is_bye)
        side.is_bye = False
        side.entry_id = entry.id
        side.players.extend(
            MatchSidePlayer(side=side.side, player_id=player.id, created_at=now)
            for player in players
        )
        joined.append(entry)
    _fill_fields(tournament, _match_slots(tournament), now)
    session.flush()
    return _participants_of(tournament, joined)


def _participants_of(
    tournament: Tournament, entries: Sequence[Entry]
) -> list[Participant]:
    """The participants of the new entries, in seed order (BR-064)."""
    ids = {entry.id for entry in entries}
    return [p for p in _participants(tournament) if p.entry_id in ids]


def _require_new_entries(
    tournament: Tournament, groups: Sequence[Sequence[Player]]
) -> None:
    """Each group makes one entry of the type, none of its players picked yet.

    A number the type does not enter (two in Doubles, else one) is 422
    `wrong_entry_size` (detail `expected`, BR-030), a player already picked
    422 `player_already_in_tournament`.
    """
    size = 2 if tournament.type is TournamentType.DOUBLES else 1  # a pair (BR-030)
    if any(len(players) != size for players in groups):
        raise RuleViolationError(ErrorCode.WRONG_ENTRY_SIZE, expected=size)
    picked = {row.player_id for row in tournament.players}
    for players in groups:
        for player in players:
            if player.id in picked:
                raise RuleViolationError(
                    ErrorCode.PLAYER_ALREADY_IN_TOURNAMENT, player_id=str(player.id)
                )


def _join(
    tournament: Tournament, players: Sequence[Player], now: datetime, *, seeded: bool
) -> Entry:
    """Pick the players and add their main entry, seeded after the highest or not.

    The seeds stay 1..n (BR-055); a Monster DYP entry has none (BR-063).
    """
    seeds = [entry.seed for entry in _main_entries(tournament) if entry.seed]
    tournament.players.extend(
        TournamentPlayer(
            tournament_id=tournament.id, player_id=player.id, created_at=now
        )
        for player in players
    )
    entry = _new_entry(tournament, [player.id for player in players], now)
    if seeded:
        entry.seed = max(seeds, default=0) + 1
    tournament.updated_at = now
    return entry
