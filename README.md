# Vivian Shift Filter (Firefox Extension)

Filters Vivian Health nursing job listings by shift (**Days**, **Nights**, **Evenings / Other**) with live counts, Hide/Dim modes, and persistent preferences across pagination and site navigation.

## Privacy & Permissions
- **Data collection:** None (`data_collection_permissions.required: ["none"]`).
- **Permissions:** `storage` (only saves your filter preferences locally) and host access strictly for `https://www.vivian.com/*`.

## Test Locally in Firefox
1. Open Firefox and go to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...**.
3. Select `manifest.json` from this folder.
4. Visit https://www.vivian.com/nursing/med-surg/travel/san-francisco-ca/ and use either the floating **Shift Filter** bar (bottom-right) or the toolbar icon popup.
5. Click page 2 / 3 to verify your filter persists across Next.js client-side navigation.

## Upload to Mozilla Add-ons (AMO)
1. Sign in at https://addons.mozilla.org/developers/ (create a free Mozilla account if needed).
2. Before final submission, optionally update `browser_specific_settings.gecko.id` in `manifest.json` to a unique ID you own (e.g. `vivian-shift-filter@your-email-or-domain.com`), then re-zip.
3. Click **Submit a New Add-on** → choose **On this site** (public listing) or **On your own** (private/self-distributed signed `.xpi`).
4. Upload `vivian-shift-filter-1.0.0.zip` (located one folder up in scratch, or create a zip from the *contents* of this folder so `manifest.json` is at the zip root).
5. Wait for automated validation checks (`addons-linter`).
6. Fill in the listing details (name, summary, category: Search Tools or Other, license, screenshots) and submit for review.
