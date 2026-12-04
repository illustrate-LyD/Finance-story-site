"""Replay Hanssen Pharmaceutical 002412 as of 2026-08-25 against official formulas.

Template screenshot numbers are compared only as a regression case. Where
they disagree with the official period formula, the test asserts the official
figure and records the template figure in comments / a dedicated test.
"""

from __future__ import annotations

import json
import sys
import unittest
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from abnormal_move.asof import resolve_query_asof  # noqa: E402
from abnormal_move.engine import (  # noqa: E402
    board_spec,
    count_ordinary_events_with_reset,
    cumulative_deviation,
    daily_deviation,
    evaluate_snapshot,
    limit_price,
    ordinary_reached,
    severe_by_cumulative,
    trigger_space,
)

FIXTURE = ROOT / "data" / "fixtures" / "002412_399107_2026-08-25.json"
ASOF = "2026-08-25"


def load_fixture():
    raw = json.loads(FIXTURE.read_text(encoding="utf-8"))
    dates = [row["date"] for row in raw["bars"]]
    stock = {row["date"]: Decimal(row["close"]) for row in raw["bars"]}
    index = {row["date"]: Decimal(row["index_close"]) for row in raw["bars"]}
    return dates, stock, index


@unittest.skipUnless(
    FIXTURE.is_file(),
    "raw replay fixture is omitted from the public repo; see tools/abnormal-bound/README.md",
)
class OfficialReplay002412(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.dates, cls.stock, cls.index = load_fixture()
        cls.i = cls.dates.index(ASOF)
        cls.spec = board_spec("szse_main")

    def test_fixture_matches_template_spot_price(self):
        self.assertEqual(self.stock[ASOF], Decimal("12.330"))
        prev = self.dates[self.i - 1]
        self.assertEqual(prev, "2026-08-24")
        self.assertEqual(self.stock[prev], Decimal("11.210"))
        daily_ret = self.stock[ASOF] / self.stock[prev] - 1
        self.assertAlmostEqual(float(daily_ret), 0.09991, places=5)

    def test_limit_up_rounding(self):
        up = limit_price(Decimal("12.33"), Decimal("0.10"), "up")
        self.assertEqual(up, Decimal("13.56"))

    def test_official_10day_and_30day_match_template(self):
        d10 = cumulative_deviation(self.stock, self.index, self.dates, self.i, 10)
        d30 = cumulative_deviation(self.stock, self.index, self.dates, self.i, 30)
        # Template: 73.34% and 102.84%. Official period formula reproduces both.
        self.assertEqual(d10.start_prev, "2026-08-11")
        self.assertAlmostEqual(float(d10.deviation * 100), 73.34, places=2)
        self.assertEqual(d30.start_prev, "2026-07-14")
        self.assertAlmostEqual(float(d30.deviation * 100), 102.84, places=2)
        self.assertIsNone(
            severe_by_cumulative(
                d10.deviation, self.spec.severe_10d, self.spec.severe_10d_down
            )
        )
        self.assertIsNone(
            severe_by_cumulative(
                d30.deviation, self.spec.severe_30d, self.spec.severe_30d_down
            )
        )

    def test_official_3day_is_not_the_template_9_66(self):
        d3 = cumulative_deviation(self.stock, self.index, self.dates, self.i, 3)
        daily = daily_deviation(self.stock, self.index, self.dates, self.i)
        # Official 3-day cumulative is about +34.01%, already over ±20%.
        self.assertEqual(d3.start_prev, "2026-08-20")
        self.assertAlmostEqual(float(d3.deviation * 100), 34.01, places=2)
        self.assertTrue(ordinary_reached(d3.deviation, self.spec.ordinary_3d))
        # Template "3日 偏离累计 9.66%" equals the latest *single-day* deviation.
        self.assertAlmostEqual(float(daily * 100), 9.66, places=2)
        self.assertNotAlmostEqual(float(d3.deviation * 100), 9.66, places=1)

    def test_t1_10day_rolling_is_product_default(self):
        # Product default: official rolling. T+1 10-day 100% = 14.32 / +16.10%.
        space = trigger_space(
            self.stock,
            self.index,
            self.dates,
            self.i,
            horizon=1,
            n=10,
            theta=Decimal("1.00"),
            limit_ratio=self.spec.limit,
        )
        defaulted = trigger_space(
            self.stock,
            self.index,
            self.dates,
            self.i,
            horizon=1,
            n=10,
            theta=Decimal("1.00"),
            limit_ratio=self.spec.limit,
            # rolling defaults to True
        )
        self.assertEqual(space.trigger_price, defaulted.trigger_price)
        self.assertEqual(space.start_prev, "2026-08-12")
        self.assertEqual(space.trigger_price, Decimal("14.32"))
        self.assertAlmostEqual(float(space.flat_trigger_return * 100), 16.10, places=2)
        # 14.32 is above the 10% limit (13.56), so a full limit-up on T+1 is still
        # below the 10-day 100% trigger.
        self.assertFalse(space.already_through)
        self.assertEqual(limit_price(Decimal("12.33"), Decimal("0.10"), "up"), Decimal("13.56"))

    def test_nonrolling_figures_are_not_product_display(self):
        # Non-rolling can still reproduce some template cards (14.26, ~18.37)
        # but those are NOT the product default and must not be mixed in.
        top = trigger_space(
            self.stock,
            self.index,
            self.dates,
            self.i,
            horizon=1,
            n=10,
            theta=Decimal("1.00"),
            limit_ratio=self.spec.limit,
            rolling=False,
        )
        # Template top-card 触发价 14.26; 触发涨幅 27.18% is vs *previous*
        # close 11.21, not vs 12.33.
        self.assertEqual(top.start_prev, "2026-08-11")
        self.assertEqual(top.trigger_price, Decimal("14.26"))
        vs_prev = top.trigger_price / self.stock[self.dates[self.i - 1]] - 1
        # Unrounded official P* / 11.21 = 27.18%; rounded 14.26 / 11.21 = 27.21%.
        raw_vs_prev = (Decimal("7.230") * (1 + self.index[ASOF] / self.index["2026-08-11"])) / Decimal("11.210") - 1
        self.assertAlmostEqual(float(raw_vs_prev * 100), 27.18, places=2)

        t1_30 = trigger_space(
            self.stock,
            self.index,
            self.dates,
            self.i,
            horizon=1,
            n=30,
            theta=Decimal("2.00"),
            limit_ratio=self.spec.limit,
            rolling=False,
        )
        t2_30 = trigger_space(
            self.stock,
            self.index,
            self.dates,
            self.i,
            horizon=2,
            n=30,
            theta=Decimal("2.00"),
            limit_ratio=self.spec.limit,
            rolling=False,
        )
        # Template shows 30-day 200% trigger 18.35 on both T+1 and T+2
        # (same 期初前, not rolled).
        self.assertEqual(t1_30.trigger_price, Decimal("18.37"))  # 18.373 rounds to 18.37
        self.assertEqual(t1_30.trigger_price, t2_30.trigger_price)
        # Template printed 18.35; official unrounded is 18.373..., 2-decimal
        # half-up is 18.37. Documented as a 2-fen display difference.
        self.assertAlmostEqual(float(t1_30.trigger_price), 18.35, places=1)

    def test_t2_10day_official_rolling_is_14_46_not_template_14_41(self):
        official = trigger_space(
            self.stock,
            self.index,
            self.dates,
            self.i,
            horizon=2,
            n=10,
            theta=Decimal("1.00"),
            limit_ratio=self.spec.limit,
        )
        self.assertEqual(official.start_prev, "2026-08-13")
        self.assertEqual(official.trigger_price, Decimal("14.46"))
        self.assertAlmostEqual(float(official.flat_trigger_return * 100), 17.30, places=2)
        # Do not force-fit the unreproduced template T+2 14.41 / +16.79%,
        # 连板 +10.06%, or 极限 +6.12%.
        self.assertNotEqual(official.trigger_price, Decimal("14.41"))
        self.assertNotAlmostEqual(float(official.flat_trigger_return * 100), 16.79, places=2)
        lu1 = limit_price(Decimal("12.33"), Decimal("0.10"), "up")
        self.assertEqual(lu1, Decimal("13.56"))
        self.assertAlmostEqual(float(official.limit_trigger_return * 100), 6.66, places=2)
        self.assertNotAlmostEqual(float(official.limit_trigger_return * 100), 6.12, places=2)
        t1 = trigger_space(
            self.stock,
            self.index,
            self.dates,
            self.i,
            horizon=1,
            n=10,
            theta=Decimal("1.00"),
            limit_ratio=self.spec.limit,
        )
        self.assertNotAlmostEqual(float((t1.max_safe_return or 0) * 100), 10.06, places=2)

    def test_decided_3day_status_and_end_day_count_is_four(self):
        snap = evaluate_snapshot(
            self.stock, self.index, self.dates, self.i, "szse_main"
        )
        # Official 3-day cumulative +34.01% already reaches 深主板 ±20%.
        # Do not display the template's single-day 9.66% as the 3-day figure.
        self.assertAlmostEqual(float(snap.d3.deviation * 100), 34.01, places=2)
        self.assertTrue(snap.ordinary_3d_reached)
        self.assertEqual(snap.ordinary_3d_label, "已触发")
        # Decided: count once per window end-day, not the announcement-reset
        # count of 2 (which is what the template's「近10日已异动 2 次」showed).
        self.assertEqual(snap.ordinary_count_10d, 4)
        self.assertEqual(
            snap.ordinary_end_days,
            ["2026-08-20", "2026-08-21", "2026-08-24", "2026-08-25"],
        )
        self.assertEqual(snap.severe_by_count, "up")
        # 10/30-day cumulatives are still below their thresholds, but the
        # decided end-day count (4 >= 4 同向) already constitutes 严重异动.
        # This overall status differs from the template「未达到严重异动」.
        self.assertIsNone(snap.severe_by_10d)
        self.assertIsNone(snap.severe_by_30d)
        self.assertTrue(snap.severe_overall)
        # Mechanical count label (not the exchange published count).
        self.assertEqual(snap.ordinary_count_kind, "mechanical")
        self.assertEqual(snap.ordinary_count_label_zh, "机械计数，非交易所公布次数")
        self.assertEqual(snap.exchange_determination_disclaimer_zh, "认定以交易所公布为准")
        # Ordinary announcements do not reset 10/30-day cumulatives.
        self.assertFalse(snap.ordinary_announcement_resets_severe_cumulatives)
        self.assertEqual(
            snap.severe_cumulatives_reset_policy, "severe_announcement_or_resume_only"
        )
        self.assertIsNone(snap.severe_reset_from)  # no feed; do not invent dates
        # Official rolling triggers: summary card == T+1 flat-trigger 14.32.
        self.assertEqual(snap.t1_10.trigger_price, Decimal("14.32"))
        self.assertAlmostEqual(float(snap.t1_10.flat_trigger_return * 100), 16.10, places=2)
        self.assertEqual(snap.t2_10.trigger_price, Decimal("14.46"))
        self.assertAlmostEqual(float(snap.t2_10.flat_trigger_return * 100), 17.30, places=2)
        self.assertEqual(snap.summary_upward.trigger_price, snap.t1_10.trigger_price)
        self.assertEqual(snap.summary_upward.trigger_price, Decimal("14.32"))
        self.assertNotEqual(snap.summary_upward.trigger_price, Decimal("14.26"))
        # Reset helper is retained only for comparison, not for status.
        reset_events = count_ordinary_events_with_reset(
            self.stock,
            self.index,
            self.dates,
            self.i,
            n=3,
            threshold=self.spec.ordinary_3d,
            lookback=10,
        )
        self.assertEqual(reset_events, ["2026-08-20", "2026-08-25"])
        self.assertNotEqual(len(reset_events), snap.ordinary_count_10d)

    def test_query_asof_cutoff(self):
        days = [d for d in self.dates if d <= "2026-08-28"]
        # During the 8/25 session, before the after-close update: previous close.
        mid = resolve_query_asof(
            "2026-08-25", days, close_update_complete=False
        )
        self.assertEqual(mid.asof, "2026-08-24")
        self.assertEqual(mid.rule, "previous_trading_day_in_session")
        # After the weekday after-close update has stored 8/25: switch as-of.
        done = resolve_query_asof(
            "2026-08-25", days, close_update_complete=True
        )
        self.assertEqual(done.asof, "2026-08-25")
        self.assertEqual(done.rule, "session_close_after_update")
        # 2026-08-25 was a Tuesday; 8/29-30 were a weekend. 8/29 is Saturday.
        weekend = resolve_query_asof(
            "2026-08-29", days + ["2026-08-28"], close_update_complete=False
        )
        # 2026-08-28 is Friday (trading). Saturday uses last completed day.
        self.assertEqual(weekend.asof, "2026-08-28")
        self.assertEqual(weekend.rule, "last_completed_trading_day")

    def test_sum_of_daily_devs_does_not_match_official_or_template(self):
        s10 = sum(
            daily_deviation(self.stock, self.index, self.dates, j)
            for j in range(self.i - 9, self.i + 1)
        )
        official10 = cumulative_deviation(
            self.stock, self.index, self.dates, self.i, 10
        ).deviation
        self.assertAlmostEqual(float(official10 * 100), 73.34, places=2)
        self.assertNotAlmostEqual(float(s10 * 100), 73.34, places=1)


if __name__ == "__main__":
    unittest.main()
