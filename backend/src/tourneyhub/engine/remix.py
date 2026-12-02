"""The Lord have mercy re-mix: later rounds, replacements, the lock, places.

In a Lord have mercy knockout (BR-084) the pairs change every round. Round 1
is drawn when the knockout starts (`monster_dyp.select_monster_knockout`);
every later round is drawn here, once the round before is complete, from the
players who went through (BR-140, BR-141). A disabled player who is still in
has left. The organizer picks who comes in for them (BR-148, FR-049):
`players_to_replace` and `replacement_candidates` list the choice,
`check_picks` refuses a wrong pick, and `draw_next_round` puts each pick in
place of the player who left. A player who left without a pick stays in the
draw (BR-149). Places are per player: a player who was replaced keeps the
worst place their spot could still finish, and each replacement earns what
the spot gained on top (BR-145, BR-151).

BR-140 to BR-149, BR-151 to BR-157, FR-037, FR-049.
"""

from collections import Counter, defaultdict
from collections.abc import Callable, Iterable, Sequence
from dataclasses import dataclass
from typing import Literal

from tourneyhub.engine.errors import (
    NotAReplacementCandidateError,
    ReplacedPlayerNotLeftError,
    ReplacementGivenTwiceError,
)
from tourneyhub.engine.ids import EntryId, PlayerId, ensure_distinct
from tourneyhub.engine.knockout import (
    MatchKey,
    bracket_size,
    minimum_qualifiers,
    seed_slots,
)
from tourneyhub.engine.lots import order_by_lot
from tourneyhub.engine.monster_dyp import Team
from tourneyhub.engine.places import PlacingEntry
from tourneyhub.engine.season_points import PlayerPoints, shared_place_points
from tourneyhub.engine.tournaments import MonsterKnockoutMode, Outcome

THIRD_PLACE_PURPOSE = f"{MonsterKnockoutMode.LORD_HAVE_MERCY.value}:third-place"
"""The lot of the third-place match's draw (BR-144, BR-156, ADR-010).

It is its own lot, so the final and the third-place match, drawn together,
do not share one. It holds no draw counter: the same four semifinal losers
always give the same pairs.
"""


REPLACEMENT_PURPOSE = f"{MonsterKnockoutMode.LORD_HAVE_MERCY.value}:replacement"
"""The lot of the replacements' ties (BR-148, BR-074, ADR-010).

It orders the candidates level on the round they were knocked out in and on
their group-phase standing, and the players who left level on their
standing. It holds no draw counter and no round, so the same knockout and
the same disabled players always give the same lists (BR-156).
"""


def remix_purpose(round_no: int) -> str:
    """Name the lot of round `round_no`'s draw, `lord_have_mercy:round-<r>` (BR-156).

    The purpose holds no draw counter, so drawing a round again from the same
    players gives the same pairs and matches (BR-146). Round 1's lot,
    `lord_have_mercy:<draw counter>` (BR-084), never has this form.

    Raises:
        ValueError: `round_no` is below 2; round 1 is drawn when the knockout
            starts.
    """
    if round_no < 2:  # noqa: PLR2004
        msg = f"round {round_no} is not a re-mixed round"
        raise ValueError(msg)
    return f"{MonsterKnockoutMode.LORD_HAVE_MERCY.value}:round-{round_no}"


@dataclass(frozen=True, slots=True, kw_only=True)
class Replacement:
    """A player who came into a draw in place of a player who left (BR-148).

    Attributes:
        player_id: The replacement, a player who was knocked out or did not
            qualify for the knockout.
        replaced_player_id: The player who left and was replaced.
    """

    player_id: PlayerId
    replaced_player_id: PlayerId


@dataclass(frozen=True, slots=True, kw_only=True)
class RemixMatch:
    """A stored match of a Lord have mercy knockout.

    Attributes:
        key: Where the match sits: its round, position, and whether it is the
            third-place match.
        side_1: The pair on side 1, or None for a bye (round 1 only, BR-041).
        side_2: The pair on side 2, the same.
        outcome: The stored result, None without one; a bye has none.
        replacements: The match's players who came in as replacements, and
            for whom (BR-148, BR-155), by the replacement's id; never in
            round 1 (BR-152).
    """

    key: MatchKey
    side_1: Team | None
    side_2: Team | None
    outcome: Outcome | None = None
    replacements: tuple[Replacement, ...] = ()

    @property
    def has_bye(self) -> bool:
        """A side is a bye, so the match is not played (BR-041)."""
        return self.side_1 is None or self.side_2 is None

    @property
    def is_decided(self) -> bool:
        """The match has a result, or a bye: who goes through is known."""
        return self.has_bye or self.outcome is not None

    @property
    def players(self) -> tuple[PlayerId, ...]:
        """The match's players, side 1 first."""
        return tuple(
            player_id
            for side in (self.side_1, self.side_2)
            if side is not None
            for player_id in side
        )

    @property
    def winner(self) -> Team | None:
        """The pair that went through: the result's winner or the pair against a bye."""
        if self.side_1 is None or self.side_2 is None:
            return self.side_2 if self.side_1 is None else self.side_1
        if self.outcome is None:
            return None
        return self.side_1 if self.outcome is Outcome.SIDE_1 else self.side_2

    @property
    def loser(self) -> Team | None:
        """The pair that lost the result; None for a bye or without a result."""
        if self.has_bye or self.outcome is None:
            return None
        return self.side_2 if self.outcome is Outcome.SIDE_1 else self.side_1


@dataclass(frozen=True, slots=True, kw_only=True)
class RemixState:
    """A checked Lord have mercy knockout as it stands (BR-140 to BR-147).

    Build it with `remix_state`, which checks the stored matches.

    Attributes:
        size: The bracket's size: twice the round-1 matches, a power of two.
        third_place_match: The knockout has a third-place match (BR-044).
        rounds: The drawn rounds, round 1 first; each in schedule order, the
            standard matches by position and the third-place match after the
            final (BR-130).
    """

    size: int
    third_place_match: bool
    rounds: tuple[tuple[RemixMatch, ...], ...]

    @property
    def round_count(self) -> int:
        """The bracket's number of rounds; the last holds the final."""
        return self.size.bit_length() - 1

    @property
    def rounds_drawn(self) -> int:
        """How many rounds are drawn: 1 once the knockout has started."""
        return len(self.rounds)

    @property
    def matches(self) -> tuple[RemixMatch, ...]:
        """Every drawn match in schedule order (BR-130)."""
        return tuple(match for round_ in self.rounds for match in round_)

    @property
    def newest_round(self) -> tuple[RemixMatch, ...]:
        """The matches of the newest round, the final's with the third-place match."""
        return self.rounds[-1]

    @property
    def players(self) -> frozenset[PlayerId]:
        """The knockout's qualifiers: the players of round 1."""
        return frozenset(
            player_id for match in self.rounds[0] for player_id in match.players
        )

    @property
    def knockout_players(self) -> frozenset[PlayerId]:
        """Everyone who played in the knockout: round 1's players and every replacement.

        A replacement can be a player who did not qualify (BR-148).
        """
        return frozenset(
            player_id for match in self.matches for player_id in match.players
        )

    @property
    def is_complete(self) -> bool:
        """The knockout is over (FR-037).

        The final's round is drawn, the final has a result and, with a
        third-place match, that match too. Later rounds do not exist until
        they are drawn, so a result for every existing match is not enough.
        """
        return self.rounds_drawn == self.round_count and all(
            match.outcome is not None for match in self.newest_round
        )

    @property
    def can_draw_next(self) -> bool:
        """The organizer can draw the next round (BR-140).

        Every match of the newest round has a result, byes aside, and the
        newest round is not the final's.
        """
        return self.rounds_drawn < self.round_count and all(
            match.is_decided for match in self.newest_round
        )

    @property
    def going_through(self) -> frozenset[PlayerId]:
        """The players who went through from the newest round so far (BR-141).

        The players of its winning pairs and, in round 1, of the pairs with a
        bye. A match without a result adds nobody yet; the third-place match
        leads nowhere and adds nobody.
        """
        return _going_through(self.newest_round)

    @property
    def semifinal_losers(self) -> frozenset[PlayerId]:
        """The players of the pairs that lost a semifinal so far (BR-144).

        Empty while the semifinals are not drawn, and in a knockout of 2
        pairs, which has none.
        """
        semifinal = self.round_count - 1
        if not 1 <= semifinal <= self.rounds_drawn:
            return frozenset()
        return _losers(self.rounds[semifinal - 1])

    @property
    def replaced(self) -> frozenset[PlayerId]:
        """The players a replacement was drawn in place of (BR-148, BR-153)."""
        return frozenset(
            replacement.replaced_player_id
            for match in self.matches
            for replacement in match.replacements
        )

    @property
    def still_in(self) -> frozenset[PlayerId]:
        """The players still in the knockout (BR-147).

        A player is still in when their latest pair won its match or had a
        bye, or its match has no result yet. With a third-place match, the
        semifinal losers are also still in until that match has a result. A
        player who was replaced is not still in, whatever their pair did
        (BR-153). Every other player of the knockout is knocked out.

        A pair that won the final or the third-place match also "won its
        match" and so counts as still in; nothing is drawn after those
        matches, so this decides nothing.
        """
        latest = _last_matches(self.matches)
        waiting = (
            self.semifinal_losers
            if self.third_place_match and self.rounds_drawn < self.round_count
            else frozenset()
        )
        return (
            frozenset(
                player_id
                for player_id, match in latest.items()
                if match.outcome is None
                or player_id in (match.winner or ())
                or player_id in waiting
            )
            - self.replaced
        )

    @property
    def knocked_out(self) -> frozenset[PlayerId]:
        """The players who played in the knockout, are knocked out and were never replaced.

        A replacement who lost a match after coming in is knocked out again
        (BR-147); a player who was replaced is neither still in nor here
        (BR-153). The players who did not qualify are not here, though they
        can be picked too (`replacement_candidates`, BR-148).
        """
        return self.knockout_players - self.still_in - self.replaced

    @property
    def next_pools(self) -> tuple[frozenset[PlayerId], frozenset[PlayerId]]:
        """The players of the next draw before replacements (BR-141, BR-144, BR-156).

        The players going through, and the semifinal losers for the
        third-place match when the next round is the final's; the second
        set is empty otherwise.
        """
        third = (
            self.semifinal_losers
            if self.third_place_match and self.rounds_drawn + 1 == self.round_count
            else frozenset()
        )
        return self.going_through, third

    def match(self, key: MatchKey) -> RemixMatch:
        """The drawn match at `key`.

        Raises:
            ValueError: No drawn match has that key.
        """
        for match in self.matches:
            if match.key == key:
                return match
        msg = f"match {key} is not drawn"
        raise ValueError(msg)


def _going_through(round_: Iterable[RemixMatch]) -> frozenset[PlayerId]:
    return frozenset(
        player_id
        for match in round_
        if not match.key.is_third_place and match.winner is not None
        for player_id in match.winner
    )


def _losers(round_: Iterable[RemixMatch]) -> frozenset[PlayerId]:
    return frozenset(
        player_id
        for match in round_
        if match.loser is not None
        for player_id in match.loser
    )


def _last_matches(matches: Iterable[RemixMatch]) -> dict[PlayerId, RemixMatch]:
    """Each player's latest match; `matches` are in schedule order."""
    latest: dict[PlayerId, RemixMatch] = {}
    for match in matches:
        for player_id in match.players:
            latest[player_id] = match
    return latest


def remix_state(
    matches: Iterable[RemixMatch], *, third_place_match: bool
) -> RemixState:
    """Check the stored matches of a Lord have mercy knockout (BR-140 to BR-144).

    Round 1 is the bracket drawn when the knockout started: n matches at
    positions 1 to n, n a power of two, with byes only there (BR-041). Round
    r has `size >> r` standard matches, and the final's round also holds the
    third-place match when the knockout has one (BR-144). Each later round
    must be drawn from the players who went through (BR-141), with each
    replacement in place of the player who left (BR-148, BR-156), and only
    once the round before is complete (BR-140).

    Args:
        matches: Every stored match of the knockout, in any order.
        third_place_match: The knockout has a third-place match (BR-044).

    Raises:
        ValueError: A caller bug: a match is given twice, has two byes, a bye
            after round 1, a result on a bye, a draw (BR-043), or a pair that
            is not two different players; round 1's positions are not 1 to n
            for a power of two; too few pairs (2, or 4 with a third-place
            match, BR-080); rounds that are not contiguous or have the wrong
            number of matches; a player twice in one round; a round drawn
            before the round before is complete, or not from the players who
            went through; a third-place match outside the final's round,
            against the flag, missing, or not between the semifinal losers;
            a round 1 larger than its pairs need (#96); a replacement in
            round 1 or on a match they do not play; a replacement who was
            still in or already replaced at the draw, a replaced player
            outside their match's pool, or a player coming in or replaced
            twice in one round (BR-148, BR-153).
    """
    matches = tuple(matches)
    repeated = [
        key for key, count in Counter(m.key for m in matches).items() if count > 1
    ]
    if repeated:
        msg = f"matches given twice: {sorted(repeated)}"
        raise ValueError(msg)
    for match in matches:
        _check_match(match)

    by_round: defaultdict[int, list[RemixMatch]] = defaultdict(list)
    for match in matches:
        by_round[match.key.round_no].append(match)
    first = sorted(by_round[1], key=lambda match: match.key.position)
    if [match.key for match in first] != [
        MatchKey(round_no=1, is_third_place=False, position=position)
        for position in range(1, len(first) + 1)
    ]:
        msg = "round 1's positions are not 1 to n"
        raise ValueError(msg)
    size = 2 * len(first)
    seed_slots(size)  # raises unless a power of two
    pairs = sum(match.side_1 is not None for match in first) + sum(
        match.side_2 is not None for match in first
    )
    if pairs < minimum_qualifiers(third_place_match=third_place_match):
        msg = f"{pairs} pairs are too few for this knockout"
        raise ValueError(msg)
    if size != bracket_size(pairs):
        msg = f"{pairs} pairs need a bracket of {bracket_size(pairs)}, not {size}"
        raise ValueError(msg)
    round_count = size.bit_length() - 1
    if (
        sorted(by_round) != list(range(1, len(by_round) + 1))
        or len(by_round) > round_count
    ):
        msg = f"the rounds {sorted(by_round)} are not 1 to at most {round_count}"
        raise ValueError(msg)

    rounds: list[tuple[RemixMatch, ...]] = []
    for round_no in range(1, len(by_round) + 1):
        round_ = _check_round(
            by_round[round_no],
            round_no=round_no,
            before=RemixState(
                size=size, third_place_match=third_place_match, rounds=tuple(rounds)
            ),
        )
        rounds.append(round_)
    return RemixState(
        size=size, third_place_match=third_place_match, rounds=tuple(rounds)
    )


def _check_match(match: RemixMatch) -> None:
    if match.side_1 is None and match.side_2 is None:
        msg = f"match {match.key} has two byes"
        raise ValueError(msg)
    if match.has_bye:
        if match.key.round_no != 1:
            msg = f"match {match.key} has a bye after round 1"
            raise ValueError(msg)
        if match.outcome is not None:
            msg = f"match {match.key} has a bye and a result"
            raise ValueError(msg)
    if match.outcome is Outcome.DRAW:
        msg = f"match {match.key} is a draw, which a knockout has not (BR-043)"
        raise ValueError(msg)
    for side in (match.side_1, match.side_2):
        if side is not None and side[0] == side[1]:
            msg = f"match {match.key} has a pair that is not two different players"
            raise ValueError(msg)
    if match.replacements and match.key.round_no == 1:
        msg = f"match {match.key} has a replacement in round 1 (BR-152)"
        raise ValueError(msg)
    if any(r.player_id not in match.players for r in match.replacements):
        msg = f"match {match.key} marks a replacement who does not play in it"
        raise ValueError(msg)


def _check_round(
    matches: Sequence[RemixMatch], *, round_no: int, before: RemixState
) -> tuple[RemixMatch, ...]:
    """Check one round against the rounds before and return it in schedule order.

    `before` holds the rounds already checked, none for round 1.
    """
    size = before.size
    round_count = before.round_count
    standard = sorted(
        (match for match in matches if not match.key.is_third_place),
        key=lambda match: match.key.position,
    )
    third = [match for match in matches if match.key.is_third_place]
    if [match.key.position for match in standard] != list(
        range(1, (size >> round_no) + 1)
    ):
        msg = f"round {round_no} does not have its {size >> round_no} matches"
        raise ValueError(msg)
    stray = [
        match.key
        for match in third
        if match.key != MatchKey(round_no=round_count, is_third_place=True, position=1)
    ]
    if stray:
        msg = f"the third-place matches {stray} are not in the final's round"
        raise ValueError(msg)
    ensure_distinct(player_id for match in matches for player_id in match.players)
    if round_count == round_no and bool(third) != before.third_place_match:
        msg = "the third-place match does not match the knockout's setting"
        raise ValueError(msg)
    if round_no > 1:
        if not all(match.is_decided for match in before.newest_round):
            msg = f"round {round_no} is drawn before round {round_no - 1} is complete"
            raise ValueError(msg)
        _check_replacements(matches, before=before)
        going_through, semifinal_losers = before.next_pools
        if _players_after(standard) != going_through:
            msg = f"round {round_no} is not drawn from the players who went through"
            raise ValueError(msg)
        if third and _players_after(third) != semifinal_losers:
            msg = "the third-place match is not between the semifinal losers"
            raise ValueError(msg)
    return (*standard, *third)


def _check_replacements(matches: Sequence[RemixMatch], *, before: RemixState) -> None:
    """Check a later round's replacements against the rounds before (BR-148, BR-153).

    Each replacement was neither still in nor replaced when the round was
    drawn: a player knocked out, a replacement knocked out since, or a
    player who did not qualify, whom the knockout does not know (BR-148).
    Each replaced player was in the pool of their match: the players going
    through for a standard match, the semifinal losers for the third-place
    match. Nobody comes in or is replaced twice in a round.
    """
    _check_draw_replacements(
        [r for match in matches for r in match.replacements], before=before
    )
    going_through, semifinal_losers = before.next_pools
    for match in matches:
        pool = semifinal_losers if match.key.is_third_place else going_through
        outside = {r.replaced_player_id for r in match.replacements} - pool
        if outside:
            msg = (
                f"match {match.key} replaces {sorted(outside)}, who are not in its pool"
            )
            raise ValueError(msg)


def _players_after(matches: Iterable[RemixMatch]) -> frozenset[PlayerId]:
    """The players of `matches`, each replacement swapped back for the player they replaced.

    Equal to a pool exactly when the matches were drawn from it (BR-156).
    """
    swapped_back: set[PlayerId] = set()
    for match in matches:
        came_in = {r.player_id: r.replaced_player_id for r in match.replacements}
        swapped_back.update(came_in.get(p, p) for p in match.players)
    return frozenset(swapped_back)


def _draw(
    players: Iterable[PlayerId], *, rng_seed: bytes, purpose: str
) -> list[tuple[Team, Team]]:
    """Pair the players in lot order and place the pairs: 1+2 v 3+4, ... (BR-141)."""
    ordered = order_by_lot(sorted(players), rng_seed=rng_seed, purpose=purpose)
    teams = [(ordered[i], ordered[i + 1]) for i in range(0, len(ordered), 2)]
    return [(teams[i], teams[i + 1]) for i in range(0, len(teams), 2)]


def _check_draw_replacements(
    replacements: Sequence[Replacement], *, before: RemixState
) -> None:
    """Check one draw's replacements against the knockout before it (BR-148, BR-153).

    Nobody comes in or is replaced twice, and nobody comes in who is still
    in or was replaced.
    """
    ensure_distinct(r.player_id for r in replacements)
    ensure_distinct(r.replaced_player_id for r in replacements)
    not_free = {r.player_id for r in replacements} & (before.still_in | before.replaced)
    if not_free:
        msg = f"replacements {sorted(not_free)} were still in or replaced at the draw"
        raise ValueError(msg)


def _require_next_draw(state: RemixState) -> None:
    if not state.can_draw_next:
        msg = "the next round cannot be drawn"
        raise ValueError(msg)


def _ranks(standing: Iterable[Iterable[PlayerId]]) -> dict[PlayerId, int]:
    """Each player's tie group in the group-phase standing, 0 for the best."""
    return {
        player_id: index for index, group in enumerate(standing) for player_id in group
    }


def _by_standing(
    players: Iterable[PlayerId], *, rank: dict[PlayerId, int], rng_seed: bytes
) -> tuple[PlayerId, ...]:
    """Players by group-phase standing, ties by the lot (BR-148, BR-074).

    A player missing from the standing ranks after every player in it.
    """
    ordered = order_by_lot(
        sorted(players), rng_seed=rng_seed, purpose=REPLACEMENT_PURPOSE
    )
    return tuple(sorted(ordered, key=lambda player_id: rank.get(player_id, len(rank))))


def _free(
    state: RemixState, *, players: Iterable[PlayerId], disabled: Iterable[PlayerId]
) -> frozenset[PlayerId]:
    """The players who can come in: not still in, not replaced, not disabled (BR-148)."""
    return frozenset(players) - state.still_in - state.replaced - frozenset(disabled)


def players_to_replace(
    state: RemixState,
    *,
    disabled: Iterable[PlayerId],
    standing: Iterable[Iterable[PlayerId]],
    rng_seed: bytes,
) -> tuple[PlayerId, ...]:
    """The players who left and can be replaced in the next draw (BR-147, BR-148).

    These are the disabled players of the next draw's pools (`next_pools`):
    the players going through and, when the next round is the final's with a
    third-place match, the semifinal losers, whose replacement comes into
    the third-place match. Best group-phase standing first, ties by the lot
    `REPLACEMENT_PURPOSE` (BR-074). Each one the organizer does not pick a
    replacement for stays in the draw (BR-149).

    Args:
        state: The knockout as it stands.
        disabled: The players whose main entry is disabled now (FR-044);
            others outside the next draw's pools are ignored.
        standing: The group phase's tie groups of players, best first.
        rng_seed: The tournament's seed (ADR-010).

    Raises:
        ValueError: The next round cannot be drawn (`can_draw_next`).
    """
    _require_next_draw(state)
    going_through, semifinal_losers = state.next_pools
    return _by_standing(
        (going_through | semifinal_losers) & frozenset(disabled),
        rank=_ranks(standing),
        rng_seed=rng_seed,
    )


def replacement_candidates(
    state: RemixState,
    *,
    players: Iterable[PlayerId],
    disabled: Iterable[PlayerId],
    standing: Iterable[Iterable[PlayerId]],
    rng_seed: bytes,
) -> tuple[PlayerId, ...]:
    """The players the organizer can pick as replacements in the next draw (BR-148).

    The tournament's players who are not still in (BR-147), not disabled and
    never replaced (BR-153): the players knocked out, a replacement knocked
    out again since coming in, and the players who did not qualify. The
    semifinal losers waiting for the third-place match are still in, so they
    are not here.

    The order is for the organizer's list: first the players who played in
    the knockout, the ones whose last match was in a later round first, then
    the players who did not qualify; each part by group-phase standing, ties
    by the lot `REPLACEMENT_PURPOSE` (BR-074). The same state always gives the
    same list (BR-156, ADR-010).

    Args:
        state: The knockout as it stands.
        players: Every player of the tournament, by their main entry.
        disabled: The players whose main entry is disabled now (FR-044).
        standing: The group phase's tie groups of players, best first.
        rng_seed: The tournament's seed (ADR-010).

    Raises:
        ValueError: The next round cannot be drawn (`can_draw_next`).
    """
    _require_next_draw(state)
    pool = _free(state, players=players, disabled=disabled)
    last_round = {
        player_id: match.key.round_no
        for player_id, match in _last_matches(state.matches).items()
    }
    return tuple(
        sorted(
            _by_standing(pool, rank=_ranks(standing), rng_seed=rng_seed),
            key=lambda player_id: -last_round.get(player_id, 0),
        )
    )


def check_picks(
    state: RemixState,
    replacements: Iterable[Replacement],
    *,
    players: Iterable[PlayerId],
    disabled: Iterable[PlayerId],
) -> None:
    """Refuse the organizer's picks for the next draw unless each is allowed (FR-049).

    Each pick names a player who left (`players_to_replace`) and a player who
    can come in (`replacement_candidates`); nobody is picked or replaced
    twice (BR-147, BR-148, BR-153). Players who left without a pick stay in
    the draw (BR-149), so any subset of them can be replaced.

    Args:
        state: The knockout as it stands.
        replacements: The organizer's picks.
        players: Every player of the tournament, by their main entry.
        disabled: The players whose main entry is disabled now (FR-044).

    Raises:
        ReplacementGivenTwiceError: A player is picked twice, replaced twice,
            or both picked and replaced.
        ReplacedPlayerNotLeftError: A replaced player is not in the next
            draw's pools or is not disabled.
        NotAReplacementCandidateError: A picked player is still in, disabled,
            was replaced, or is not a player of the tournament.
        ValueError: The next round cannot be drawn (`can_draw_next`).
    """
    _require_next_draw(state)
    picks = tuple(replacements)
    given = Counter(
        player_id for r in picks for player_id in {r.player_id, r.replaced_player_id}
    )
    twice = sorted(player_id for player_id, count in given.items() if count > 1)
    if twice:
        raise ReplacementGivenTwiceError(player_ids=tuple(twice))
    disabled = frozenset(disabled)
    going_through, semifinal_losers = state.next_pools
    leaving = (going_through | semifinal_losers) & disabled
    not_left = sorted(
        r.replaced_player_id for r in picks if r.replaced_player_id not in leaving
    )
    if not_left:
        raise ReplacedPlayerNotLeftError(player_ids=tuple(not_left))
    candidates = _free(state, players=players, disabled=disabled)
    not_candidates = sorted(r.player_id for r in picks if r.player_id not in candidates)
    if not_candidates:
        raise NotAReplacementCandidateError(player_ids=tuple(not_candidates))


def draw_next_round(
    state: RemixState,
    *,
    rng_seed: bytes,
    replacements: Iterable[Replacement] = (),
) -> tuple[RemixMatch, ...]:
    """Draw the next round of a Lord have mercy knockout (BR-141 to BR-144, BR-148, BR-156).

    The pool is the players who went through (`RemixState.going_through`),
    with each of the organizer's picks in place of the player who left
    (BR-148); a player who left without a pick stays in it (BR-149). It is
    ordered by the lot `remix_purpose(r)`: players 1 and 2 form the first
    pair, 3 and 4 the second, and so on, and pairs 1 and 2 play the round's
    first match (pair 1 on side 1), pairs 3 and 4 the second, and so on.
    Partners from earlier rounds are not avoided (BR-143). The final is
    re-mixed too (BR-142). With a third-place match, the final's round also
    gets that match: the four semifinal losers, with their replacements,
    ordered by the lot `THIRD_PLACE_PURPOSE`, 1 and 2 against 3 and 4
    (BR-144). Neither lot holds a draw counter, so the same players always
    give the same matches (BR-146, BR-156). Each drawn match lists its
    replacements (BR-155).

    The organizer's rules for the picks are `check_picks`; this function
    only refuses picks the stored rounds could not hold.

    Args:
        state: The knockout as it stands.
        rng_seed: The tournament's seed (ADR-010).
        replacements: The organizer's picks (FR-049).

    Returns:
        The new round's matches without results, in schedule order.

    Raises:
        ValueError: A caller bug: the next round cannot be drawn
            (`can_draw_next`), a player is picked or replaced twice, a
            replaced player is not in the next draw's pools, or a picked
            player is still in or was replaced.
    """
    _require_next_draw(state)
    picks = tuple(replacements)
    _check_draw_replacements(picks, before=state)
    going_through, semifinal_losers = state.next_pools
    outside = {r.replaced_player_id for r in picks} - going_through - semifinal_losers
    if outside:
        msg = f"replaced players {sorted(outside)} are not in the next draw"
        raise ValueError(msg)
    came_in = {r.replaced_player_id: r for r in picks}
    round_no = state.rounds_drawn + 1

    def drawn(
        pool: frozenset[PlayerId], *, purpose: str, third: bool
    ) -> list[RemixMatch]:
        players = [came_in[p].player_id if p in came_in else p for p in pool]
        return [
            RemixMatch(
                key=MatchKey(
                    round_no=round_no, is_third_place=third, position=index + 1
                ),
                side_1=side_1,
                side_2=side_2,
                replacements=tuple(
                    sorted(
                        (r for r in picks if r.player_id in (*side_1, *side_2)),
                        key=lambda r: r.player_id,
                    )
                ),
            )
            for index, (side_1, side_2) in enumerate(
                _draw(players, rng_seed=rng_seed, purpose=purpose)
            )
        ]

    matches = drawn(going_through, purpose=remix_purpose(round_no), third=False)
    if semifinal_losers:
        matches += drawn(semifinal_losers, purpose=THIRD_PLACE_PURPOSE, third=True)
    return tuple(matches)


def allows_result(state: RemixState, key: MatchKey, outcome: Outcome | None) -> bool:
    """Whether a match may take `outcome`; None clears its result (BR-146).

    In the newest round any result can be entered, changed or cleared; the
    final and the third-place match count as one round. Drawing a round locks
    the winners of the round before: there a result can be corrected only
    with the same winner, never cleared and never given to the other pair.

    Raises:
        ValueError: A caller bug: `key` is not a drawn match, the match has a
            bye, or `outcome` is a draw (BR-043).
    """
    match = state.match(key)
    if match.has_bye:
        msg = f"match {key} has a bye and takes no result"
        raise ValueError(msg)
    if outcome is Outcome.DRAW:
        msg = f"match {key} cannot be a draw (BR-043)"
        raise ValueError(msg)
    if key.round_no == state.rounds_drawn:
        return True
    return outcome is match.outcome


def players_who_left(
    state: RemixState, disabled: Iterable[PlayerId]
) -> frozenset[PlayerId]:
    """The players who have left and are still in (BR-147, BR-149, BR-155).

    A disabled player who is still in has left. Once the round they play is
    drawn they stay in it, and their pair loses by walkover, which the
    organizer records (BR-149, BR-152); both pairs of a match can have one
    (BR-157). Before the next draw they are replaced, or stay in the draw
    when the organizer picks nobody (`draw_next_round`, BR-148, BR-149). Disabled
    players outside the knockout, knocked out or replaced are ignored.
    """
    return state.still_in & frozenset(disabled)


@dataclass(frozen=True, slots=True, kw_only=True)
class PointsTerm:
    """A place's points per player, added or taken away (BR-111, BR-151).

    Places do not depend on the season's points table, so a player's points
    are kept as terms and summed with the table (`terms_points`).

    Attributes:
        place: The place.
        entry_count: The units sharing it: knockout pairs and entries that
            did not qualify (BR-104). A kept place adds none (BR-151).
        sign: 1 to add the place's points, -1 to take them away.
        qualified: False for the place of a player who did not qualify,
            worth 0 (BR-110).
    """

    place: int
    entry_count: int
    sign: Literal[1, -1] = 1
    qualified: bool = True

    def points(self, table: Sequence[int]) -> int:
        """The term's points with `table`: the place's shared points, signed."""
        return self.sign * shared_place_points(
            place=self.place,
            entry_count=self.entry_count,
            table=table,
            qualified=self.qualified,
        )


def terms_points(terms: Iterable[PointsTerm], table: Sequence[int]) -> int:
    """Sum `terms` with the season's placement points table (BR-110, BR-111)."""
    return sum(term.points(table) for term in terms)


@dataclass(frozen=True, slots=True, kw_only=True)
class RemixPlace:
    """One player's final place after a Lord have mercy knockout (BR-145, BR-151).

    A player has one stint for their own place, as a qualifier or as a
    player who did not qualify, and one more each time they came in as a
    replacement; the row holds the place of the last.

    Attributes:
        entry_id: The player's own entry.
        player_id: The player.
        place: 1 for the winners; players of a pair, and pairs or entries
            sharing a place, have the same number (BR-104). For a player who
            was replaced, the kept place (BR-151), which may equal a place
            others finish at without counting as shared.
        partner_id: The partner of the player's last knockout match; None for
            a player who never played one.
        terms: The player's points as terms (`terms_points`).
        own_terms: The terms of the stints before the last: the points the
            player held when picked as a replacement; empty for a player who
            never came in (BR-151).
        came_in_for: The player the last stint replaced, if it was a
            replacement's (BR-148).
        replaced_by: The player who came in for this one, whose place is
            therefore a kept place (BR-151).
        replaced_in_round: The round that replacement was drawn into; the
            kept place is the place of the pairs losing it.
    """

    entry_id: EntryId
    player_id: PlayerId
    place: int
    partner_id: PlayerId | None
    terms: tuple[PointsTerm, ...]
    own_terms: tuple[PointsTerm, ...] = ()
    came_in_for: PlayerId | None = None
    replaced_by: PlayerId | None = None
    replaced_in_round: int | None = None

    @property
    def is_kept(self) -> bool:
        """The place is a kept place: the player left and was replaced (BR-151)."""
        return self.replaced_by is not None

    @property
    def qualified(self) -> bool:
        """False when the row's place is one of a player who did not qualify.

        Such a place earns 0 (BR-110); a player who did not qualify and came
        in as a replacement holds the spot's place instead.
        """
        return self.terms[len(self.own_terms)].qualified


THIRD_PLACE_LOSERS = 4
"""The place of the third-place match's losers (BR-102)."""

FINAL_LOSERS = 2
"""The place of the final's losers (BR-102)."""


@dataclass(frozen=True, slots=True, kw_only=True)
class _Unit:
    """A pair as it played its last match, placed as if it were an entry (BR-145)."""

    key: MatchKey
    team: Team


@dataclass(frozen=True, slots=True, kw_only=True)
class _Stint:
    """Part of one player's run: their own, or one as a replacement (BR-151).

    `came_in` is the replacement that started it and `came_in_at` its match,
    both None for the player's own. `last` is its last match, None for the
    own stint of a player who did not qualify.
    """

    came_in: Replacement | None
    came_in_at: MatchKey | None
    last: RemixMatch | None


def place_remix_players(
    state: RemixState,
    *,
    entries: Iterable[PlacingEntry],
    standing: Iterable[Iterable[EntryId]] = (),
) -> tuple[RemixPlace, ...]:
    """Place every player after a Lord have mercy knockout (BR-100, BR-102 to BR-104, BR-145, BR-151).

    The units that are numbered are the knockout's pairs as they played
    their last match, placed as if they were entries (BR-102): the final's
    winners 1st and losers 2nd; with a third-place match its winners 3rd and
    losers 4th; the pairs losing the same earlier round share a place, the
    semifinal losers 3rd without a third-place match. The players who did
    not qualify follow in `standing` order, numbered after the knockout
    pairs, each counting as one, tie groups sharing a place (BR-103). Places
    count units, not players: after 4 knockout pairs the best non-qualifier
    is 5th.

    Each player has stints (`_stints`): their own, and one each time they
    came in as a replacement. A stint ends at its last match's unit, or, for
    a player who left and was replaced, at the kept place: the place of the
    pairs that lose the round the replacement was drawn into, 4th for the
    third-place match (BR-151). A kept place adds no unit (BR-151). The
    player's place is that of their last stint, and their points are its
    terms: a player's own stint earns its place's points, a replacement's
    stint the points its place is worth more than the kept place of the
    player it replaced. A spot's points are so split along its players and
    never paid twice. A player who did not qualify keeps their place but
    earns 0 for it (BR-110), so as a replacement brings no points of their
    own (BR-151).

    Rows are best place first. Within a place, the pairs by their players'
    group-phase places (`_unit_order`, #94), each pair's players better
    first, then the players keeping that place (BR-151) by standing; players
    who did not qualify by seed, seedless last, then entry id (BR-104).

    Args:
        state: A complete knockout.
        entries: One single-player entry per player of the tournament.
        standing: The group phase's tie groups of entries, best first.

    Returns:
        One row per player, best place first.

    Raises:
        ValueError: A caller bug: the knockout is not complete, an entry is
            given twice or has not exactly one player, a player has two
            entries, a knockout player has no entry, an entry in `standing`
            is unknown, a replacement who did not qualify is not in it, or a
            player would be placed twice or not at all.
    """
    if not state.is_complete:
        msg = "the knockout is not complete"
        raise ValueError(msg)
    by_player, groups = _checked_entries(state, entries, standing)
    rank = {
        entry.entry_id: index for index, group in enumerate(groups) for entry in group
    }

    def player_order(player_id: PlayerId) -> tuple[int, bool, int, int]:
        entry = by_player[player_id]
        return (rank.get(entry.entry_id, len(groups)), *_order(entry))

    numbering = _numbering(state, groups)
    unplaced = (
        by_player.keys() - state.knockout_players - numbering.qualifier_place.keys()
    )
    if unplaced:
        msg = f"players {sorted(unplaced)} are left without a place"
        raise ValueError(msg)
    outside = state.knockout_players - state.players - numbering.qualifier_place.keys()
    if outside:
        msg = f"replacements {sorted(outside)} who did not qualify are not in the standing"
        raise ValueError(msg)
    replaced_at = {
        r.replaced_player_id: (match.key, r)
        for match in state.matches
        for r in match.replacements
    }
    partners = _partners(state)
    rows = {
        player_id: _row(
            state,
            numbering,
            entry,
            left=replaced_at.get(player_id),
            partner_id=partners.get(player_id),
        )
        for player_id, entry in by_player.items()
    }
    return _ordered(rows, numbering, player_order=player_order)


def _checked_entries(
    state: RemixState,
    entries: Iterable[PlacingEntry],
    standing: Iterable[Iterable[EntryId]],
) -> tuple[dict[PlayerId, PlacingEntry], list[tuple[PlacingEntry, ...]]]:
    """Check the entries and the standing; return the entries by player and the groups."""
    entries = tuple(entries)
    ensure_distinct(entry.entry_id for entry in entries)
    if any(len(entry.player_ids) != 1 for entry in entries):
        msg = "a Lord have mercy entry is not a single player"
        raise ValueError(msg)
    ensure_distinct(entry.player_ids[0] for entry in entries)
    by_entry = {entry.entry_id: entry for entry in entries}
    groups = [tuple(group) for group in standing]
    ensure_distinct(entry_id for group in groups for entry_id in group)
    unknown = [
        entry_id for group in groups for entry_id in group if entry_id not in by_entry
    ]
    if unknown:
        msg = f"entries {unknown} in the standing are not among the entries"
        raise ValueError(msg)
    by_player = {entry.player_ids[0]: entry for entry in entries}
    missing = state.knockout_players - by_player.keys()
    if missing:
        msg = f"knockout players {sorted(missing)} have no entry"
        raise ValueError(msg)
    return by_player, [
        tuple(by_entry[entry_id] for entry_id in group) for group in groups
    ]


@dataclass(frozen=True, slots=True, kw_only=True)
class _Numbering:
    """The places of the units (BR-102 to BR-104, BR-145).

    Attributes:
        state: The knockout.
        blocks: The knockout's units sharing each place, best place first.
        unit_place: The place of each knockout player's unit, by its match.
        qualifier_groups: The entries that did not qualify sharing each place.
        qualifier_place: The place of each player who did not qualify.
        shared: The number of units at each place.
    """

    state: RemixState
    blocks: tuple[tuple[int, tuple[_Unit, ...]], ...]
    unit_place: frozendict[tuple[MatchKey, PlayerId], int]
    qualifier_groups: tuple[tuple[int, tuple[PlacingEntry, ...]], ...]
    qualifier_place: frozendict[PlayerId, int]
    shared: frozendict[int, int]

    def term(
        self, place: int, sign: Literal[1, -1] = 1, *, qualified: bool = True
    ) -> PointsTerm:
        """A place's points as a term, with the units sharing it."""
        return PointsTerm(
            place=place,
            entry_count=self.shared[place],
            sign=sign,
            qualified=qualified,
        )

    def kept_place(self, key: MatchKey) -> int:
        """The place a player keeps whose replacement was drawn into `key` (BR-151).

        The place of the pairs losing that round: 4th for the third-place
        match and, with one, the semifinals; 2nd for the final.
        """
        state = self.state
        if key.is_third_place or (
            state.third_place_match and key.round_no == state.round_count - 1
        ):
            return THIRD_PLACE_LOSERS
        if key.round_no == state.round_count:
            return FINAL_LOSERS
        return next(
            place
            for place, block in self.blocks
            if block[0].key.round_no == key.round_no
        )


def _numbering(
    state: RemixState, groups: Sequence[Sequence[PlacingEntry]]
) -> _Numbering:
    """Number the units: the knockout pairs, then the entries that did not qualify."""
    unit_place: dict[tuple[MatchKey, PlayerId], int] = {}
    shared: dict[int, int] = {}
    blocks: list[tuple[int, tuple[_Unit, ...]]] = []
    place = 1
    for block in _unit_blocks(state):
        for unit in block:
            for player_id in unit.team:
                unit_place[unit.key, player_id] = place
        shared[place] = len(block)
        blocks.append((place, tuple(block)))
        place += len(block)
    qualifier_place: dict[PlayerId, int] = {}
    qualifier_groups: list[tuple[int, tuple[PlacingEntry, ...]]] = []
    for group in groups:
        # 129: a player who did not qualify keeps their unit here even after
        # coming in as a replacement, and nobody below moves up (option A).
        rest = tuple(
            sorted(
                (entry for entry in group if entry.player_ids[0] not in state.players),
                key=_order,
            )
        )
        for entry in rest:
            qualifier_place[entry.player_ids[0]] = place
        if rest:
            shared[place] = len(rest)
            qualifier_groups.append((place, rest))
        place += len(rest)
    return _Numbering(
        state=state,
        blocks=tuple(blocks),
        unit_place=frozendict(unit_place),
        qualifier_groups=tuple(qualifier_groups),
        qualifier_place=frozendict(qualifier_place),
        shared=frozendict(shared),
    )


def _row(
    state: RemixState,
    numbering: _Numbering,
    entry: PlacingEntry,
    *,
    left: tuple[MatchKey, Replacement] | None,
    partner_id: PlayerId | None,
) -> RemixPlace:
    """One player's place and points from their stints (BR-145, BR-151)."""
    player_id = entry.player_ids[0]
    stints = _stints(state, player_id)
    terms: list[tuple[PointsTerm, ...]] = []
    for stint in stints:
        qualified = True
        if stint is stints[-1] and left is not None:
            end = numbering.kept_place(left[0])
        elif stint.last is None:
            # BR-110: a player who did not qualify keeps the place but earns
            # 0, so brings no points of their own as a replacement (BR-151).
            end = numbering.qualifier_place[player_id]
            qualified = False
        else:
            # 129: a player who left and got no replacement ends here with
            # their pair, like anyone else (option A).
            end = numbering.unit_place[stint.last.key, player_id]
        terms.append(
            (numbering.term(end, qualified=qualified),)
            if stint.came_in_at is None
            else (
                numbering.term(end),
                numbering.term(numbering.kept_place(stint.came_in_at), -1),
            )
        )
    came_in = stints[-1].came_in
    return RemixPlace(
        entry_id=entry.entry_id,
        player_id=player_id,
        place=terms[-1][0].place,
        partner_id=partner_id,
        terms=tuple(term for stint_terms in terms for term in stint_terms),
        own_terms=tuple(term for stint_terms in terms[:-1] for term in stint_terms),
        came_in_for=None if came_in is None else came_in.replaced_player_id,
        replaced_by=None if left is None else left[1].player_id,
        replaced_in_round=None if left is None else left[0].round_no,
    )


def _order(entry: PlacingEntry) -> tuple[bool, int, int]:
    """Order entries sharing a place: by seed, seedless last, then by id (BR-104)."""
    seed = entry.seed
    return (seed is None, 0 if seed is None else seed, entry.entry_id.int)


def _unit_blocks(state: RemixState) -> list[list[_Unit]]:
    """The knockout's units by their last match, sharing a place, best first (BR-102, BR-145).

    Each unit is a pair as it played its last match; nobody is moved into a
    pair they did not play in (BR-151).
    """
    # The final, then the third-place match: each has a winner and a loser.
    blocks = [
        [_Unit(key=match.key, team=team)]
        for match in state.newest_round
        for team in (match.winner, match.loser)
        if team is not None
    ]
    # With a third-place match, the semifinal losers are placed by it.
    earlier = state.rounds[: -2 if state.third_place_match else -1]
    blocks.extend(
        [
            _Unit(key=match.key, team=match.loser)
            for match in round_
            if match.loser is not None
        ]
        for round_ in reversed(earlier)
    )
    return blocks


def _stints(state: RemixState, player_id: PlayerId) -> list[_Stint]:
    """A player's stints in round order: their own, then one per time they came in (BR-151).

    A stint holds the player's matches from its first round to the round
    before the next stint's. A player who did not qualify plays no match in
    their own stint.
    """
    played = [match for match in state.matches if player_id in match.players]
    starts: list[tuple[Replacement | None, MatchKey | None]] = [(None, None)]
    starts.extend(
        (r, match.key)
        for match in played
        for r in match.replacements
        if r.player_id == player_id
    )
    bounds = [key.round_no for _, key in starts[1:] if key is not None]
    stints: list[_Stint] = []
    for index, (came_in, key) in enumerate(starts):
        first = 1 if key is None else key.round_no
        end = bounds[index] if index < len(bounds) else state.round_count + 1
        matches = [m for m in played if first <= m.key.round_no < end]
        stints.append(
            _Stint(
                came_in=came_in, came_in_at=key, last=matches[-1] if matches else None
            )
        )
    return stints


def _partners(state: RemixState) -> dict[PlayerId, PlayerId]:
    """Each knockout player's partner in their last match (BR-145)."""
    partners: dict[PlayerId, PlayerId] = {}
    for player_id, match in _last_matches(state.matches).items():
        for side in (match.side_1, match.side_2):
            if side is not None and player_id in side:
                partners[player_id] = side[1] if side[0] == player_id else side[0]
    return partners


def _unit_order(
    unit: _Unit, player_order: Callable[[PlayerId], tuple[int, bool, int, int]]
) -> tuple[tuple[int, bool, int, int], tuple[int, bool, int, int], int]:
    """Order the pairs sharing a place (BR-145, #94).

    By the better group-phase place of the pair's two players, then the
    other player's, then the position of the match; both players as they
    played, even one who has a later stint elsewhere. #94: this is the one
    place to change.
    """
    first, second = sorted(map(player_order, unit.team))
    return first, second, unit.key.position


def _ordered(
    rows: dict[PlayerId, RemixPlace],
    numbering: _Numbering,
    *,
    player_order: Callable[[PlayerId], tuple[int, bool, int, int]],
) -> tuple[RemixPlace, ...]:
    """The rows best place first, in the order of `place_remix_players` (BR-104, BR-145).

    A player's row is listed with the unit of their last stint: a player has
    at most one unit at a place, so it is the one at their row's place.
    """
    kept: defaultdict[int, list[PlayerId]] = defaultdict(list)
    for row in rows.values():
        if row.is_kept:
            kept[row.place].append(row.player_id)
    ordered: list[RemixPlace] = []
    for place, block in numbering.blocks:
        for unit in sorted(block, key=lambda unit: _unit_order(unit, player_order)):
            ordered.extend(
                rows[player_id]
                for player_id in sorted(unit.team, key=player_order)
                if rows[player_id].place == place and not rows[player_id].is_kept
            )
        ordered.extend(rows[p] for p in sorted(kept[place], key=player_order))
    for place, group in numbering.qualifier_groups:
        ordered.extend(
            rows[entry.player_ids[0]]
            for entry in group
            if rows[entry.player_ids[0]].place == place
        )
    return tuple(ordered)


def remix_season_points(
    places: Iterable[RemixPlace], table: Sequence[int]
) -> tuple[PlayerPoints, ...]:
    """Compute the placement points after a Lord have mercy knockout (BR-110, BR-111, BR-151).

    Each player's points are the sum of their row's terms with `table`
    (`terms_points`): the shared points of their place, and for a
    replacement only what the spot gained on top of the kept place of the
    player they replaced. With the default table and 4 pairs without a
    third-place match, the four semifinal losers get (6 + 4) / 2 = 5 each.
    A replacement who wins the final is placed 1st, so counts as a winner
    (BR-113, BR-020); a kept place is never 1st.

    Returns:
        One `PlayerPoints` per player, with the player's own entry, best
        place first and by player id within a place.

    Raises:
        ValueError: A caller bug: a player is given twice.
    """
    rows = tuple(places)
    ensure_distinct(row.player_id for row in rows)
    return tuple(
        sorted(
            (
                PlayerPoints(
                    player_id=row.player_id,
                    entry_id=row.entry_id,
                    place=row.place,
                    points=terms_points(row.terms, table),
                )
                for row in rows
            ),
            key=lambda row: (row.place, row.player_id.int),
        )
    )
