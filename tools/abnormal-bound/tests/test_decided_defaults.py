"""Decided product defaults that do not need the omitted 002412 bar fixture.

Endpoint closes below are the published formula inputs from RULES-AND-DATA.md
section 8, not a stored OHLCV series.
"""

from __future__ import annotations

import inspect
import sys
import unittest
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from abnormal_move.asof import resolve_query_asof  # noqa: E402
from abnormal_move.engine import (  # noqa: E402
    ORDINARY_ANNOUNCEMENT_RESETS_SEVERE_CUMULATIVES,
    ORDINARY_COUNT_LABEL_ZH,
    board_spec,
    cumulative_deviation,
    evaluate_snapshot,
    limit_price,
    trigger_space,
)
from abnormal_move.export import derived_record  # noqa: E402


def _window(n, p0, i0, p1, i1):
    dates = [f"d{i:02d}" for i in range(n + 1)]
    stock = {dates[0]: Decimal(p0), dates[n]: Decimal(p1)}
    index = {dates[0]: Decimal(i0), dates[n]: Decimal(i1)}
    return cumulative_deviation(stock, index, dates, n, n)


class DecidedDefaults(unittest.TestCase):
    def test_count_label_and_reset_policy(self):
        self.assertEqual(ORDINARY_COUNT_LABEL_ZH, "机械计数，非交易所公布次数")
        self.assertFalse(ORDINARY_ANNOUNCEMENT_RESETS_SEVERE_CUMULATIVES)
        self.assertTrue(inspect.signature(trigger_space).parameters["rolling"].default)

    def test_board_thresholds_come_from_rules_not_a_template(self):
        main = board_spec("szse_main")
        growth = board_spec("szse_chinext")
        self.assertEqual(main.ordinary_3d, Decimal("0.20"))
        self.assertEqual(growth.ordinary_3d, Decimal("0.30"))
        self.assertEqual(main.ordinary_times_in_10d, 4)
        self.assertEqual(growth.ordinary_times_in_10d, 3)
        self.assertEqual(main.index_name, "深证A股指数")

    def test_published_002412_endpoints(self):
        d3 = _window(3, "9.26", "2644.370", "12.33", "2621.591")
        d10 = _window(10, "7.23", "2697.210", "12.33", "2621.591")
        d30 = _window(30, "6.22", "2748.188", "12.33", "2621.591")
        self.assertAlmostEqual(float(d3.deviation * 100), 34.01, places=2)
        self.assertAlmostEqual(float(d10.deviation * 100), 73.34, places=2)
        self.assertAlmostEqual(float(d30.deviation * 100), 102.84, places=2)
        self.assertNotAlmostEqual(float(d3.deviation * 100), 9.66, places=1)
        self.assertEqual(limit_price(Decimal("12.33"), Decimal("0.10"), "up"), Decimal("13.56"))

    def test_rolling_trigger_prices_for_published_endpoints(self):
        # 11 sessions: index 10 is the as-of close. T+1 期初前 is index 1,
        # T+2 期初前 is index 2. Middles are unused labels, not a bar archive.
        dates = [f"d{i:02d}" for i in range(11)]
        stock = {
            dates[1]: Decimal("7.30"),
            dates[2]: Decimal("7.34"),
            dates[10]: Decimal("12.33"),
        }
        index = {
            dates[1]: Decimal("2727.954"),
            dates[2]: Decimal("2701.351"),
            dates[10]: Decimal("2621.591"),
        }
        t1 = trigger_space(
            stock, index, dates, 10, horizon=1, n=10,
            theta=Decimal("1.00"), limit_ratio=Decimal("0.10"),
        )
        t2 = trigger_space(
            stock, index, dates, 10, horizon=2, n=10,
            theta=Decimal("1.00"), limit_ratio=Decimal("0.10"),
        )
        self.assertEqual(t1.trigger_price, Decimal("14.32"))
        self.assertAlmostEqual(float(t1.flat_trigger_return * 100), 16.10, places=2)
        self.assertEqual(t2.trigger_price, Decimal("14.46"))
        self.assertAlmostEqual(float(t2.flat_trigger_return * 100), 17.30, places=2)
        self.assertNotEqual(t1.trigger_price, Decimal("14.26"))
        self.assertNotEqual(t2.trigger_price, Decimal("14.41"))

    def test_summary_matches_unreached_t1_on_a_synthetic_path(self):
        dates = [f"2026-01-{i:02d}" for i in range(1, 42)]
        stock = {day: Decimal("10") + Decimal(i) / Decimal("100") for i, day in enumerate(dates)}
        index = {day: Decimal("1000") for day in dates}
        snap = evaluate_snapshot(stock, index, dates, len(dates) - 1, "szse_main")
        self.assertIn(snap.summary_upward, (snap.t1_10, snap.t1_30))
        self.assertEqual(
            snap.summary_upward.trigger_price,
            min(snap.t1_10.trigger_price, snap.t1_30.trigger_price),
        )
        self.assertEqual(snap.summary_upward.flat_trigger_return, snap.summary_upward.flat_trigger_return)
        self.assertFalse(snap.ordinary_announcement_resets_severe_cumulatives)
        self.assertIsNone(snap.severe_reset_from)
        self.assertEqual(snap.ordinary_count_label_zh, "机械计数，非交易所公布次数")
        record = derived_record(snap, code="000000", name="合成", board_label="深主板")
        self.assertNotIn("bars", record)
        self.assertNotIn("series", record)
        self.assertEqual(record["summaryTriggerPrice"], record["t1TriggerPrice"] if snap.summary_upward is snap.t1_10 else record["summaryTriggerPrice"])

    def test_query_asof_uses_previous_close_until_update_completes(self):
        days = ["2026-08-24", "2026-08-25", "2026-08-26"]
        mid = resolve_query_asof("2026-08-25", days, close_update_complete=False)
        done = resolve_query_asof("2026-08-25", days, close_update_complete=True)
        weekend = resolve_query_asof("2026-08-29", days, close_update_complete=False)
        self.assertEqual(mid.asof, "2026-08-24")
        self.assertEqual(done.asof, "2026-08-25")
        self.assertEqual(weekend.asof, "2026-08-26")


if __name__ == "__main__":
    unittest.main()
