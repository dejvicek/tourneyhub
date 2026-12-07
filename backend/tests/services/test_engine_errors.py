from uuid import UUID

import pytest

from tourneyhub.engine.errors import (
    DrawNotAllowedError,
    DypHalvesUnequalError,
    EngineError,
    GameScoreMismatchError,
    NoByeFreeError,
    NotAReplacementCandidateError,
    NotEnoughEntriesError,
    NotEnoughPlayersError,
    ReplacedPlayerNotLeftError,
    ReplacementGivenTwiceError,
    ResultDoesNotFitFormatError,
    ScoresRequiredError,
    TooManyLeftOutError,
)
from tourneyhub.errors import ErrorCode
from tourneyhub.services.engine_errors import to_app_error

_A = UUID(int=1)
_B = UUID(int=2)


@pytest.mark.parametrize(
    ("error", "code", "detail"),
    [
        pytest.param(
            NotEnoughPlayersError(minimum=4, given=3),
            ErrorCode.NOT_ENOUGH_PLAYERS,
            {"minimum": 4, "given": 3},
            id="BR-031",
        ),
        pytest.param(
            NotEnoughEntriesError(minimum=2, given=1),
            ErrorCode.NOT_ENOUGH_ENTRIES,
            {"minimum": 2, "given": 1},
            id="FR-032",
        ),
        pytest.param(
            DypHalvesUnequalError(top=3, bottom=2),
            ErrorCode.DYP_HALVES_UNEQUAL,
            {"top": 3, "bottom": 2},
            id="BR-032-unequal",
        ),
        pytest.param(
            TooManyLeftOutError(maximum=1, given=2),
            ErrorCode.TOO_MANY_LEFT_OUT,
            {"maximum": 1, "given": 2},
            id="BR-032-left-out",
        ),
        pytest.param(
            GameScoreMismatchError(game_no=2),
            ErrorCode.GAME_SCORE_MISMATCH,
            {"game_no": 2},
            id="BR-092-mismatch",
        ),
        pytest.param(
            ScoresRequiredError(game_no=1),
            ErrorCode.SCORES_REQUIRED,
            {"game_no": 1},
            id="BR-092-required",
        ),
        pytest.param(
            DrawNotAllowedError(), ErrorCode.DRAWS_NOT_ALLOWED, {}, id="BR-090"
        ),
        pytest.param(
            ResultDoesNotFitFormatError(match_format="bo3", games=1),
            ErrorCode.RESULT_DOES_NOT_FIT_FORMAT,
            {"format": "bo3", "games": 1},
            id="BR-121",
        ),
        pytest.param(
            ReplacementGivenTwiceError(player_ids=(_A, _B)),
            ErrorCode.REPLACEMENT_GIVEN_TWICE,
            {"player_ids": [str(_A), str(_B)]},
            id="BR-148-twice",
        ),
        pytest.param(
            ReplacedPlayerNotLeftError(player_ids=(_A,)),
            ErrorCode.REPLACED_PLAYER_NOT_LEFT,
            {"player_ids": [str(_A)]},
            id="BR-148-not-left",
        ),
        pytest.param(
            NotAReplacementCandidateError(player_ids=(_B,)),
            ErrorCode.NOT_A_REPLACEMENT_CANDIDATE,
            {"player_ids": [str(_B)]},
            id="BR-153-not-a-candidate",
        ),
        pytest.param(
            NoByeFreeError(free=1), ErrorCode.NO_BYE_FREE, {"free": 1}, id="BR-045"
        ),
    ],
)
def test_an_engine_refusal_becomes_a_rule_violation_with_its_fields(
    error: EngineError, code: ErrorCode, detail: dict[str, int | str | list[str]]
) -> None:
    translated = to_app_error(error)

    assert translated.code is code
    assert translated.detail == detail


def test_an_engine_refusal_without_a_code_is_a_bug() -> None:
    with pytest.raises(TypeError, match="no error code"):
        to_app_error(EngineError())
