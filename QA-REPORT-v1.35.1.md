# RiftArmoury 1.35.1 — Packaging QA (5 December 2026)

## Source / packaging
- Complete baseline: `RiftArmoury-v1.35-Full-Advanced-Synergy-and-Deck-Intelligence.zip`, with the v1.35.1 tag modules merged in.
- The staged folder was missing its JavaScript/CSS modules; they were reconstructed and tested before packaging instead of releasing broken references.
- Site source file and service-worker shell/cache bumped to 1.35.1.
- Branding, PNG files, collection storage key `riftvault-local-v1` and existing app modules carried forward unchanged.

## PASS
- All app `.js` files pass `node --check`.
- `test_v1351_tags.cjs`: 56 effect tags, 28 keyword candidates, 11 context labels; 36 effect and anti-false-positive cases pass, including opposing draw, spellcast payoffs, conditional conquer and Rune effects.
- Existing Node tests: `test_exact_rune_art.cjs`, `test_linked_rune_art_v131.cjs`, `test_v131_manual_and_bans.cjs`, `test_v1342_public_cache.cjs`, and `test_v135_synergy_engine.cjs`.
- `test_v1351_browser.py`: isolated Chromium mobile display, Workshop Tag Explorer navigation, filter/search UI, source evidence modal, CSV export, read-only tag browsing, mock-localStorage deck save/readback, and no uncaught page errors.
- PWA shell manifest file existence and ZIP CRC check.

## Environment limitations
- The controlled browser **blocks opening local websites** (`ERR_BLOCKED_BY_ADMINISTRATOR`). The mobile test uses actual inline scripts inside an isolated Chromium document with a storage shim; it is not a real GitHub Pages deployment or an actual refresh test.
- No live full-catalogue audit, official errata synchronization proof, physical Android PWA validation or live remote card-data/price availability test was possible.
- Only currently loaded public/community ability text is classified. The 10-card CSV is illustrative and may need further review. Some effect rules will require refinement from real card wording.
- The existing 27-role Deck Doctor recommender has **not** been converted to the new effect tags; manual roles remain intact pending supervised migration.

## User acceptance checks after install
Export JSON backup; update GitHub Pages; reload installed app; confirm tagged cards; create deck and add requirement; refresh and verify; change homepage crop and refresh; inspect any storage warning; optionally export tag CSV.
