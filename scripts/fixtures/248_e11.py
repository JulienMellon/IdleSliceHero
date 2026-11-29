"""Shots 248-248c (v5.26, card E11, S97): the three kinds of line the service report speaks, each in its bubble.

248 a head's symptom bark (Downtown's prep head, one oven against twenty levels of prep: "Dough mountain by the oven!") · 248b a manager's line (Downtown's
managed shop with a fleet far bigger than its kitchen can fill: "Line at my door", or "My drivers sit and eat my pizza", whichever the gap lets speak first) · 248c an Ox line (Industrial's oven head
with one prep level feeding twenty ovens: the oven waits for dough, "(Ox stares into the empty oven. Sighs.)").
A symptom must hold 10 s (SERVICE.barkAfterSeconds) after its running average settles, and bubbles are one head gap apart, so each page runs about a minute.
"""
from shots_lib import *  # seeded_page, settle, shot, expect_text, advance, hood_save, ...

DECOR = {"plants": 1, "flooring": 1, "tables": 1, "walls": 1, "signage": 1}


def shop_save(hood, cash=2000, **kw):
    base = dict(footprint=1, sold=4000, decor=DECOR)
    base.update(kw)
    sv = hood_save(hood, cash=cash, vehicle=0, **base)
    sv.update(lastSavedAt=T0_MS)
    sv["rewards"] = {"giftShownDay": day_str()}
    return sv


def run(ctx):
    b = ctx.browser

    # 248: the prep head at Downtown has dough piling by a one-oven kitchen
    page = seeded_page(b, shop_save("downtown", prep=20, ovens=1, counter=20, drivers=10, tables=1, heads={"prep": True, "oven": False, "counter": False}))
    settle(page, 2.0)
    advance(page, 45000)
    expect_text(page, None, r"Dough mountain by the oven", 30000)
    shot(page, "248-symptom-bark", 0.3)

    # 248b: Downtown's manager, with thirty drivers on a kitchen that cannot fill them, speaks about the line or the idle drivers
    page = seeded_page(b, shop_save("downtown", prep=20, ovens=20, counter=20, drivers=30, tables=1, managed=True))
    settle(page, 2.0)
    advance(page, 45000)
    expect_text(page, None, r"My drivers sit and eat my pizza|Line at my door", 60000)
    shot(page, "248b-manager-line", 0.3)

    # 248c: Ox, Industrial's oven head, waits on one prep level
    page = seeded_page(b, shop_save("industrial", prep=1, ovens=20, counter=20, drivers=10, tables=1, managed=False, heads={"prep": False, "oven": True, "counter": False}))
    settle(page, 2.0)
    advance(page, 45000)
    expect_text(page, None, r"Ox stares into the empty oven", 30000)
    shot(page, "248c-ox-line", 0.3)
