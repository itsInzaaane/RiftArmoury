# RiftArmoury v1.35.2 — Release QA and limitations

## Scope

- The v1.35.1 **Riftbound effect-tag catalogue (56 roles in 7 categories)** now powers the shared `RiftArmouryRoles` API. The original 27-role classification module is **not loaded or included** in the published application.
- The editor, Inventory printing details, Deck Workshop role distributions, substitutions, Intelligent Deck Creation, Deck Doctor, Online Deck Adaptation and Synergy Explorer now consume the unified 56-role results. Strategy-specific interpretations remain calculated separately.
- A 56-checkbox category-collapsible editor allows manual selection. Tags show text excerpts and a heuristic/conditional status. Printed keywords stay separate from the 56 roles.
- Existing legacy role data (`role`, `roles`, `roleOverrides`) remains **unchanged** within `state.cardInsights`. New edits use the distinct `riftboundRolesV1352` field. Only five clear legacy equivalents are automatically carried forward; ambiguous old roles are marked for manual review and remain recoverable from backup.
- Editing or resetting roles requires a verified local save; a failed storage write rolls the proposed role record back rather than claiming success.
- Strategic Roles Explorer filters by card name/collector code, category, individual role, role/migration status, domain, card type and known maximum Energy cost; CSV export includes automatic and manual role details. A role accuracy review shows missing ability text, legacy migration needs and automatic changes after card-text refreshes.
- Original collection localStorage key: `riftvault-local-v1`. No automatic physical assignments are made by any recommendation or card-role edit.
- Existing blue theme, logo, artwork manager, scanner and PWA assets remain intact. Shell cache bumped to `riftvault-shell-v1.35.2`.

## Debugging performed

Passed **controlled tests** in this environment:

1. JavaScript syntax checks for every shipped JS file; tag classifier's 36 positive/negative examples, including actor/recipient and negative Might versus positive Might.
2. Unified-role Chromium test: 56 roles, seven grouped categories, printed-effect detection, old-manual-record preservation, safe migration, manual edits, save/reload in a new isolated browser page, reset, forced storage-quota write failure and rollback, mobile explorer.
3. Exact alternate printing and unsaved edit protection; refresh of ability text during a role edit; Inventory-to-Workshop role sharing; image previews and Android-back handling in browser fixture.
4. Existing scanner/Rune and legal card/ban tests; deck generation and Deck Doctor proposals; online adaptation; Synergy Explorer and deck comparisons; missing cards; local storage failure/retry and artwork-crop persistence.
5. Browser mobile role-search/filtering, print metadata visibility and CSV export.

**Important limitations**:

- Tests used offline Chromium fixtures / isolated browser storage and simulated page reloads. There was no live Android phone or deployed GitHub Pages test here.
- Remote/community card text and real-time official errata were not audited across the entire catalogue. Automatic roles are **best-effort** and might be uncertain or missing; some card-specific actions need human review. This release does NOT claim a tournament-authoritative card classifier.
- Complex multi-card synergies are indicative only; they are not gameplay simulation or proven performance estimates.
- The separate 11 contextual strategy labels stay distinct from the fixed 56 effect-based roles, as intended.

## Data safety on install

1. Export a current JSON backup **before** replacing site files.
2. Update the same GitHub Pages site; do not clear browser/PWA site data.
3. Verify a known deck and physical allocations after deployment, edit a role, refresh, and check that the role and notes persist.
4. Review previously edited cards under **Deck Workshop → Strategic Roles → Legacy roles to review**.
5. Restore backups only after first exporting a current snapshot; restore can replace your current collection.
