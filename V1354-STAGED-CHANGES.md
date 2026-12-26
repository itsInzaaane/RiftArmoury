# RiftArmoury v1.35.4 — Staged usability update (NO ZIP)

## Included

- **Shorter Decks UI:** Repetitive deck row location text hidden (counts remain in columns); concise assignment statuses; replace descriptive guides with contextual `i` information dialogs. Important save failures remain prominently visible.
- **Advanced Inventory search:** Combine name / collector code search with multi-set selection, card type, domain, and Energy/Power minimum and maximum filters. Uncertain/missing costs are not treated as zero; filters apply to *owned* printing+finish records. Reset controls; set browser and existing sort untouched.
- **Deck library ordering:** Up/down buttons outside the deck-opening button, keyboard/touch-compatible; preferences saved separately from owned stock and deck records. Reordering disabled while searching/filtering to avoid surprises. **Star one saved deck as Main Deck:** tapping ☆ pins it to the first position immediately and across refreshes; ★ removes that selection; starring another deck changes the main selection. The star remains usable even while searching, and starred deck cannot be displaced by ↑↓. Unstarring leaves its current position intact. These are display preferences only, and no deck section, card or inventory content is altered.
- **Within-deck display:** Main Deck comes first by default, then Legend, Champion, Runes, Battlefields, Sideboard. No section-order controls: ordering refers to the list of separate saved decks. The Rune configuration editor stays below deck card listings.
- **Workshop remains paused.** Original logo and dark-blue palette preserved.

## Tests run in isolated Chromium

- `tests/test_v1354_usability.py`: PASS at 390px mobile and 1280px desktop: multi-set and combined filter logic; unknown costs excluded by cost filters; info popup open/close; deck library order persisted in localStorage; Main Deck fixed first with no section-reorder UI; viewport overflow check.
- `tests/test_deck_visual_refresh.py`: PASS at mobile/desktop sizes.
- `tests/test_v1353_ui_fixes.py`: PASS for repeatable card preview, artwork crop clipping, and stock integrity.
- `tests/test_v1342_storage_regression.py`: PASS simulated quota pressure and verified data saves/retries.
- `tests/test_v1351_tags.cjs`: PASS (36 matcher cases).
- `tests/test_exact_rune_art.cjs`: PASS exact Rune art.
- `tests/test_v1342_public_cache.cjs`: PASS cache separation.
- JS syntax and offline shell references verified.

**Not yet tested:** installed Android PWA/GitHub Pages, remote catalogue feeds. Full release regression should run before ZIP upon explicit request.
