# Legal docs review against General Legal's templates (2026-12-06)

> Not legal advice. A comparison of our documents with the CC0 templates at github.com/general-legal/legal-templates, to decide what to change before a lawyer looks. Items marked **(lawyer)** need a real answer, not a template.

## What was compared
| Ours | Their template | Fit |
| --- | --- | --- |
| `site/privacy/index.html` (live policy) and `docs/specs/PRIVACY-POLICY-DRAFT.md` | Privacy Policy (GDPR Enhanced), Privacy Policy (U.S. Only) | Good reference for structure and missing clauses. Most of its body is for a web company with accounts, email marketing, contests, AI chat: none of it applies. |
| `site/support/index.html` (data requests) | The "Your choices" and "State privacy rights" sections | Useful for the request process (verification, appeal, agents). |
| *(none)* | Terms of Use | We have no terms at all. The template is for a website; it needs a game layer (virtual items, purchases). |
| *(none)* | Cookie Notice | Not needed: `site/` loads no scripts and sets no cookies, and the app's SDKs are already listed in the policy. |

Not relevant: NDAs, MSA, DPAs, BAA, advisor agreement, offer letter.

## Keep (ours is better than the template here)
- Plain language and one specific vendor table (PostHog, Sentry, RevenueCat, AdMob, Apple) instead of "service providers such as…". Apple and regulators both prefer the specific version.
- Exact fields per vendor, and the Install ID explained. The template has nothing this concrete.
- The in-game analytics switch, described as doing what the code does.
- Don't copy the template's catch-all lists (government IDs, financial data, precise location, user content). Listing data we don't collect makes the policy disagree with the App Privacy label.

## Privacy policy: suggested changes
Ranked by risk.

1. **Remove "By using the Game you agree to this policy"** (§1). A privacy policy is a notice, not a contract; under GDPR consent can't come from use. The template doesn't say this. Replace with "This policy explains…" only.
2. **Consent withdrawal has no in-app route.** §6 promises EEA/UK users can withdraw consent at any time, but the app only calls `AdsConsent.gatherConsent()` (`src/services/ads.native.ts:81`); there is no way to reopen the form. Add a *Privacy choices* row in Settings that calls `AdsConsent.showPrivacyOptionsForm()` when `privacyOptionsRequirementStatus` is `REQUIRED` (Google asks for this entry point in UMP apps), then say in §5 where it is. *(code change)*
3. **Check "if you refuse, no ad is shown"** (§2c). UMP reports `canRequestAds` as true once the person has answered the form either way, and Google may then serve limited, non-personalised ads. Test with the EEA debug geography and fix the sentence to whatever actually happens.
4. **Analytics on by default for EU/UK users (lawyer).** The template bases analytics on legitimate interests *plus consent for optional on-device technologies*. The EU ePrivacy rule needs consent to store or read non-essential data on a device; our Install ID and analytics start without asking. Options: default the analytics switch off in EEA/UK, or fold it into a consent step. The UK's 2025 Data (Use and Access) Act may exempt simple statistics with an opt-out; confirm.
5. **Legal basis per purpose.** Replace the one-line list in §6 with the template's purpose → data → basis table, cut to our five purposes: run the game (contract), crash fixing and security (legitimate interests), usage analytics (legitimate interests or consent, per item 4), personalised ads (consent), purchases (contract), support email (legitimate interests).
6. **Name the controller and, if needed, an EU/UK representative (lawyer).** Add "COMPANY_NAME is the controller". If the developer has no establishment in the EU or UK, GDPR Art. 27 may need a representative in each; the template has the paragraph. Depends on `COMPANY_LOCATION`.
7. **Transfers: name the mechanism.** "Safeguards such as SCCs" is vague. Say per vendor: EU–US Data Privacy Framework where certified, otherwise Standard Contractual Clauses. Don't copy the template's line that the US has no adequacy decision; that has been out of date since the July 2023 DPF decision.
8. **US state rights: add the missing pieces** from the template's State privacy rights notice:
   - **Appeal**: how to appeal a refused request (required in Virginia, Colorado, Connecticut and others).
   - **Verification**: say the Install ID is how we match a request, and that we may ask for more if needed.
   - **Authorized agents** may make requests.
   - **Under-16s**: CCPA needs opt-in before "sharing" data of known 13–15 year olds. With a 13+ audience, state that the iOS tracking prompt is that opt-in and nothing is shared for ads without it; or use the template's "no actual knowledge" line if true.
   - **Sensitive data**: "We do not collect sensitive personal information."
   - **The CCPA table** (data category, statutory category, purpose, disclosed to, sold/shared to) for the last 12 months. Ours has the facts; the table is the format California expects.
   - Keep the note from the draft: confirm whether CCPA thresholds apply at all.
9. **Complaint authority**: add the UK ICO's contact and a link to the EDPB list of EU authorities, as the template does.
10. **Automated decisions**: one line, "We make no decisions with legal or similar effects by automated means."
11. **Retention**: keep `RETENTION_MONTHS`, and add the template's criteria sentence (purpose, legal obligations, then delete or anonymise).
12. **Other sites**: one sentence that vendor and Apple links have their own policies.
13. **Old versions**: the template links the previous version. The site is in git, so publish dated copies (`site/privacy/2026-xx-xx/`) when the policy changes materially.
14. **Website**: one line that the site sets no cookies and has no analytics, and that GitHub Pages hosts it (GitHub sees visitors' IP addresses). This replaces a cookie notice.

## Terms of Use: suggested new page
We have none. Apple's standard EULA covers the licence if we enter nothing in App Store Connect, but it says nothing about virtual items, ads or our rights to change the game. Add `site/terms/` and a *Terms* link in Settings and on the site. Take from the template:

| Template section | Use? | Change for the game |
| --- | --- | --- |
| Intro, 18+ age line | Change | **13+**, and under the age of majority only with a parent's permission. 18+ contradicts our age rating. |
| 1 Accounts | Drop | No accounts. |
| 2.1 Licence, 2.2 Restrictions | Keep | Add: no cheating, modding or tampering with saves or purchases. |
| 2.3 Changes, 2.4 No support | Keep 2.3 | Drop 2.4; we offer support. |
| 2.5 Ownership, 2.6 Feedback | Keep | — |
| 3 Privacy | Keep | Link to our policy; "the policy controls on personal data". |
| 4 Indemnification | Light or drop (lawyer) | Heavy for a consumer game. |
| 5 Third-party services | Keep 5.1 | Name AdMob ads and Apple purchases. Drop 5.2 and 5.3 (no other users; the general release is aggressive). |
| 6 Disclaimers, 7 Liability cap | Keep | Add "nothing limits rights you have as a consumer under your local law"; EU/UK consumers can't have them removed. |
| 8 Termination | Keep | — |
| 9 State notices | Keep California 1789.3 | Others only point to the privacy policy. |
| 10 General | Keep | Governing law (lawyer). Accessibility clause optional. |
| 11 Arbitration | Decide (lawyer) | A lot of machinery for a solo game, and not enforceable against EU/UK consumers. Probably skip; at least not Option B (AI arbitration). |
| **Not in template: Virtual items** | Add | Cash, diamonds and items are a licence, not property; no cash value; can't be transferred or exchanged; Apple handles payments and refunds; Restore Purchases restores non-consumables. |
| **Not in template: Ending the game** | Add | What happens to Nonna's Plus and diamonds if the game is withdrawn. |

**Copy to check with it:** the store card says Nonna's Plus is "Pay once. Yours forever." (`src/content/copy/home/store-copy.ts:30`). "Forever" is a promise the Terms can't keep if the game is ever withdrawn. Consider "Pay once. No subscription."

## Docs housekeeping
- `docs/specs/PRIVACY-POLICY-DRAFT.md` is stale: the live text in `site/privacy/` has moved on (vendors named, opt-out switch). Mark the draft *superseded* or delete it, so no one edits the wrong copy.
- `docs/specs/APP-PRIVACY-LABEL-AND-AGE-RATING.md`, action list: "Update §2(c)" and "scan scene text" are done (see `site/privacy/` and `docs/STORE-LISTING.md`); tick them.
- The same spec says to set `tagForChildDirectedTreatment = false` and a maximum ad content rating. The code doesn't call `mobileAds().setRequestConfiguration(...)`. §7 of the policy relies on it. *(code change)*
- Add Terms URL and the Settings link to `docs/build/LAUNCH-TRACK.md` and `docs/STORE-LISTING.md` if the Terms page is made.
- The templates are CC0; no attribution is needed. General Legal asks that their footnote be kept when reproducing a document whole; we'd be adapting clauses, so a note in the commit is enough.
