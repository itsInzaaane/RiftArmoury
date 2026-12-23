# RiftArmoury v1.35.3 — Pre-ZIP QA Report

## Tested scope
- Mobile (390 × 844) and desktop (1280 × 900) My Decks display.
- Creating two decks, requirements and local storage readback; no physical stock mutation.
- Deck library search/filter, deck opening, Save Deck and Auto-Assign controls, and return navigation.
- Strategic Role Explorer artwork one-tap preview, close/reopen repeatedly, Role Evidence full-card preview, return to Role Evidence.
- Crop frame overlay containment (`overflow:hidden`) on image holder.
- JavaScript syntax across all release `.js` files.
- Card-effect tagger (56 roles, 36 test cases), synergy engine, cache store, Rune exact-art matching.
- v1.35.2 role editor, migration, controlled local save failure, saved state readback.
- v1.34.2 storage-quota recovery, artwork settings, save failure warnings/retry.
- v1.32 deck requirements, banned/allowed checks, Bulk allocation, Android navigation and Rune tile tests.
- v1.33 Workshop compatibility; v1.35 Synergy, comparisons, generator and online adaptation.
- ZIP integrity and deployment asset references.

## Release boundaries
- Uses v1.35.2 as the functionality baseline plus the deck visual refresh and two previously staged UI fixes.
- No standalone Workshop tab or new Workshop features. The existing Workshop stays available as before.
- Same localStorage key and database structure; no inventory migration is required.
- Artwork loads from catalogue URLs and may not display when offline/unavailable.
- No live installed Android verification, real remote-feed audit or independent official legality certification.

## Test environment
Scripted isolated Chromium with offline catalogue and browser-storage fixtures; useful for local interactions but not a replacement for testing the deployed PWA on the user's phone.
