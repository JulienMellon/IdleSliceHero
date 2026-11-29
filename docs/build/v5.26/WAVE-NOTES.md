# v5.26 wave notes
- W1 W7 S15: docs/story/COPY-v5.26.md written (13-row key table). S110: both p3 lines swap when waterfront-hire seen. S111 banners now "Bronze plaque in {shop}! {mult}x income" (≤ 40 chars). S112 already in code. S113: 135 s (code is right; doc matches).
- W1 W7 S15: T4 to check a renovation still resets stations to 1. U8/T4: reno.* write "{mult}x"; if the shared multiplier formatter returns "×2", pass the bare number or drop the "x", never both signs.
