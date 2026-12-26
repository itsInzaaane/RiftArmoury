# RiftArmoury v1.35.4 — Pre-ZIP QA report

## Scope
Full app based on v1.35.3. v1.35.4 adds app-wide contextual help, advanced Inventory filters, one-star primary deck and user-defined deck order, Main Deck first in deck sections, browser-native layered Back navigation, and Subtle & Premium transitions with a disable setting. Existing branding, data key, stock, deck allocations and paused Workshop functionality are preserved.

## Passed tests (offline and isolated Chromium)

| Test | Result |
|---|---|
| `tests/test_v1354_usability.py` (390px, 1280px) | PASS: combined set/type/domain/cost filters, unknown costs excluded, help dialog, deck display order, Main Deck first, no stock mutation, viewport fit |
| `tests/test_v1354_primary_star.py` (390px, 1280px) | PASS: single starred deck, pin-to-top, switching, persistence, failed-save rollback, stock unchanged |
| `tests/test_v1354_navigation_motion.py` (390px, 1280px) | PASS: browser History Back/Forward, help close, menu/card dialogs, deck detail return, page-level info for all routes, motion setting and reduced-motion CSS |
| `tests/test_v1354_unsaved_navigation.py` | PASS: unsaved Strategic Role editor Back cancel / confirm; returns to parent card |
| `tests/test_deck_visual_refresh.py` | PASS: saved deck library UI & stock integrity on mobile and desktop |
| `tests/test_v1353_ui_fixes.py` | PASS: repeatable card preview, crop dimming limited to artwork, inventory integrity |
| `tests/test_v1342_storage_regression.py` | PASS: simulated reload & localStorage quota failure/retry; decks/artwork retained |
| `tests/test_v1352_roles_browser.py` | PASS: 56 roles, manual override/migration, storage failure rollback |
| `tests/test_v1351_browser.py` | PASS: role explorer mobile UI & search, stock read-only |
| `tests/test_v135_synergy_engine.cjs` | PASS: actor, trigger and deck-effect detection |
| `tests/test_v1351_tags.cjs` | PASS: 36 matching/negative cases |
| `tests/test_exact_rune_art.cjs` | PASS: exact Rune artwork and finish safety |
| `tests/test_v1342_public_cache.cjs` | PASS: public-card caches separate from inventory |
| `tests/test_v135_generation.py` | PASS: generated deck legality examples, deck save, Doctor recommendation path |
| `tests/test_v135_adaptation.py` / `test_v134_adaptation.py` | PASS: public deck provenance and physical-stock independence |
| `tests/test_v133_workshop.py` | PASS: existing Workshop, costs, legal substitutions, snapshots |
| `tests/test_v135_browser.py` | PASS: synergy, comparison, missing card tracking, note simulated reload |
| `tests/test_v1334_role_fix.py`, `test_v1333_roles.py` | PASS: role tagging/editor and legacy migration |
| `tests/test_v132_integration.py` | PASS: legacy card limits, card assignment and Back navigation |
| JS `node --check`, asset references, archive integrity | PASS |

## Not fully verified / limitations

- A separate combined run of an older `test_v134_workflows.py` exceeded the available execution window; its generation, storage and adaptation paths were covered by passing focused tests above. The run was not treated as a pass.
- An attempted full `page.reload()` test of a mocked local HTTPS URL was blocked with `net::ERR_BLOCKED_BY_ADMINISTRATOR`; therefore only **simulated reload** tests and History API navigation tests were possible.
- Android system gesture Back, real camera permissions, live external card providers, live GitHub Pages deployment and remote catalogue-wide classification require validation on the user's device.
- These tests do not certify tournament legality or guarantee all online card data is complete.

## Deployment safety

Before replacing deployed files, export JSON using the current working version. Keep the existing website domain/path and do not clear browser storage. PWA shell cache was versioned to `riftvault-shell-1.35.4-premium`; HTML script/style cache-busting versions were updated to 1.35.4.
