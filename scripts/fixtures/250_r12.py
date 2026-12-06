"""Shot 250: a toast while the order chip is up (card R12). The toast stands under the chip (stackTop), not on it.
"""
from shots_lib import *  # noqa: F401,F403  (seeded_page, settle, shot, expect, tid, saves, report, ...)


def run(ctx):
    try:
        # an order is running (the chip is up) and the cash is short, so a tap on the drawer's Grade card toasts "Oven grade: need $..." (the drawer is shut again before the shot)
        sv = hooks_save(order={"active": {"hood": "suburbs", "target": 1100, "startSold": 4750, "left": 84, "variant": 0}})
        sv["cash"] = 5  # the shop earns while the page loads; Grade costs far more
        page = seeded_page(ctx.browser, sv)
        quiet_start(page)
        expect(page, "order-active", 8000)
        tid(page, "open-upgrades").click(); advance(page, 600)
        expect(page, "buy-grade", 3000)
        tid(page, "buy-grade").click(); advance(page, 300)
        tid(page, "close-upgrades").click(); advance(page, 300)
        expect(page, "toast", 2000)
        expect_text(page, "toast", r"Oven grade: need")
        shot(page, "250-toast-under-order-chip", 0.2)
    except Exception as e:
        report["errors"].append(f"R12 250 failed: {e}")
