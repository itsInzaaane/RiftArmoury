# RiftArmoury v1.35.4 — Subtle & Premium Usability Update

**Update over v1.35.3.** The full inventory/deck app is included, with the existing logo, blue palette, and local collection storage key `riftvault-local-v1` unchanged.

### New in 1.35.4

- **Subtle & Premium motion**: short page slide/fade and reverse Back transitions, smooth dialogs and card interactions; switch off under **Settings & Backup → App animations**; OS Reduce Motion is honoured.
- **Contextual `i` help on every major page**, with dedicated details for card dialogs, artwork, scanner, decks, roles, workshop, settings, and counter. Critical storage errors still remain visibly displayed.
- **More natural Android browser Back:** help layers and card modals close first, returning to previously visited tabs/decks; original scroll position is restored when supported; scanner camera stops when exiting Scanner. Unsaved Strategic Role changes prompt before leaving. The on-screen Back arrow uses browser history rather than adding redundant steps.
- **Advanced Inventory filters**: select multiple sets, card type, domain, Energy range and Power range alongside existing name/code search and sorting. Unknown card costs do not count as zero.
- **Reorder saved decks** using ↑ and ↓. Star exactly one saved deck as your Main/Favourite deck and it pins to the top; those preferences persist locally across refreshes. Decklist/card allocations never change when arranging decks.
- **Within-deck display:** Main Deck appears first (this is separate from favourite-deck ordering); no unnecessary section-order controls.
- **Workshop development remains paused.** Existing Workshop features are retained unchanged except for shared navigation/help/transition support.

### Important upgrade instructions

1. Export a **JSON backup** from the installed app before uploading new files.
2. Extract the ZIP and deploy its **entire contents** to the same GitHub Pages root, replacing all previously deployed assets.
3. Let GitHub Pages finish deploying. Reload the app, keeping the same browser origin so existing local inventory remains available.
4. Verify a saved deck, its card assignments, an Inventory search, the star pin, and Android Back. Never clear site data or uninstall before backing up.
5. If storage reports **unsaved changes**, export JSON immediately and use Retry Save; do not refresh until saved.

### Test status

See `QA-REPORT-v1.35.4.md`. Automated offline and isolated Chromium tests passed for app navigation, modal history, unsaved editor guards, saved deck ordering, filters, storage quota recovery, role editing, and core legacy functionality. The sandbox **does not permit true local/HTTPS page navigation or an installed Android PWA test**. Real-device refresh and camera tests must be performed after deployment.

---

# RiftArmoury v1.35.3 — My Decks Visual Refresh

This is the complete GitHub Pages deployment package, built on v1.35.2. It introduces an artwork-led **My Decks** library and updated deck detail header. Workshop development remains paused; **this release does not add a separate Workshop tab** or change the existing intelligent-deck tools.

## What's new
- Responsive Legend-art deck tiles, search and completion filters.
- Visible deck requirement counts for Legend, Chosen Champion, Main Deck, Runes and Battlefields; these are informational, **not a legality certification**.
- Physical-card assignment progress and quick summaries for saved, fully assigned, Bulk-available and short decks.
- Refreshed deck-detail hero that retains all existing card assignment, Save Deck and deck editing controls.
- Homepage crop-area dimming now stays clipped within its image.
- Strategic Role Explorer artwork opens a full-card preview on one tap; Role Evidence includes a full-art button and returns to evidence after closing the preview.

## Installation and data safety
1. Export a current **JSON backup** from your existing app.
2. Extract this ZIP and upload the files to the same GitHub Pages repository and path. Do not upload the ZIP itself.
3. Commit and wait for GitHub Pages deployment. Reopen or refresh the same website URL.
4. Verify a deck's cards and assignments, Save Deck, and artwork settings survive a refresh.
5. Do **not** clear browser data, change domain/origin, or uninstall before confirming your data.

This package retains the localStorage collection key **`riftvault-local-v1`**. It does not intentionally change inventory, decks, card roles, physical allocations, original logo or blue theme.

## Test results and limitations
See `QA-REPORT-v1.35.3.md`. Scripted Chromium checks and offline regression suites passed. Real installed Android/PWA behaviour and remote catalogue images were not independently verified.

---

# RiftArmoury v1.35.2 — Unified Riftbound Strategic Roles

This is the complete GitHub Pages/PWA application release built on v1.35.1. The old 27 generic roles have been replaced in the **running app** with the 56 Riftbound-specific effect roles across seven categories. The old classification JavaScript is no longer loaded; original *user data* is retained for migration and backup compatibility.

## New in v1.35.2

- One shared role API throughout Card Details, the grouped Edit Roles interface, Deck Workshop, Synergy Explorer, deck comparison, Deck Doctor, deck generation, and online adaptation.
- Search the Strategic Roles Explorer by collector code, card name, role/category, domain, type, known Energy cost and data/migration status.
- Review role evidence, manual additions/removals, missing ability text, legacy 27-role records awaiting manual interpretation, and changes suggested by refreshed card text.
- Safe migration: only **Card Draw, Direct Damage, Healing, Cost Reduction, Unit Generation** transfer directly from older manually selected roles. Broad roles such as Synergy, Removal, Late Game, and Tempo must be reviewed. Existing legacy data is never deleted.
- New role settings live inside the existing local JSON backup under `cardInsights.<card identity>.riftboundRolesV1352`; compatible printings share card identity while retaining exact artwork/collector code.
- Saving and resetting roles verifies localStorage writes. A rejected storage write must not confirm success or destroy the previous role settings.
- Negative Might effects no longer receive false-positive Might Buff suggestions.
- Original blue logo/theme, scanner, collection, homepage artwork, optional Bulk allocation, deck history and older v1.34.2 storage protection preserved.

**Install:** Back up your inventory via **Export JSON** first; extract the ZIP and replace the files in your existing GitHub Pages repository. Keep the same site origin and do **not** clear site data. After deploying, check that your decks, allocations, homepage crop and manual roles remain after refresh. Check **Deck Workshop → Strategic Roles** to review ambiguous old role assignments.

**Verification:** See `QA-REPORT-v1.35.2.md`. Testing was with offline synthetic card-data fixtures, including isolated Chromium browser reload simulations, not a live Android deployment or a full audit of the remote card catalogue. This is a heuristic role system, not official Riftbound rulings.

---

## Previous v1.35.1 release notes (historical)

# RiftArmoury v1.35.1 — Riftbound-specific Card Tag Explorer

**Additive update over the complete v1.35 build.** This release retains the existing visual design, scanning, inventory, saved decks, physical allocations, art manager and v1.34.2 verified saving logic.

## New in 1.35.1

- **56 Riftbound-oriented effect tags** across Battlefield & Scoring; Combat & Interaction; Hand & Main Deck; Trash & Recursion; Runes, Energy & Power; Units, Tokens & Gear; and Special Mechanics & Triggers.
- **28 printed-keyword candidates**, displayed separately from effect tags, plus **11 optional deck-context label definitions**. Context labels are conservative and are not automatically assigned without supporting deck context.
- **Riftbound Tags** under **My Decks → Deck Workshop**: filter by category/tag, search card names and collector codes, inspect exact card images, and export the currently loaded mapping to CSV.
- Card Details shows supported tag evidence and warns about missing text; this release **does not overwrite manual 27-role tags** or silently migrate them.
- Automated tests for self vs opponent actions, Conquer/Hold, short-form draw, Runes, conditionals and text-linked matches.
- PWA cache version and HTML asset references updated to 1.35.1 so installed copies fetch the new tag assets.

## Important limits

This is **not a completed official catalogue-wide tag audit**. The app downloads its community/public card text at runtime; individual match results are heuristic and can be incomplete or wrong. The bundled ten-card CSV is an illustrative reference, not an authoritative validated database. Full catalogue-wide verification and replacement of the old 27 strategic roles in Deck Doctor are **not included**. The existing v1.35 Deck Doctor and generator use their previous legacy role logic.

## Upgrade

1. **Export a JSON collection backup** from your installed app before updating.
2. Extract the ZIP and replace the files in your existing GitHub Pages repository, preserving your established URL and storage origin.
3. Commit and let GitHub Pages deploy, then reopen your installed web app. **Do not clear site storage or uninstall before backing up.**
4. Go to **Deck Workshop → Riftbound Tags**. Confirm a loaded card shows matched effects if usable ability text exists. Create a deck or edit a homepage crop, refresh, and verify it is saved.

## QA caveat

JavaScript syntax, tag classifier tests, existing Node regressions, and an isolated Chromium mobile UI smoke test passed. The browser execution environment blocked local URL navigation; the Chromium test injects the actual application scripts into a blank document with a temporary localStorage shim. It **does not substitute for verifying actual Android installation, real browser reload, cache updates, or live remote feeds on your device**. See `QA-REPORT-v1.35.1.md`.

---

# RiftArmoury v1.35 — Advanced Synergy & Deck Intelligence (Full App)

This **complete v1.35 update** extends v1.34.2. All original app files, locked logo/icons, navy-blue theme, scanner, printings, Rune galleries, existing allocation workflows, intelligent deck generation, Deck Doctor, online TXT adaptations, homepage artwork manager, and the **v1.34.2 storage-quota repair** remain included.

**BEFORE INSTALLING: Export a JSON backup on your currently working phone.** Keep the existing GitHub Pages URL, upload the **entire extracted folder's contents** over your prior app, and do not clear site data or uninstall the PWA. Your collection remains local to the original browser/site origin; there is no device sync. The localStorage collection key is still `riftvault-local-v1`; the new release does **not** rename it or automatically reallocate any physical cards.

## New in v1.35

- **Advanced Card Synergy Engine:** Parses available ability text into self-generated actions, triggering conditions and explicit opponent events. Supports short instructions such as `Draw 1`. Distinguishes `your opponent draws` from self card draw, so a keyword mention alone no longer earns a direct self-draw synergy. It can report **direct, conditional, inferred strategic and potential-conflict** relationships with supporting source text, but cannot adjudicate complex priority/timing rulings.
- **Legend / Champion / card-to-card interactions:** Includes the Legend and Chosen Champion in relationship analysis; recognises enabling and payoff relationships, potential three-card chains, key supporting strategic roles, and limited explicit anti-synergy (e.g., a self-imposed attack restriction conflicting with pressure-dependent cards). All are labelled **possible**, not guaranteed combos.
- **Deck Doctor and Deck Generator integration:** Candidate replacements are evaluated for their effect on existing card relationships as well as roles, Energy, and selected goals. Deck Doctor preserves the user’s **Overall improvement** default and locked cards. Online deck adaptation also considers the same relationship information. New recommendations are suggestions only, **never physical card allocations**.
- **Synergy Explorer:** Inside My Decks → Deck Workshop, select a saved deck, inspect pairs and evidence, focus on one card, or manually search another known card to evaluate potential partners. Missing text and costs are visible rather than silently guessed.
- **Compare Decks:** Compare saved decklist requirements side by side, including different card quantities, average known Energy, complete Energy/Power distributions, strategic role coverage and potential interaction counts. A synergy count is **not** a predicted win rate.
- **Missing Cards:** View unfilled deck requirements across all saved decks, alongside currently allocated quantities, copies available from Bulk and genuine shortages. Counts a **shared Bulk pool once** across decks, in their current deck-library order; this report **does not reserve or move cards**.
- **Private Testing Journal:** Add qualitative observations to any existing deck, with confirmed storage readback. Notes are included in the existing JSON backup and remain on-device. No public statistics, online collection, gameplay simulator or automated win-rate calculation.
- **Role detector correction:** The old automatic Card Draw matcher no longer tags a card for self-draw just because the opponent draws. Multi-role user overrides are retained and shared between inventory and Deck Workshop.
- **Mobile layout:** New views use the existing navy-blue styling, with collapsible evidence, responsive cards and scrollable comparison tables. Original branding and icons remain exactly unchanged.

## Important notes on capability and accuracy

The engine is a **deterministic local heuristic**, not a generative AI model, an authoritative rules interpreter, or a complete natural-language parser. Printed text and cost information may come from public/community catalogues. "Text-linked" means the available text suggests an enabling relationship, **not** that a judge has confirmed exact timing and targeting. The app distinguishes missing text and inferred strategic relationships. Complex unusual effects can still be misclassified and should be reviewed manually.

Constructed legality uses the existing best-effort validator, which may not cover every special exception or the newest Riot API data. Verify competitive legality, errata and current restrictions at https://playriftbound.com/en-us/rules-hub/. This tool does not automatically discover decks across community sites and does not simulate games.

## Where to find the new features

Go to **My Decks → Deck Workshop** and choose **Synergy Explorer**, **Compare Decks**, **Missing Cards**, or **Testing Journal**. The existing **Create Deck**, **Adapt Online**, and **Deck Doctor** also use the new synergy engine without changing their stock-allocation rules. Normal deck modifications still use the existing editor and verified storage routines.

## Pre-ZIP debugging completed for this release

1. `node --check` passed on all shipped JavaScript files.
2. v1.35 pure engine tests cover opponent versus self, triggers versus produced effects, `Draw 1`, verified text-linked examples, inferred/conditional labels, missing ability data, three-card chains, potential restriction conflicts and swap deltas.
3. v1.35 Chromium UI fixture tests exercise Synergy Explorer, evidence, pairing, comparison, a shared Bulk pool, manual notes, simulated persistence after reload, and Deck Doctor with **unchanged stock and physical allocations**.
4. v1.35 Chromium generator and TXT adaptation tests verify complete deck requirements, no inventory allocation, source attribution, and working homepage art controls.
5. Retained v1.31–v1.34.2 regression tests validate scanner/manual input, exact Rune artwork, Android history navigation, role editing/overrides, resource curves, bans, quota recovery, storage-failure warning deduplication, deck saves, and artwork crop persistence.
6. Verified new stylesheet/script references, PWA shell cache version `riftvault-shell-v1.35`, required app assets, package integrity and logo identity.

**Testing limitation:** The sandbox cannot navigate its local test web server, so refresh persistence was tested by reconstructing browser state from saved bytes rather than an actual live website reload. Actual Samsung/Android PWA behaviour, remote data-feed reachability, card-image network responses and official rules/API consistency still require on-device/live verification. Export a JSON backup before installing, then test a deck + notes + artwork after refresh.

---

## Retained v1.34.2 instructions and storage repair


This is a **complete app update** for the personal, locally stored RiftArmoury Riftbound collection application. It builds on v1.33.4 and includes the original scanner, inventory, exact-printing artwork, deck builder and allocation prompts, Rules Library, ban-list, automatic printed-cost resource curves, card preview, 27-role editor, and Android Back navigation.

**Important:** Create a JSON backup from your current installation before upgrading. This package retains the `riftvault-local-v1` inventory storage key and the existing blue theme, logo and icon files. Your data remains in your installed browser's local storage; changing the site origin or browser can require restoring your JSON backup. Updating files does not upload your collection to GitHub.

## Critical v1.34.2 fix — full storage and repeated toast alerts

The v1.34 screenshot showing many copies of **“Unable to save locally”** comes from the app repeatedly attempting to write its entire collection to `localStorage` after a write fails. The v1.34 homepage crop editor also tried a full save on **every slider input**, generating a stack of toasts. An important trigger can be browser storage quota: public card catalogue, ability/role data, printed costs and price caches occupied space needed for irreplaceable collection data. The exact device-specific quota cause cannot be determined from a screenshot alone.

**Changes in v1.34.2:**

- **Public card-data caches move to IndexedDB**, separate from the small, critical `riftvault-local-v1` localStorage collection. Existing cached records are copied and read back before their old localStorage copies are removed. If IndexedDB is unavailable, the app can evict only *re-downloadable* public caches when a collection write hits quota.
- **No rapid autosave on every crop-slider movement:** positions and live previews update immediately; persistence is debounced to 500 ms after activity, or flushed on pointer release, selecting a different artwork, switching layout, or pressing **Save artwork settings**.
- **Never say homepage art was saved if the write failed.** The artwork manager stays open and keeps the values visible for a retry.
- **No more overlapping error-toast avalanche:** duplicate messages are suppressed, and only one persistent save-failure banner remains with **Export JSON now** and **Retry save** controls. This banner cannot be dismissed by an ordinary toast timeout; it disappears after a verified successful write.
- **Fewer collection writes on bulk deck assignment:** automatic assignment and the deck import assignment prompt commit their allocation batch together rather than writing one full collection for each copy.
- Existing deck/autosave verification, manual **Save Deck** button, no-allocation generation and backwards-compatible data key are retained from the v1.34.1 working changes.
- Bumped JavaScript/CSS URL versions and offline service-worker shell from v1.34.1 to **v1.34.2** to avoid stale installed files.

**Before updating:** While your current installation still opens, use **Settings & Backup → Download JSON** (or the ↧ button). Keep this backup outside the browser. **Do not clear site data or uninstall the PWA**; either could erase local inventories and snapshots. Updating the repository is safe only for the **same GitHub Pages URL/origin**. Test the update by creating a deck, adding one card requirement, pressing Save Deck, refreshing and inspecting the same deck; then choose an artwork, crop it, save and refresh.

**Scope of verification:** Older feature regression tests and new Chromium offline fixture tests passed. The new tests simulate a full 5 MiB localStorage store, reconstruct the app from persisted JSON for a reload test, test artwork saving, then inject an unrecoverable storage error and check that warnings do not pile up. This environment blocked direct navigation to a local test server, so a real on-device Android/PWA refresh and actual remote feed connectivity were **not** independently verified. If a collection is itself larger than the available localStorage quota even after public cache eviction, v1.34.2 will still warn and require exporting JSON; it does not silently delete any saved user data.

## Deck Save & Persistence Repair retained from v1.34.1

- **My Decks → Open Deck → Save Deck** is now available in addition to automatic saving when you add, edit, assign or unassign cards.
- Every collection/deck save is verified by reading back the exact stored payload. The app only reports a successful save after verification; the Deck Manager shows a persistent **Unsaved changes** warning if a save fails.
- If the browser refuses a save due to a storage-quota error, RiftArmoury retries after deleting *re-downloadable* card/price metadata caches. It never removes your inventory, deck data, snapshots, or personal overrides to free space.
- Failed saves show a red warning and request confirmation if you try to close or refresh the page while edits are unsaved. Export a current JSON backup before leaving that page.
- Generated deck proposals remain in same-tab session storage until successfully saved; the Save as new decklist action verifies persistence.
- The PWA shell cache and script URLs are updated to v1.34.2 so new deploys no longer reuse the v1.34.0 / v1.34.1 page scripts.

**This patch cannot recreate a deck that was already lost before it was saved.** Check existing JSON backups or automatic snapshots. User data stays in the same `riftvault-local-v1` storage key; this release does not upload data to GitHub or synchronise devices.

**How to test after upgrading:** open My Decks, create a deck, add a test card, press Save Deck and confirm the success notice. Refresh the site and check the deck and card remain. If any save fails, do not refresh; download a JSON backup before troubleshooting browser storage.

## Highlights retained from v1.34

### Create Intelligent Deck

Open **My Decks → Deck Workshop → Create Deck**. Select a Legend, playstyle (Aggro, Midrange, Control, Combo, Balanced), strategic focus, and variation. The generator searches the full available card catalogue, applies the existing Legend/domain, copy-limit and banned-card filters, and proposes a Chosen Champion, 40-card Main Deck including Champion, 12 Runes and three different Battlefields where adequate verified data exists. You can require particular cards or exclude unwanted cards. The resulting proposal shows resource curves, role coverage, an explanation of the potential strategy and an independent rules/data checklist.

**It does not consult Bulk inventory** while generating. Saving creates a separate decklist with empty physical allocations. Missing catalogue data or legality uncertainty is shown as a warning, not hidden.

### Deck Doctor

Choose **Deck Doctor** in the Workshop to analyse one of your saved decks. The default goal is **Overall improvement**, with other goals for aggression, defence, consistency, synergy, late game and battlefield control. Lock cards you do not want removed, choose a maximum number of suggested swaps, and review specific additions/removals. Suggestions show role/cost information and card previews. Accept or reject changes and save as a **separate revised decklist** without moving physical stock.

Analysis is a deterministic, explainable heuristic, not a competitive strength prediction or simulation. If no defensible swap can be found, the app says so.

### Adapt Online Deck

Choose **Adapt Online**. Paste a compatible six-section TXT decklist, or load a local `.txt` export. Record the source platform (such as RiftAtlas, Riftools or Riftbound Zone), creator and optional HTTPS source link. The original source and original decklist are preserved in the saved deck metadata for attribution. Choose an adaptation approach and improvement goal, optionally lock key cards, inspect the source and proposed change, and save separately. **No inventory is allocated.**

This release does **not** scrape websites, retrieve an arbitrary shared URL, or claim access to a community API. The original TXT must be supplied by the user. A link alone is saved for attribution, not treated as an importable decklist. Official tournament legality and live online card-source coverage are not guaranteed.

### Strategic roles and explanations

All **27 chosen roles** remain selectable with multiple roles per card and shared saved overrides in Inventory and Deck Workshop. Automatic detection now recognises additional patterns, including short-form text like `Draw 1`, explicit defence, offensive support, resource support, battlefield control, synergy conditions, combo conditions and certain tempo effects. For less direct roles (for example Early Pressure, Midgame Threat, Late Game), the v1.34 Workshop uses additional card-cost, ability and deck-context signals. These are best-effort inferences with no made-up printed abilities.

You can use **Why?** on a generated card, or **Why not this card?** to inspect role, resource, exclusion, domain, copy-limit or other visible reasons. Available ability text and incomplete metadata are identified rather than fabricated. Printed abilities can be ambiguous; you remain able to edit roles manually.

### Homepage Artwork Manager

Open **Home → Customise artwork**. Search card names, sets and collector codes, choose as many card artworks as you like for a random rotating homepage image, and manage framing individually. The crop editor shows a **visible-area rectangle over the full card image** plus a live banner preview. You can drag the rectangle or use horizontal, vertical and zoom controls. **Mobile and desktop framing are stored separately.** Each card retains its crop. Reset the rotation to the previous automatic overnumbered-art selection any time. The browser's Back navigation can return to the Home page from the artwork manager.

The original images are never edited. Crops, selections, and deck metadata are in the same local JSON backup as the existing collection. Image loading requires network access on a new device or if uncached.

## Safe update from v1.33.4

1. In the app version containing your inventory, open **Settings & Backup → Download JSON**. Save the file somewhere outside the browser (e.g. Downloads or cloud drive).
2. Extract this entire ZIP archive. In the existing GitHub Pages repository, upload **all extracted files** to the folder that currently contains `index.html`, replacing existing files. Keep the new `features-v134.js` and `features-v134.css` alongside the older files.
3. Commit, check that GitHub Pages has completed deployment, and close/reopen the installed app or refresh its page. The new `riftvault-shell-v1.34.2` service-worker cache includes the new scripts and styles.
4. Verify inventory and deck counts match your backup. Open **Deck Workshop** to try the three modes and **Home → Customise artwork** to set artwork and crop. If your installed app shows old content, close it fully, reopen, and confirm the site has deployed the latest files.
5. Use existing **Settings & Backup → Restore JSON** only if your prior inventory is absent in the new browser/site context; don't restore unnecessarily into an already-populated app.

## Important limitations

- v1.34 provides a **rules-based intelligent assistant**, not generative AI or a live hosted model. Conversational AI and deeper card-effect interpretation remain later-stage features requiring an optional secure backend.
- The card catalogue, printed Energy/Power data, effect text and images rely partly on public community feeds and network access. If a feed is missing or ambiguous, the app shows incomplete data; it does not silently guarantee a legal deck or fully classify all 27 roles.
- Deck construction is checked with existing v1.32 domain/format constraints and separate review; special exceptions, updates and judge rulings may need verification at the [official Rules Hub](https://playriftbound.com/en-us/rules-hub/).
- Website attribution is preserved for individually imported decklists. **Automated public-deck discovery and bulk collection of community deck statistics are not included.**
- Deck proposals, adaptations and Deck Doctor revisions never assign physical copies. The existing manual deck allocation tools remain available separately.
- The artwork crop preview uses a corresponding mobile/desktop banner aspect ratio. Actual visible framing can vary slightly on unusual screen sizes.
- Existing stored card and deck data are private to the browser context. GitHub Pages hosting does not sync your inventory between devices.
- This unofficial, non-commercial fan tool is not endorsed or sponsored by Riot Games. Card images and card text remain © Riot Games and are subject to the applicable fan-content and digital-tool policies.

## Pre-ZIP debugging and regression checklist (repeat for future releases)

1. Run JavaScript parse checks: `node --check` against every shipped `.js` file.
2. Run the included older tests for exact Rune artwork, card scanner/manual entry, banned-card parsing, deck allocation, Android navigation, 27-role editing, cost curves, generated decks, online TXT attribution and artwork crop editing.
3. Run `python tests/test_v1342_storage_regression.py`: simulate full localStorage, verify deck and card persistence through reconstructed reload, exercise the artwork crop sliders, deliberately fail all writes, check for a **single visible warning** and **no false success**, retry, and recheck retained data.
4. Validate the built `index.html` references correspond to files actually in the ZIP; validate PWA shell and icons are retained; run ZIP integrity verification.
5. On a deployed test installation, separately check a real Android PWA refresh, camera permission and remote feed connectivity. The sandbox fixture tests cannot substitute for these on-device checks.

## Tests

Tests are in the `tests/` directory. The synthetic/offline browser tests cover generation, 40-card construction, Rune/Battlefield sections, role parsing, required/excluded cards, role explanations, Deck Doctor suggestions, TXT adaptation, source attribution, crop persistence and **unchanged inventory**. The earlier v1.31–v1.33 regression tests for barcode/manual entry, Rune artwork, mobile deck builder, navigation, resource curves and tag editing also remain included.

These are **offline fixtures and integration tests**. They do not verify current live public sites, external feed reachability or real Android camera behaviour. Test the deployed app and back up your inventory before large changes.
