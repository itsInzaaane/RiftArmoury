# RiftArmoury v1.34 — Complete Intelligent Deck Workshop + Homepage Artwork Manager

This is a **complete update** for the personal, locally stored RiftArmoury Riftbound collection application. It builds on v1.33.4 and includes the original scanner, inventory, exact-printing artwork, deck builder and allocation prompts, Rules Library, ban-list, automatic printed-cost resource curves, card preview, 27-role editor, and Android Back navigation.

**Important:** Create a JSON backup from your current installation before upgrading. This package retains the `riftvault-local-v1` inventory storage key and the existing blue theme, logo and icon files. Your data remains in your installed browser's local storage; changing the site origin or browser can require restoring your JSON backup. Updating files does not upload your collection to GitHub.

## Highlights in v1.34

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
3. Commit, check that GitHub Pages has completed deployment, and close/reopen the installed app or refresh its page. The new `riftvault-shell-v1.34.0` service-worker cache includes the new scripts and styles.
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

## Tests

Tests are in the `tests/` directory. The synthetic/offline browser tests cover generation, 40-card construction, Rune/Battlefield sections, role parsing, required/excluded cards, role explanations, Deck Doctor suggestions, TXT adaptation, source attribution, crop persistence and **unchanged inventory**. The earlier v1.31–v1.33 regression tests for barcode/manual entry, Rune artwork, mobile deck builder, navigation, resource curves and tag editing also remain included.

These are **offline fixtures and integration tests**. They do not verify current live public sites, external feed reachability or real Android camera behaviour. Test the deployed app and back up your inventory before large changes.
