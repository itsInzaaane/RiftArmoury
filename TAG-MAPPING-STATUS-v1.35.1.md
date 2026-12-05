# RiftArmoury v1.35.1 — Riftbound card-tag matching (release build)

## Implemented in working copy

- 56 Riftbound-specific **card effect** matchers across 7 categories.
- 28 keyword candidates extracted from appropriate printed keyword headings, brackets, or explicit keyword metadata.
- 11 deck-context labels defined, emitted conservatively when a selected deck and supporting card relationships are known. No forced context labels.
- Text-linked evidence and source indicator appear beside suggested effect tags, including conditional results and missing-ability warnings.
- **Riftbound Tags** view in Deck Workshop with category filtering, card search, exact card previews, per-tag explanations, and CSV export of loaded mapping.
- Read-only catalogue and user records. No Bulk allocations, inventory changes, role overrides, or manual tag migration.
- Original v1.35 branding, app features, and local storage key preserved.

## Validation

- Unit tests: short-form draw, Jinx hand-size draw, Sona Rune Refresh, on-play effects vs spellcast triggers, opponent actor/recipient, Conquer/Hold, token creation, trash/banish, rune recycle/refresh, bracketed keywords, missing data, conditional context.
- Offline Chromium mobile test: real-card text fixtures are classified, filtering works, card details show evidence, missing text is not classified, CSV export is available and no user data changes occur.
- Existing v1.35 synergy engine, v1.33 role overrides, and v1.34.2 browser-storage/quota tests also passed.

## Limits and remaining QA

- The application obtains its public card catalogue **at runtime** from remote/community sources. The complete live dataset could not be downloaded in this offline development environment. This staging build therefore **cannot claim that all current printings have been classified or reviewed**.
- The card sample CSV contains ten real cards selected from public Riot errata/rules pages or community references. It is an example, **not** the complete mapped database.
- Printed effects are pattern-matched; they are not authoritative rule interpretations. Ambiguous abilities need review. Missing text stays unclassified.
- The new effect layer is kept separate from the previous 27 strategic roles. Migrating the older manual roles and changing recommendation weights requires a later supervised upgrade after catalogue-wide QA.
- This report accompanies the v1.35.1 ZIP release.

## Files

- `riftbound-tags-v1351.js` — matcher, keyword and deck-context tag definitions
- `features-v1351-tags.js` and `.css` — read-only card details / tag explorer
- `RiftArmoury-v1.35.1-Card-Tag-Mapping-Preview.csv` — sample classifications
- `tests/test_riftbound_tags_v1351.cjs`, `tests/test_v1351_tag_browser.py` — automated tests
