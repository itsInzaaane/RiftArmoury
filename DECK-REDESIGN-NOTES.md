# My Decks — Visual refresh (v1.35.3 release)

**Baseline:** RiftArmoury v1.35.2 (complete packaged source). Additive, presentation-only changes.

## Scope
- New responsive library cards built around Legend artwork with status chips.
- At-a-glance counts for saved decks, fully assigned decks, decks with available Bulk, decks needing cards.
- Local search and deck-status filter with no data writes.
- Readable section requirement counts (Legend, Champion, Main, Runes, Battlefields). These use an indicative standard-1v1 guide rather than being presented as a legality verdict.
- Refreshed deck detail header with artwork and physical allocation progress, while keeping current save, card assignment, and TXT import/export actions untouched.
- No Workshop feature development; original Workshop remains unchanged, and the planned extra Workshop bottom tab is not included in this draft.
- No inventory schema/localStorage key changes.

## Files changed
- Added `features-decks-refresh.js` and `features-decks-refresh.css`.
- `index.html` loads both files in the working copy.
- `service-worker.js` precaches both in this working copy.

## Testing
- Isolated Chromium tests run at mobile 390px and desktop 1280px.
- Verified two created deck records persist through storage readback.
- Verified search filters, opening deck, Save Deck and auto-assign controls, returning to library.
- Verified visual refresh leaves collection stock unaltered.
- JavaScript syntax check passed.

## Before release
- Included the previously staged crop-dimming and Strategic Role Evidence preview fixes.
- Ran listed offline and Chromium regression tests. Real Android PWA verification remains unavailable.
- ZIP requested and prepared.
