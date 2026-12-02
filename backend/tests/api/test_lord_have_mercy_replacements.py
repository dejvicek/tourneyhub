"""Replacements in a Lord have mercy knockout through the API (#63, #119).

A player who left is disabled through the participants route; the organizer's
rounds view lists the players to replace and the candidates, the organizer
picks the replacements in the draw, which stores them and marks them on the
sides, deleting the round undoes them, and a replaced player keeps the worst
place their spot could still finish (FR-044, FR-049, BR-147 to BR-149,
BR-151, BR-153 to BR-155).

The `knockout` fixture has 4 pairs without a third-place match: round 1 is the
semifinals, and their losers are the candidates for the final (BR-148).
"""

from collections.abc import Callable
from typing import Any
from uuid import UUID, uuid7

import pytest
from fastapi.testclient import TestClient

from tourneyhub.db.models.leagues import League, Player
from tourneyhub.engine.tournaments import MonsterKnockoutMode

type Json = dict[str, Any]
type Pick = tuple[str, str]
"""A pick as (player who comes in, player who left)."""

MODE = MonsterKnockoutMode.LORD_HAVE_MERCY.value

MONSTER_DYP: Json = {
    "name": "Monster night",
    "date": "2026-11-12",
    "type": "monster_dyp",
    "group_phase": "monster_dyp",
    "round_robin_legs": None,
    "sit_out_points": 1,
    "group_match_format": "bo1",
    "knockout_match_format": None,
    "final_match_format": None,
    "third_place_match": None,
    "goals_per_game": 10,
    "field_count": 2,
}


def _t_url(league_id: UUID, tournament_id: str, rest: str = "") -> str:
    return f"/api/v1/leagues/{league_id}/tournaments/{tournament_id}{rest}"


def _public(league: League, tournament_id: str, rest: str = "") -> str:
    return f"/api/v1/public/{league.share_token}/tournaments/{tournament_id}{rest}"


def _win(side: str, score: tuple[int, int] = (10, 5)) -> Json:
    """A BO1 result with a score, which a Monster DYP requires (BR-092)."""
    winner, loser = score
    scores = (winner, loser) if side == "side_1" else (loser, winner)
    return {
        "walkover_winner": None,
        "games": [{"winner": side, "score_1": scores[0], "score_2": scores[1]}],
    }


@pytest.fixture
def league(make_league: Callable[..., League]) -> League:
    return make_league()


@pytest.fixture
def headers(
    league: League, auth_header: Callable[..., dict[str, str]]
) -> dict[str, str]:
    return auth_header(league.owner_user_id)


class Knockout:
    """A Lord have mercy knockout of every player, its round 1 played, side 1 winning."""

    def __init__(
        self,
        client: TestClient,
        league: League,
        headers: dict[str, str],
        players: list[Player],
        *,
        qualifiers: int | None = None,
        third_place_match: bool = False,
    ) -> None:
        self.qualifiers = len(players) if qualifiers is None else qualifiers
        self.third_place_match = third_place_match
        self.client = client
        self.league = league
        self.headers = headers
        self.id = ""
        self.id = self._start_monster([str(player.id) for player in players])
        self._start_knockout()
        for match in self.view()["rounds"][0]["matches"]:
            self.result(match["match_id"], _win("side_1"))

    def url(self, rest: str = "") -> str:
        return _t_url(self.league.id, self.id, rest)

    def get(self, rest: str) -> Json:
        response = self.client.get(self.url(rest), headers=self.headers)
        assert response.status_code == 200, response.text
        body: Json = response.json()
        return body

    def _start_monster(self, players: list[str]) -> str:
        created = self.client.post(
            f"/api/v1/leagues/{self.league.id}/tournaments",
            json={"id": str(uuid7()), **MONSTER_DYP},
            headers=self.headers,
        )
        assert created.status_code == 201, created.text
        self.id = created.json()["tournament_id"]
        picked = self.client.put(
            self.url("/setup/players"),
            json={"player_ids": players},
            headers=self.headers,
        )
        assert picked.status_code == 200, picked.text
        preview = self.get("/setup/preview")
        started = self.client.post(
            self.url("/start"),
            json={
                "expected_draw_counter": preview["draw_counter"],
                "expected_seed_order": preview["seed_order"],
            },
            headers=self.headers,
        )
        assert started.status_code == 200, started.text
        [round_] = started.json()["rounds"]
        for index, match in enumerate(round_["matches"]):
            self.result(match["id"], _win("side_1", (10, 1 + index)))
        return str(self.id)

    def _start_knockout(self) -> None:
        tournament = self.get("")
        shown = self.get(
            f"/knockout/preview?qualifiers={self.qualifiers}"
            f"&third_place_match={str(self.third_place_match).lower()}&mode={MODE}"
        )
        response = self.client.put(
            self.url("/knockout"),
            json={
                "expected_current_phase_id": tournament["current_phase_id"],
                "expected_qualifier_ids": [
                    m["entry_id"] for e in shown["entries"] for m in e["members"]
                ],
                "expected_draw_counter": shown["draw_counter"],
                "qualifiers": self.qualifiers,
                "third_place_match": self.third_place_match,
                "match_format": "bo1",
                "final_match_format": None,
                "mode": MODE,
            },
            headers=self.headers,
        )
        assert response.status_code == 200, response.text

    def result(self, match_id: str, body: Json) -> None:
        response = self.client.put(
            self.url(f"/matches/{match_id}/result"), json=body, headers=self.headers
        )
        assert response.status_code == 200, response.text

    def view(self) -> Json:
        return self.get("/knockout/rounds")

    def players(self) -> list[Json]:
        players: list[Json] = self.view()["players"]
        return players

    def player(self, player_id: str) -> Json:
        return next(p for p in self.players() if p["player_id"] == player_id)

    def set_disabled(self, player_id: str, *, disabled: bool) -> None:
        response = self.client.put(
            self.url(f"/entries/{self.player(player_id)['entry_id']}/disabled"),
            json={"disabled": disabled},
            headers=self.headers,
        )
        assert response.status_code == 200, response.text

    def post_draw(self, round_no: int, picks: list[Pick]) -> tuple[int, Json]:
        response = self.client.post(
            self.url("/knockout/rounds"),
            json={
                "expected_round_no": round_no,
                "replacements": [
                    {"player_id": came_in, "replaced_player_id": left}
                    for came_in, left in picks
                ],
            },
            headers=self.headers,
        )
        body: Json = response.json()
        return response.status_code, body

    def draw(self, round_no: int, picks: list[Pick] | None = None) -> Json:
        status, body = self.post_draw(round_no, picks or [])
        assert status == 201, body
        return body

    def entry_of(self) -> dict[str, str]:
        return {p["player_id"]: p["entry_id"] for p in self.players()}

    def delete_round(self, round_no: int) -> None:
        round_id = self.view()["rounds"][round_no - 1]["round_id"]
        response = self.client.delete(
            self.url(f"/knockout/rounds/{round_id}"), headers=self.headers
        )
        assert response.status_code == 204, response.text


@pytest.fixture
def knockout(
    client: TestClient,
    league: League,
    headers: dict[str, str],
    make_player: Callable[..., Player],
) -> Knockout:
    players = [make_player(league=league, name=f"P{n}") for n in range(1, 9)]
    return Knockout(client, league, headers, players)


@pytest.fixture
def quarterfinals(
    client: TestClient,
    league: League,
    headers: dict[str, str],
    make_player: Callable[..., Player],
) -> Knockout:
    """16 players in 8 pairs with a third-place match, the quarterfinals played."""
    players = [make_player(league=league, name=f"P{n}") for n in range(1, 17)]
    return Knockout(client, league, headers, players, third_place_match=True)


@pytest.fixture
def with_non_qualifiers(
    client: TestClient,
    league: League,
    headers: dict[str, str],
    make_player: Callable[..., Player],
) -> Knockout:
    """12 players, 8 of them in 4 pairs without a third-place match, round 1 played."""
    players = [make_player(league=league, name=f"P{n}") for n in range(1, 13)]
    return Knockout(client, league, headers, players, qualifiers=8)


def _with_status(knockout: Knockout, status: str) -> list[str]:
    """The players of that status, best group-phase standing first."""
    return [p["player_id"] for p in knockout.players() if p["status"] == status]


def _group_places(knockout: Knockout) -> dict[str, int]:
    """Each player's place in the group-phase standings, shared by ties."""
    player_of = {p["entry_id"]: p["player_id"] for p in knockout.players()}
    return {
        player_of[row["entry_id"]]: row["place"]
        for row in knockout.get("/play")["standings"]
    }


def _final(view: Json) -> Json:
    final: Json = view["rounds"][1]["matches"][0]
    return final


def _marks(match: Json) -> list[list[Json]]:
    return [side["replacements"] for side in match["sides"]]


def _players(match: Json) -> set[str]:
    return {p for side in match["sides"] for p in side["player_ids"]}


def _play_round(knockout: Knockout, round_no: int) -> None:
    """Side 1 wins every match of a drawn round."""
    for match in knockout.view()["rounds"][round_no - 1]["matches"]:
        knockout.result(match["match_id"], _win("side_1"))


def _side_of(match: Json, player_id: str) -> str:
    """The side of `match` that `player_id` plays on, as a result names it."""
    first, _ = match["sides"]
    return "side_1" if player_id in first["player_ids"] else "side_2"


def _non_decreasing(values: list[int]) -> bool:
    return values == sorted(values)


def test_fr049_br148_the_preview_lists_the_leavers_and_the_candidates(
    with_non_qualifiers: Knockout,
) -> None:
    knockout = with_non_qualifiers
    leaving = _with_status(knockout, "still_in")[0]
    losers = _with_status(knockout, "knocked_out")
    outside = _with_status(knockout, "not_qualified")
    knockout.set_disabled(leaving, disabled=True)

    view = knockout.view()

    assert view["next_draw"]["players_to_replace"] == [leaving]
    candidates = view["next_draw"]["candidate_ids"]
    # The players knocked out first, then the ones who did not qualify, each
    # part by group-phase place; a tie there goes to the lot (BR-074), which
    # the engine's tests pin.
    assert (len(losers), len(outside)) == (4, 4)
    assert set(candidates[:4]) == set(losers)
    assert set(candidates[4:]) == set(outside)
    place = _group_places(knockout)
    assert _non_decreasing([place[p] for p in candidates[:4]])
    assert _non_decreasing([place[p] for p in candidates[4:]])
    assert view["left_player_ids"] == [leaving]
    assert knockout.player(leaving) | {"entry_id": None} == {
        "player_id": leaving,
        "entry_id": None,
        "status": "still_in",
        "is_disabled": True,
    }


def test_fr049_the_players_and_their_status(knockout: Knockout) -> None:
    players = knockout.players()

    assert len(players) == 8
    assert (
        sorted(p["status"] for p in players) == ["knocked_out"] * 4 + ["still_in"] * 4
    )
    assert not any(p["is_disabled"] for p in players)
    next_draw = knockout.view()["next_draw"]
    assert next_draw["players_to_replace"] == []
    assert set(next_draw["candidate_ids"]) == set(_with_status(knockout, "knocked_out"))


def test_fr049_br148_a_disabled_player_is_not_a_candidate(
    with_non_qualifiers: Knockout,
) -> None:
    knockout = with_non_qualifiers
    gone_home = [
        *_with_status(knockout, "knocked_out")[:1],
        *_with_status(knockout, "not_qualified")[:1],
    ]
    for player_id in gone_home:
        knockout.set_disabled(player_id, disabled=True)

    view = knockout.view()

    assert view["next_draw"]["players_to_replace"] == []
    assert not set(gone_home) & set(view["next_draw"]["candidate_ids"])
    assert len(view["next_draw"]["candidate_ids"]) == 6


def test_br149_without_a_pick_the_player_who_left_stays_in_the_draw(
    knockout: Knockout,
) -> None:
    leaving = _with_status(knockout, "still_in")[0]
    knockout.set_disabled(leaving, disabled=True)

    drawn = knockout.draw(2)

    final = _final(drawn)
    assert leaving in _players(final)
    assert _marks(final) == [[], []]
    assert drawn["left_player_ids"] == [leaving]
    assert [side["left_player_ids"] for side in final["sides"]] in (
        [[leaving], []],
        [[], [leaving]],
    )
    # Their pair loses by walkover, which the organizer records (BR-149).
    other = "side_2" if _side_of(final, leaving) == "side_1" else "side_1"
    knockout.result(final["match_id"], {"walkover_winner": other, "games": []})
    assert knockout.get("")["state"] == "finished"


def test_br148_br155_the_draw_brings_the_pick_in_and_marks_it(
    knockout: Knockout,
) -> None:
    leaving = _with_status(knockout, "still_in")[0]
    knockout.set_disabled(leaving, disabled=True)
    # Any candidate will do, not only the first in the list (BR-148).
    came_in = knockout.view()["next_draw"]["candidate_ids"][-1]

    drawn = knockout.draw(2, [(came_in, leaving)])

    final = _final(drawn)
    assert came_in in _players(final)
    assert leaving not in _players(final)
    assert sorted(_marks(final), key=len) == [
        [],
        [{"player_id": came_in, "replaced_player_id": leaving}],
    ]
    assert drawn["next_draw"] is None
    assert drawn["left_player_ids"] == []
    assert knockout.player(leaving)["status"] == "replaced"
    assert knockout.player(came_in)["status"] == "still_in"


def test_br148_a_player_who_did_not_qualify_can_come_in(
    with_non_qualifiers: Knockout,
) -> None:
    knockout = with_non_qualifiers
    leaving = _with_status(knockout, "still_in")[0]
    came_in = _with_status(knockout, "not_qualified")[0]
    knockout.set_disabled(leaving, disabled=True)

    final = _final(knockout.draw(2, [(came_in, leaving)]))

    assert came_in in _players(final)
    assert knockout.player(came_in)["status"] == "still_in"
    knockout.result(final["match_id"], _win(_side_of(final, came_in)))
    places = knockout.get("/places")["rows"]
    entry_of = knockout.entry_of()
    row = next(r for r in places if r["entry_id"] == entry_of[came_in])
    assert (row["place"], row["reason"]["kind"]) == (1, "won_final")
    assert row["reason"]["came_in_for_entry_id"] == entry_of[leaving]


@pytest.mark.parametrize(
    "case",
    ["replacement_given_twice", "replaced_player_not_left", "not_a_replacement"],
)
def test_fr049_br148_br153_a_refused_pick_is_422_and_draws_nothing(
    knockout: Knockout, case: str
) -> None:
    leaving, staying, *_ = _with_status(knockout, "still_in")
    knockout.set_disabled(leaving, disabled=True)
    first, second, *_ = knockout.view()["next_draw"]["candidate_ids"]
    picks, code, at_fault = {
        # The player who left is replaced twice.
        "replacement_given_twice": (
            [(first, leaving), (second, leaving)],
            "replacement_given_twice",
            [leaving],
        ),
        # A player still in who has not left cannot be replaced.
        "replaced_player_not_left": (
            [(first, staying)],
            "replaced_player_not_left",
            [staying],
        ),
        # A player still in cannot come in.
        "not_a_replacement": (
            [(staying, leaving)],
            "not_a_replacement_candidate",
            [staying],
        ),
    }[case]

    status, body = knockout.post_draw(2, picks)

    assert (status, body) == (422, {"code": code, "detail": {"player_ids": at_fault}})
    assert len(knockout.view()["rounds"]) == 1


def test_br153_re_enabling_a_replaced_player_changes_nothing(
    knockout: Knockout,
) -> None:
    leaving = _with_status(knockout, "still_in")[0]
    knockout.set_disabled(leaving, disabled=True)
    came_in = knockout.view()["next_draw"]["candidate_ids"][0]
    drawn = knockout.draw(2, [(came_in, leaving)])

    knockout.set_disabled(leaving, disabled=False)

    view = knockout.view()
    assert _final(view)["sides"] == _final(drawn)["sides"]
    assert knockout.player(leaving) | {"entry_id": None} == {
        "player_id": leaving,
        "entry_id": None,
        "status": "replaced",
        "is_disabled": False,
    }


def test_br154_deleting_the_round_undoes_the_replacement(knockout: Knockout) -> None:
    leaving = _with_status(knockout, "still_in")[0]
    knockout.set_disabled(leaving, disabled=True)
    came_in = knockout.view()["next_draw"]["candidate_ids"][0]
    knockout.draw(2, [(came_in, leaving)])
    knockout.set_disabled(leaving, disabled=False)

    knockout.delete_round(2)

    assert knockout.view()["next_draw"]["players_to_replace"] == []
    assert knockout.player(leaving)["status"] == "still_in"
    assert knockout.player(came_in)["status"] == "knocked_out"
    final = _final(knockout.draw(2))
    assert leaving in _players(final)
    assert _marks(final) == [[], []]


def test_br154_a_player_still_disabled_can_be_replaced_again(
    knockout: Knockout,
) -> None:
    leaving = _with_status(knockout, "still_in")[0]
    knockout.set_disabled(leaving, disabled=True)
    came_in = knockout.view()["next_draw"]["candidate_ids"][0]
    first = _final(knockout.draw(2, [(came_in, leaving)]))

    knockout.delete_round(2)

    assert knockout.view()["next_draw"]["players_to_replace"] == [leaving]
    assert came_in in knockout.view()["next_draw"]["candidate_ids"]
    again = _final(knockout.draw(2, [(came_in, leaving)]))
    # The same players give the same pairs (BR-156).
    assert again["sides"] == first["sides"]
    assert leaving not in _players(again)


def test_br151_br113_the_worked_case_a_semifinal_winner_leaves_before_the_final(
    quarterfinals: Knockout, client: TestClient, league: League
) -> None:
    knockout = quarterfinals
    knockout.draw(2)
    _play_round(knockout, 2)
    leaving = next(
        p
        for m in knockout.view()["rounds"][1]["matches"]
        for p in m["sides"][0]["player_ids"]
    )
    knockout.set_disabled(leaving, disabled=True)
    came_in = knockout.view()["next_draw"]["candidate_ids"][0]
    assert knockout.player(came_in)["status"] == "knocked_out"  # a quarterfinal loser

    final, third = knockout.draw(3, [(came_in, leaving)])["rounds"][2]["matches"]
    knockout.result(final["match_id"], _win(_side_of(final, came_in)))
    knockout.result(third["match_id"], _win("side_1"))

    places = knockout.get("/places")["rows"]
    entry_of = knockout.entry_of()
    by_entry = {row["entry_id"]: row for row in places}
    kept = by_entry[entry_of[leaving]]
    replacement = by_entry[entry_of[came_in]]
    # A semifinal winner who leaves before the final keeps 2nd with 8; the
    # kept place is not shared, so the final's losers earn 8 too (BR-151).
    assert (kept["place"], kept["points_per_player"]) == (2, 8)
    assert kept["reason"] | {"group_place": None, "partner_entry_id": None} == {
        "kind": "replaced",
        "round": "final",
        "score": None,
        "opponent_entry_id": None,
        "group_place": None,
        "group_format": "monster_dyp",
        "partner_entry_id": None,
        "replaced_by_entry_id": entry_of[came_in],
        "came_in_for_entry_id": None,
    }
    assert [r["points_per_player"] for r in places if r["place"] == 2] == [8, 8, 8]
    # The replacement wins the final: their own 1 for the shared 5th, plus
    # 10 - 8 = 2 for what the spot gained (BR-111, BR-151).
    assert (replacement["place"], replacement["points_per_player"]) == (1, 3)
    assert replacement["reason"]["kind"] == "won_final"
    assert replacement["reason"]["came_in_for_entry_id"] == entry_of[leaving]
    assert replacement["reason"]["replaced_by_entry_id"] is None
    assert sorted(row["place"] for row in places) == (
        [1] * 2 + [2] * 3 + [3] * 2 + [4] * 2 + [5] * 7
    )
    # The replacement counts as a tournament winner; the kept 2nd does not
    # (BR-113, BR-020).
    season = knockout.get("")["season_id"]
    standings = knockout.client.get(
        f"/api/v1/leagues/{knockout.league.id}/seasons/{season}/standings",
        headers=knockout.headers,
    )
    assert standings.status_code == 200, standings.text
    row_of = {row["player_id"]: row for row in standings.json()}
    assert (row_of[came_in]["points"], row_of[came_in]["tournament_wins"]) == (3, 1)
    assert (row_of[leaving]["points"], row_of[leaving]["tournament_wins"]) == (8, 0)
    # Viewers see the same places and links (FR-070).
    public = client.get(_public(league, knockout.id, "/places"))
    assert public.status_code == 200, public.text
    shown = {row["entry_id"]: row for row in public.json()["rows"]}
    assert (
        shown[entry_of[leaving]]["reason"]["replaced_by_entry_id"]
        == (entry_of[came_in])
    )
    assert (
        shown[entry_of[came_in]]["reason"]["came_in_for_entry_id"]
        == (entry_of[leaving])
    )


def test_br151_br111_the_replacement_who_loses_the_final_earns_only_their_own(
    knockout: Knockout,
) -> None:
    leaving = _with_status(knockout, "still_in")[0]
    [semifinal_partner] = [
        p
        for m in knockout.view()["rounds"][0]["matches"]
        for side in m["sides"]
        if leaving in side["player_ids"]
        for p in side["player_ids"]
        if p != leaving
    ]
    knockout.set_disabled(leaving, disabled=True)
    came_in = knockout.view()["next_draw"]["candidate_ids"][0]
    final = _final(knockout.draw(2, [(came_in, leaving)]))
    loser = _side_of(final, came_in)

    knockout.result(
        final["match_id"], _win("side_2" if loser == "side_1" else "side_1")
    )

    assert knockout.get("")["state"] == "finished"
    assert knockout.view()["next_draw"] is None
    rows = knockout.get("/places")["rows"]
    entry_of = knockout.entry_of()
    by_entry = {row["entry_id"]: row for row in rows}
    kept = by_entry[entry_of[leaving]]
    assert (kept["place"], kept["points_per_player"]) == (2, 8)
    assert kept["reason"]["partner_entry_id"] == entry_of[semifinal_partner]
    # Their own 5 for the shared 3rd of 4 pairs, plus 8 - 8 = 0 (BR-151).
    replacement = by_entry[entry_of[came_in]]
    assert (replacement["place"], replacement["points_per_player"]) == (2, 5)
    assert replacement["reason"]["kind"] == "lost_final"
    assert sorted(row["place"] for row in rows) == [1, 1, 2, 2, 2, 3, 3, 3]


def test_br148_br151_a_semifinal_loser_is_replaced_in_the_third_place_match(
    quarterfinals: Knockout,
) -> None:
    knockout = quarterfinals
    quarterfinal_losers = {
        p
        for m in knockout.view()["rounds"][0]["matches"]
        for p in m["sides"][1]["player_ids"]
    }
    knockout.draw(2)
    _play_round(knockout, 2)
    semifinal_losers = [
        p
        for m in knockout.view()["rounds"][1]["matches"]
        for p in m["sides"][1]["player_ids"]
    ]
    leaving = semifinal_losers[0]
    knockout.set_disabled(leaving, disabled=True)
    next_draw = knockout.view()["next_draw"]
    came_in = next_draw["candidate_ids"][0]

    drawn = knockout.draw(3, [(came_in, leaving)])

    assert next_draw["players_to_replace"] == [leaving]
    # The semifinal losers are still in, so they are not candidates (BR-147).
    assert set(next_draw["candidate_ids"]) == quarterfinal_losers
    final, third = drawn["rounds"][2]["matches"]
    assert (final["kind"], third["kind"]) == ("standard", "third_place")
    assert came_in not in _players(final)
    assert _players(third) == set(semifinal_losers) - {leaving} | {came_in}
    assert sorted(_marks(third), key=len) == [
        [],
        [{"player_id": came_in, "replaced_player_id": leaving}],
    ]
    assert _marks(final) == [[], []]
    _play_round(knockout, 3)
    places = knockout.get("/places")
    entry_of = knockout.entry_of()
    row = next(r for r in places["rows"] if r["entry_id"] == entry_of[leaving])
    # Left before the third-place match: keeps 4th (BR-151), named by the
    # round the replacement was drawn into, the final's.
    assert (row["place"], row["points_per_player"]) == (4, 4)
    assert row["reason"]["kind"] == "replaced"
    assert row["reason"]["round"] == "final"
    assert row["reason"]["replaced_by_entry_id"] == entry_of[came_in]
    assert (
        sorted(r["place"] for r in places["rows"])
        == [1] * 2 + [2] * 2 + [3] * 2 + [4] * 3 + [5] * 7
    )


def test_br148_br149_variant_3_too_few_candidates_through_the_api(
    knockout: Knockout,
) -> None:
    place = _group_places(knockout)
    winners = _with_status(knockout, "still_in")
    losers = _with_status(knockout, "knocked_out")
    # Two winners with different group places; at most two players share one.
    better = min(winners, key=lambda p: place[p])
    worse = next(p for p in winners if place[p] > place[better])
    available = losers[0]
    for player_id in [better, worse, *losers[1:]]:
        knockout.set_disabled(player_id, disabled=True)

    next_draw = knockout.view()["next_draw"]
    drawn = knockout.draw(2, [(available, worse)])

    assert next_draw == {
        "players_to_replace": [better, worse],
        "candidate_ids": [available],
    }
    final = _final(drawn)
    assert _players(final) == set(winners) - {worse} | {available}
    assert sorted(_marks(final), key=len) == [
        [],
        [{"player_id": available, "replaced_player_id": worse}],
    ]
    assert drawn["left_player_ids"] == [better]


def test_br155_the_share_link_marks_the_replacement(
    knockout: Knockout, client: TestClient, league: League
) -> None:
    leaving = _with_status(knockout, "still_in")[0]
    knockout.set_disabled(leaving, disabled=True)
    came_in = knockout.view()["next_draw"]["candidate_ids"][0]
    drawn = knockout.draw(2, [(came_in, leaving)])

    response = client.get(_public(league, knockout.id, "/knockout/rounds"))

    assert response.status_code == 200, response.text
    shown: Json = response.json()
    assert _marks(_final(shown)) == _marks(_final(drawn))
    assert "next_draw" not in shown
    assert "players" not in shown
