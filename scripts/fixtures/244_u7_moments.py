"""Shots 244-249 (v5.25, card U7): the renovation offer and confirm screen, the two reward moments, whole numbers on the HUD.

244 Downtown at three stars with the cash for it: the upgrade list opens on the Renovate card (level and price on the button) · 245 the confirm screen (245b the same at 375 x 667): "Starts over" with each
station's level, "You keep" and "You gain" beside it, the price on the button, "Not yet" under it · 246 the renovation moment mid count-up (plaque I in, the multiplier between x1 and
x2... on the way) · 247 the moment over: the upgrade list with the three new decor items first · 248 a free gift opened mid count-up (lid off, the cash counting, no bark yet) ·
249 the cash HUD at an early-game rate: "$36/min"-style words, no decimal point.
Saves are stamped from T0; time moves with advance().
"""
from shots_lib import *  # seeded_page, settle, shot, tid, expect, expect_text, wait_for, advance, hood_save, ...

HEADS = {"prep": True, "oven": True, "counter": True}
DECOR = {"plants": 1, "flooring": 1, "tables": 1, "walls": 1, "signage": 1}


def star_save(level=0):
    """Downtown at three stars (all heads, the Flagship footprint, the golden oven) with the cash for the next renovation."""
    sv = hood_save("downtown", cash=1e6, vehicle=1, prep=30, ovens=30, counter=30, drivers=14, tables=8, grade=4, footprint=4, sold=4000, heads=HEADS, decor=DECOR)
    sv.update(lastSavedAt=T0_MS, rewards={"giftShownDay": day_str()})
    if level:
        sv["renovation"] = {"downtown": {"level": level, "decor": []}}
    return sv


def run(ctx):
    b = ctx.browser

    page = seeded_page(b, star_save())
    settle(page, 2.0)
    tid(page, "open-upgrades").click()
    expect(page, "renovate-offer")
    shot(page, "244-renovate-offer", 0.4)

    tid(page, "renovate-offer").click()
    expect(page, "reno-confirm-sheet")
    expect(page, "reno-cancel")
    expect(page, "reno-hero")  # D591: the payoff first, big
    expect(page, "reno-rate-drop")
    shot(page, "245-renovate-confirm", 0.4)

    # D596: the same screen on the narrowest phone we ship for (375 x 667): both columns, the price on the button and "Not yet" all stay on screen
    page.set_viewport_size({"width": 375, "height": 667})
    settle(page, 0.8)
    expect(page, "reno-confirm")
    cancel = tid(page, "reno-cancel").bounding_box()
    if not cancel or cancel["y"] + cancel["height"] > 667 or cancel["x"] < 0 or cancel["x"] + cancel["width"] > 375:
        raise AssertionError(f"D596: the cancel button is off a 375 x 667 screen: {cancel}")
    shot(page, "245b-renovate-confirm-375", 0.4)

    tid(page, "reno-cancel").click()

    # the moment, at Renovation III (x1 up to x4): the plaque has dropped in and the count is part-way
    page = seeded_page(b, star_save(2))
    settle(page, 2.0)
    tid(page, "open-upgrades").click()
    tid(page, "renovate-offer").click()
    expect(page, "reno-confirm-sheet")
    tid(page, "reno-confirm").click()
    expect(page, "moment-reno")
    expect_text(page, "moment-mult", r"^×2$")
    shot(page, "246-renovation-moment", 0.05)

    # the end: "Back to work" closes it and the upgrade list opens on the new decor
    # D596: the moment's end frame: the count landed, the banner and bark up, the button there
    advance(page, 2500)
    expect(page, "moment-banner")
    expect(page, "moment-bark")
    shot(page, "250-renovation-moment-end", 0.1)
    advance(page, 1000)
    expect(page, "moment-done")
    tid(page, "moment-done").click()
    expect(page, "reno-decor-chandelier")
    shot(page, "247-renovated-list", 0.5)

    # a free gift: tap the box, and shoot the count part-way
    sv = hood_save("downtown", cash=5e5, vehicle=1, prep=30, ovens=30, counter=30, drivers=14, tables=8, grade=1, footprint=1, sold=4000, heads=HEADS, decor=DECOR)
    sv.update(lastSavedAt=T0_MS, rewards={"giftShownDay": day_str()})
    sv["x"] = {"freeGift": {"nextAt": T0_MS, "count": 2, "ready": True}}
    page = seeded_page(b, sv)
    settle(page, 2.0)
    expect(page, "gift-box")
    tid(page, "gift-box").click()
    expect(page, "moment-gift")
    advance(page, 900)  # the lid is off at 500 ms and the count runs to 1700 ms
    expect_text(page, "moment-cash", r"^\+\$[1-9]")
    shot(page, "248-gift-moment", 0.05)

    # the cash HUD at an early rate: a one-level shop, a few dollars
    sv = dict(MID_SAVE, cash=14, active="downtown", scrapbookViewed=8, lastSavedAt=T0_MS, rewards={"giftShownDay": day_str()})
    sv["shops"] = dict(MID_SAVE["shops"], downtown=shop(prep=1, ovens=1, counter=1, drivers=1, tables=1, sold=30), suburbs=shop(built=False, managed=False), waterfront=shop(built=False, managed=False))
    sv["seenScenes"] = ["downtown-1", "downtown-2", "downtown-3"]
    page = seeded_page(b, sv)
    settle(page, 1.0)
    expect(page, "cash")
    shot(page, "249-hud-early-rate", 0.5)
