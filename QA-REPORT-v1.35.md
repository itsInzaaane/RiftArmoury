# RiftArmoury v1.35 — Pre-package verification

**Result:** PASS for scripted checks and controlled Chromium integration tests; see limitations below.

## Tests executed

- `node --check` — every shipped JavaScript file
- `node tests/test_v135_synergy_engine.cjs` — self/opponent action, `Draw 1`, event-vs-effect detection, direct and strategic relationships, conditional 3-card chains, explicit possible anti-synergy, unknown data and swap-scoring sanity
- `python tests/test_v135_browser.py` — mobile Synergy Explorer, source evidence, focused pair search, comparative requirements, shared Bulk shortage calculation, zero stock changes, optional private notes, persistence after controlled reload, Deck Doctor integration
- `python tests/test_v135_generation.py` — v1.35 integrated generation with 40 Main/Chosen Champion, 12 Runes, three Battlefields, independent deck creation, no stock allocation; card explanations and artwork-manager regression
- `python tests/test_v135_adaptation.py` — TXT attribution, preserved reference data, legal-requirement checks, no allocations, artwork crop controls
- Existing tests for scanner/manual entry, exact Rune printing variants, domain restrictions, bannings, Android Back handling, card preview, role editing, printed cost curves, v1.34 generation/adaptation and v1.34.2 save/quota/warning recovery
- Static verification: `index.html` script/CSS paths, PWA offline cache list, icon/logo hash equality with v1.34.2, unchanged localStorage collection key, ZIP CRC integrity

## Packaging checks

- All required app scripts, CSS, images, manifest, default rules data, and original brand/logo assets included.
- New PWA cache: `riftvault-shell-v1.35`; all asset query versions updated to 1.35.
- `riftvault-local-v1` collection storage key preserved.
- No card allocations by synergy analysis, generator, adapter, comparisons, or deck analysis.

## Known limitations

- Cannot perform real Samsung/Android PWA refresh, camera permission and live network endpoint checks in this sandbox.
- Browser fixture reload reconstructs the app from persisted JSON rather than navigating to a real hosted URL. The local test web server is blocked in this environment.
- Complex/ambiguous ability text and game-specific trigger precedence can require manual validation; recommendations are not judge rulings or win-rate forecasts.
- Card-data freshness, Riot API compliance, official ban list and all errata are not independently verified by these tests. Always check the official rules hub before competitive play.
