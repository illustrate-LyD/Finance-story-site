"""Query as-of date under the decided cutoff rule.

During the trading session, use the previous trading day's close. After the
weekday after-close data update has completed, the as-of date switches to
the day that just closed.

This helper does not talk to any data vendor. The caller must say whether
today's after-close update has completed (`close_update_complete`).
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Sequence


@dataclass(frozen=True)
class AsofDecision:
    asof: str
    rule: str
    calendar_date: str
    close_update_complete: bool


def _sorted_days(trading_days: Sequence[str]) -> list[str]:
    days = list(trading_days)
    if days != sorted(days):
        raise ValueError("trading_days must be sorted ascending")
    if not days:
        raise ValueError("trading_days is empty")
    return days


def previous_trading_day(calendar_date: str, trading_days: Sequence[str]) -> str:
    """Last trading day strictly before the calendar date."""
    days = _sorted_days(trading_days)
    earlier = [d for d in days if d < calendar_date]
    if not earlier:
        raise IndexError(f"no trading day before {calendar_date}")
    return earlier[-1]


def resolve_query_asof(
    calendar_date: str,
    trading_days: Sequence[str],
    close_update_complete: bool,
) -> AsofDecision:
    """Resolve the close date a query on `calendar_date` should use.

    `trading_days` are dates that have a close (suspension days with no close
    should already have been omitted). `close_update_complete` is True only
    after the weekday after-close job has successfully stored the bar for
    `calendar_date` when that date is itself a trading day.

    Non-trading calendar days (weekend / exchange holiday): as-of is the
    last completed trading day before that date, regardless of the flag.
    """
    days = _sorted_days(trading_days)
    is_trading_calendar_day = calendar_date in days
    if is_trading_calendar_day and close_update_complete:
        return AsofDecision(
            asof=calendar_date,
            rule="session_close_after_update",
            calendar_date=calendar_date,
            close_update_complete=True,
        )
    asof = previous_trading_day(calendar_date, days)
    rule = (
        "previous_trading_day_in_session"
        if is_trading_calendar_day
        else "last_completed_trading_day"
    )
    return AsofDecision(
        asof=asof,
        rule=rule,
        calendar_date=calendar_date,
        close_update_complete=close_update_complete,
    )
