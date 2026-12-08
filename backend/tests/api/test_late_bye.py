"""A late entry takes a bye of a knockout without a group phase (BR-045, FR-047).

A knockout after a group phase takes none; `test_late_entries.py` covers it
(`test_br045_br086_…`).
"""

from collections.abc import Callable
from typing import Any
from uuid import UUID, uuid7

import pytest
from fastapi.testclient import TestClient

from tourneyhub.db.models.leagues import League, Player

type Json = dict[str, Any]
type Key = tuple[int, str, int]

KNOCKOUT: Json = {
    "name": "Thursday",
    "date": "2026-11-12",
    "type": "singles",
    "group_phase": "none",
    "round_robin_legs": None,
    "sit_out_points": None,
    "group_match_format": None,
    "knockout_match_format": "bo1",
    "final_match_format": None,
    "third_place_match": False,
    "goals_per_game": 10,
    "field_count": 2,
}


def win(side: str) -> Json:
    scores = (10, 5) if side == "side_1" else (5, 10)
    return {
        "walkover_winner": None,
        "games": [{"winner": side, "score_1": scores[0], "score_2": scores[1]}],
    }


def _url(league_id: UUID, rest: str = "") -> str:
    return f"/api/v1/leagues/{league_id}{rest}"


def _t_url(league_id: UUID, tournament_id: str, rest: str = "") -> str:
    return _url(league_id, f"/tournaments/{tournament_id}{rest}")


def by_key(bracket: Json) -> dict[Key, Json]:
    return {
        (m["round_no"], m["kind"], m["position"]): m
        for round_ in bracket["rounds"]
        for m in round_["matches"]
    }


def seeds(match: Json) -> list[int | None]:
    return [side["seed"] for side in match["sides"]]


@pytest.fixture
def league(make_league: Callable[..., League]) -> League:
    return make_league()


@pytest.fixture
def league_id(league: League) -> UUID:
    return league.id


@pytest.fixture
def headers(
    league: League, auth_header: Callable[..., dict[str, str]]
) -> dict[str, str]:
    return auth_header(league.owner_user_id)


@pytest.fixture
def players(league: League, make_player: Callable[..., Player]) -> list[str]:
    return [str(make_player(league=league, name=f"P{n:02}").id) for n in range(1, 15)]


@pytest.fixture
def read(
    client: TestClient, league_id: UUID, headers: dict[str, str]
) -> Callable[..., Json]:
    def read(tournament_id: str, rest: str = "") -> Json:
        response = client.get(_t_url(league_id, tournament_id, rest), headers=headers)
        assert response.status_code == 200, response.text
        result: Json = response.json()
        return result

    return read


@pytest.fixture
def started(
    client: TestClient, league_id: UUID, headers: dict[str, str], players: list[str]
) -> Callable[..., Json]:
    """A started knockout-only tournament of the first `count` players."""

    def started(count: int, **values: object) -> Json:
        body = {"id": str(uuid7()), **KNOCKOUT, **values}
        created = client.post(
            _url(league_id, "/tournaments"), json=body, headers=headers
        )
        assert created.status_code == 201, created.text
        tournament_id = created.json()["tournament_id"]
        setup = client.put(
            _t_url(league_id, tournament_id, "/setup/players"),
            json={"player_ids": players[:count]},
            headers=headers,
        )
        assert setup.status_code == 200, setup.text
        if body["type"] == "doubles":
            setup = client.put(
                _t_url(league_id, tournament_id, "/setup/pairs"),
                json={"pairs": [players[n : n + 2] for n in range(0, count - 1, 2)]},
                headers=headers,
            )
            assert setup.status_code == 200, setup.text
        entries = sorted(setup.json()["entries"], key=lambda e: e["seed"] or 0)
        response = client.post(
            _t_url(league_id, tournament_id, "/start"),
            json={
                "expected_draw_counter": setup.json()["draw_counter"],
                "expected_seed_order": [e["id"] for e in entries],
            },
            headers=headers,
        )
        assert response.status_code == 200, response.text
        result: Json = response.json()
        return result

    return started


@pytest.fixture
def late(
    client: TestClient, league_id: UUID, headers: dict[str, str]
) -> Callable[..., tuple[int, Json]]:
    def late(
        tournament_id: str, player_ids: list[str], from_round_no: int = 1
    ) -> tuple[int, Json]:
        response = client.post(
            _t_url(league_id, tournament_id, "/entries"),
            json={"entries": [player_ids], "from_round_no": from_round_no},
            headers=headers,
        )
        if response.status_code != 201:
            error: Json = response.json()
            return response.status_code, error
        [participant] = response.json()
        return response.status_code, participant

    return late


@pytest.fixture
def late_many(
    client: TestClient, league_id: UUID, headers: dict[str, str]
) -> Callable[..., tuple[int, Any]]:
    def late_many(
        tournament_id: str, entries: list[list[str]], from_round_no: int = 1
    ) -> tuple[int, Any]:
        """Add several late entries in one request (FR-047)."""
        response = client.post(
            _t_url(league_id, tournament_id, "/entries"),
            json={"entries": entries, "from_round_no": from_round_no},
            headers=headers,
        )
        return response.status_code, response.json()

    return late_many


@pytest.fixture
def put_result(
    client: TestClient, league_id: UUID, headers: dict[str, str]
) -> Callable[[str, Json, str], None]:
    def put_result(tournament_id: str, match: Json, side: str) -> None:
        sides = [s["entry_id"] for s in match["sides"]]
        response = client.put(
            _t_url(league_id, tournament_id, f"/matches/{match['match_id']}/result"),
            json={**win(side), "expected_sides": sides},
            headers=headers,
        )
        assert response.status_code == 200, response.text

    return put_result


@pytest.fixture
def play_out(
    read: Callable[..., Json], put_result: Callable[[str, Json, str], None]
) -> Callable[[str], None]:
    """Play every match in schedule order, the better seed winning (BR-043)."""

    def play_out(tournament_id: str) -> None:
        while True:
            bracket = by_key(read(tournament_id, "/bracket"))
            ready = [m for m in bracket.values() if m["state"] in {"ready", "on_field"}]
            if not ready:
                return
            match = min(ready, key=lambda m: m["number"])
            one, two = seeds(match)
            assert one is not None
            assert two is not None
            put_result(tournament_id, match, "side_1" if one < two else "side_2")

    return play_out


def test_br045_a_late_player_takes_the_bye_of_the_lowest_seed_with_one(
    started: Callable[..., Json],
    read: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    players: list[str],
) -> None:
    tournament = started(5)  # byes for seeds 1 to 3 (BR-041)

    status, body = late(tournament["id"], [players[5]])

    assert status == 201, body
    after = read(tournament["id"])
    entry = next(e for e in after["entries"] if e["id"] == body["entry_id"])
    assert (entry["player_ids"], entry["seed"]) == ([players[5]], 6)
    bracket = by_key(read(tournament["id"], "/bracket"))
    first = [seeds(bracket[1, "standard", n]) for n in range(1, 5)]
    # The bracket a draw with the late player as seed 6 gives (BR-041, BR-042)
    assert first == [[1, None], [4, 5], [2, None], [3, 6]]
    assert bracket[1, "standard", 4]["state"] in {"ready", "on_field"}
    assert seeds(bracket[2, "standard", 2]) == [2, None]  # waits for 3 v 6
    assert body["joined_round"] is None


def test_br045_br130_the_second_round_match_leaves_its_field_for_the_new_match(
    started: Callable[..., Json],
    read: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    players: list[str],
) -> None:
    tournament = started(5)  # field 1: 4 v 5; field 2: 2 v 3, both from a bye
    before = by_key(read(tournament["id"], "/bracket"))
    assert before[2, "standard", 2]["field_number"] == 2

    late(tournament["id"], [players[5]])

    bracket = by_key(read(tournament["id"], "/bracket"))
    assert bracket[2, "standard", 2]["field_number"] is None
    assert bracket[2, "standard", 2]["state"] == "waiting"
    assert bracket[1, "standard", 4]["field_number"] == 2  # 3 v 6
    assert bracket[1, "standard", 2]["field_number"] == 1


def test_br045_d2_a_late_pair_takes_a_bye_of_a_doubles_knockout(
    started: Callable[..., Json],
    read: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    players: list[str],
) -> None:
    tournament = started(10, type="doubles")  # 5 pairs: byes for seeds 1 to 3

    status, body = late(tournament["id"], [players[11], players[10]])

    assert status == 201, body
    after = read(tournament["id"])
    first = next(r for r in after["rounds"] if r["round_no"] == 1)
    match = next(m for m in first["matches"] if m["position"] == 4)
    side = next(s for s in match["sides"] if s["entry_id"] == body["entry_id"])
    assert side["is_bye"] is False
    assert sorted(side["player_ids"]) == sorted([players[10], players[11]])
    bracket = by_key(read(tournament["id"], "/bracket"))
    assert seeds(bracket[1, "standard", 4]) == [3, 6]


def test_br045_a_late_entry_skips_a_bye_whose_entry_has_a_second_round_result(
    started: Callable[..., Json],
    read: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    put_result: Callable[[str, Json, str], None],
    players: list[str],
) -> None:
    tournament = started(5)
    second = by_key(read(tournament["id"], "/bracket"))[2, "standard", 2]
    put_result(tournament["id"], second, "side_1")  # 2 beats 3, both from a bye

    status, body = late(tournament["id"], [players[5]])

    assert status == 201, body
    bracket = by_key(read(tournament["id"], "/bracket"))
    assert seeds(bracket[1, "standard", 1]) == [1, 6]  # seed 1's bye is left
    assert seeds(bracket[1, "standard", 4]) == [3, None]


def test_br045_no_late_entry_once_every_first_round_match_has_a_result(
    started: Callable[..., Json],
    read: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    put_result: Callable[[str, Json, str], None],
    players: list[str],
) -> None:
    tournament = started(5)
    only = by_key(read(tournament["id"], "/bracket"))[1, "standard", 2]
    put_result(tournament["id"], only, "side_1")  # 4 v 5, the only real match

    status, body = late(tournament["id"], [players[5]])

    assert (status, body["code"]) == (422, "no_bye_free")


def test_br045_no_late_entry_when_every_entry_with_a_bye_has_played_round_2(
    started: Callable[..., Json],
    read: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    put_result: Callable[[str, Json, str], None],
    players: list[str],
) -> None:
    tournament = started(7)  # 1 v bye, 4 v 5, 2 v 7, 3 v 6
    put_result(
        tournament["id"],
        by_key(read(tournament["id"], "/bracket"))[1, "standard", 2],
        "side_1",
    )
    semifinal = by_key(read(tournament["id"], "/bracket"))[2, "standard", 1]
    put_result(tournament["id"], semifinal, "side_1")  # 1 beats 4

    status, body = late(tournament["id"], [players[7]])

    assert (status, body["code"]) == (422, "no_bye_free")


def test_br045_a_full_bracket_takes_no_late_entry(
    started: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    players: list[str],
) -> None:
    tournament = started(4)

    status, body = late(tournament["id"], [players[4]])

    assert (status, body["code"]) == (422, "no_bye_free")


def test_br045_br067_a_dyp_knockout_takes_no_late_player_or_pair(
    started: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    players: list[str],
) -> None:
    tournament = started(10, type="dyp")  # 5 pairs: byes for seeds 1 to 3

    one = late(tournament["id"], [players[10]])
    pair = late(tournament["id"], [players[10], players[11]])

    for status, body in (one, pair):
        assert (status, body["code"]) == (422, "late_entry_not_allowed")


def test_br030_a_doubles_knockout_takes_a_pair_not_one_player(
    started: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    players: list[str],
) -> None:
    tournament = started(10, type="doubles")

    status, body = late(tournament["id"], [players[10]])

    assert (status, body["code"]) == (422, "wrong_entry_size")
    assert body["detail"] == {"expected": 2}


def test_adr008_a_knockout_late_entry_starts_in_round_1(
    started: Callable[..., Json],
    read: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    players: list[str],
) -> None:
    tournament = started(5)

    status, body = late(tournament["id"], [players[5]], 2)

    assert (status, body["code"]) == (409, "round_number_changed")
    assert body["detail"] == {"current_round_no": 0}
    assert len(read(tournament["id"])["entries"]) == 5


def test_br045_a_repeat_adds_nobody(
    started: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    players: list[str],
) -> None:
    tournament = started(5)
    late(tournament["id"], [players[5]])

    status, body = late(tournament["id"], [players[5]])

    assert (status, body["code"]) == (422, "player_already_in_tournament")


def test_br045_br102_br110_places_and_points_count_the_late_entry(
    started: Callable[..., Json],
    read: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    play_out: Callable[[str], None],
    players: list[str],
) -> None:
    tournament = started(5)
    late(tournament["id"], [players[5]])

    play_out(tournament["id"])

    after = read(tournament["id"])
    seed_of = {e["id"]: e["seed"] for e in after["entries"]}
    places = read(tournament["id"], "/places")
    rows = [
        (row["place"], seed_of[row["entry_id"]], row["points_per_player"])
        for row in places["rows"]
    ]
    assert after["state"] == "finished"
    assert places["complete"] is True
    # As a knockout of 6 from the start (BR-102, BR-110, BR-111)
    assert rows == [(1, 1, 10), (2, 2, 8), (3, 3, 5), (3, 4, 5), (5, 5, 1), (5, 6, 1)]


def test_fr036_back_to_setup_keeps_a_bye_entry_as_a_picked_entry(
    client: TestClient,
    league_id: UUID,
    headers: dict[str, str],
    started: Callable[..., Json],
    read: Callable[..., Json],
    late: Callable[..., tuple[int, Json]],
    players: list[str],
) -> None:
    tournament = started(5)
    late(tournament["id"], [players[5]])

    back = client.post(
        _t_url(league_id, tournament["id"], "/back-to-setup"),
        json={"expected_state": "in_progress"},
        headers=headers,
    )

    assert back.status_code == 200, back.text
    setup = read(tournament["id"], "/setup")
    assert len(setup["entries"]) == 6
    preview = read(tournament["id"], "/setup/preview")
    again = client.post(
        _t_url(league_id, tournament["id"], "/start"),
        json={
            "expected_draw_counter": preview["draw_counter"],
            "expected_seed_order": preview["seed_order"],
        },
        headers=headers,
    )
    assert again.status_code == 200, again.text
    bracket = by_key(read(tournament["id"], "/bracket"))
    first = [seeds(bracket[1, "standard", n]) for n in range(1, 5)]
    # The late entry keeps the last seed; the organizer can reorder by hand (FR-034)
    assert first == [[1, None], [4, 5], [2, None], [3, 6]]


# Several in one step (FR-047)


def test_fr047_br067_br045_late_players_take_the_byes_in_the_order_added(
    started: Callable[..., Json],
    read: Callable[..., Json],
    late_many: Callable[..., tuple[int, Any]],
    players: list[str],
) -> None:
    tournament = started(5)  # byes for seeds 1 to 3 (BR-041)
    # Nobody has points yet, so the ranking is the tournament's lot (BR-020, ADR-010).
    rank = {
        r["player_id"]: r["rank"] for r in read(tournament["id"], "/setup")["ranking"]
    }
    better, worse = sorted(players[5:7], key=rank.__getitem__)

    # The worse-ranked is added first: the order of the request counts (BR-067).
    status, body = late_many(tournament["id"], [[worse], [better]])

    assert status == 201, body
    after = read(tournament["id"])
    entry_of = {e["player_ids"][0]: e for e in after["entries"]}
    assert [entry_of[p]["seed"] for p in (worse, better)] == [6, 7]
    assert [p["entry_id"] for p in body] == [
        entry_of[worse]["id"],
        entry_of[better]["id"],
    ]
    bracket = by_key(read(tournament["id"], "/bracket"))
    first = [seeds(bracket[1, "standard", n]) for n in range(1, 5)]
    # The bracket a draw with the late players as seeds 6 and 7 gives (BR-042):
    # the first added (seed 6) takes seed 3's bye, the other seed 2's.
    assert first == [[1, None], [4, 5], [2, 7], [3, 6]]
    sides = {
        n: [s["entry_id"] for s in bracket[1, "standard", n]["sides"]] for n in (3, 4)
    }
    assert sides[4][1] == entry_of[worse]["id"]
    assert sides[3][1] == entry_of[better]["id"]


def test_fr047_br045_a_batch_larger_than_the_free_byes_adds_nobody(
    started: Callable[..., Json],
    read: Callable[..., Json],
    late_many: Callable[..., tuple[int, Any]],
    players: list[str],
) -> None:
    tournament = started(6)  # byes for seeds 1 and 2 only
    before = read(tournament["id"])

    status, body = late_many(
        tournament["id"], [[players[6]], [players[7]], [players[8]]]
    )

    assert (status, body["code"], body["detail"]) == (422, "no_bye_free", {"free": 2})
    assert read(tournament["id"]) == before
