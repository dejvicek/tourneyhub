from tourneyhub.engine.errors import (
    DrawNotAllowedError,
    DypHalvesUnequalError,
    EngineError,
    GameScoreMismatchError,
    NoByeFreeError,
    NotAReplacementCandidateError,
    NotEnoughEntriesError,
    NotEnoughPlayersError,
    OddQualifierCountError,
    PlayerOnAnotherFieldError,
    QualifierCountError,
    ReplacedPlayerNotLeftError,
    ReplacementGivenTwiceError,
    ResultDoesNotFitFormatError,
    ScoresRequiredError,
    TooManyLeftOutError,
)
from tourneyhub.errors import ErrorCode, RuleViolationError

_PICK_CODES: dict[type[EngineError], ErrorCode] = {
    ReplacementGivenTwiceError: ErrorCode.REPLACEMENT_GIVEN_TWICE,
    ReplacedPlayerNotLeftError: ErrorCode.REPLACED_PLAYER_NOT_LEFT,
    NotAReplacementCandidateError: ErrorCode.NOT_A_REPLACEMENT_CANDIDATE,
}
"""The organizer's Lord have mercy picks refused (FR-049, BR-148, BR-153)."""


def to_app_error(error: EngineError) -> RuleViolationError:  # noqa: PLR0911, PLR0912  (one case per error)
    """Translate an engine refusal into a 422 with the same fields (§4.4)."""
    match error:
        case NotEnoughPlayersError(minimum=minimum, given=given):
            return RuleViolationError(
                ErrorCode.NOT_ENOUGH_PLAYERS, minimum=minimum, given=given
            )
        case NotEnoughEntriesError(minimum=minimum, given=given):
            return RuleViolationError(
                ErrorCode.NOT_ENOUGH_ENTRIES, minimum=minimum, given=given
            )
        case DypHalvesUnequalError(top=top, bottom=bottom):
            return RuleViolationError(
                ErrorCode.DYP_HALVES_UNEQUAL, top=top, bottom=bottom
            )
        case TooManyLeftOutError(maximum=maximum, given=given):
            return RuleViolationError(
                ErrorCode.TOO_MANY_LEFT_OUT, maximum=maximum, given=given
            )
        case GameScoreMismatchError(game_no=game_no):
            return RuleViolationError(ErrorCode.GAME_SCORE_MISMATCH, game_no=game_no)
        case ScoresRequiredError(game_no=game_no):
            return RuleViolationError(ErrorCode.SCORES_REQUIRED, game_no=game_no)
        case DrawNotAllowedError():
            return RuleViolationError(ErrorCode.DRAWS_NOT_ALLOWED)
        case ResultDoesNotFitFormatError(match_format=match_format, games=games):
            return RuleViolationError(
                ErrorCode.RESULT_DOES_NOT_FIT_FORMAT, format=match_format, games=games
            )
        case QualifierCountError(minimum=minimum, maximum=maximum, given=given):
            return RuleViolationError(
                ErrorCode.QUALIFIERS_OUT_OF_RANGE,
                minimum=minimum,
                maximum=maximum,
                given=given,
            )
        case OddQualifierCountError(given=given):
            return RuleViolationError(ErrorCode.QUALIFIERS_ODD, given=given)
        case PlayerOnAnotherFieldError(player_ids=player_ids, field_ids=field_ids):
            return RuleViolationError(
                ErrorCode.PLAYER_ON_ANOTHER_FIELD,
                player_ids=[str(player_id) for player_id in player_ids],
                field_ids=[str(field_id) for field_id in field_ids],
            )
        case (
            ReplacementGivenTwiceError(player_ids=player_ids)
            | ReplacedPlayerNotLeftError(player_ids=player_ids)
            | NotAReplacementCandidateError(player_ids=player_ids)
        ):
            return RuleViolationError(
                _PICK_CODES[type(error)],
                player_ids=[str(player_id) for player_id in player_ids],
            )
        case NoByeFreeError(free=free):
            return RuleViolationError(ErrorCode.NO_BYE_FREE, free=free)
        case _:
            msg = f"no error code for {type(error).__name__}"
            raise TypeError(msg) from error
