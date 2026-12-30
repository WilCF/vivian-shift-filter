# Vivian Shift Filter (Firefox Extension)

Filters Vivian Health nursing job listings by shift (**Days**, **Nights**, **Evenings / Other**) with live counts, Hide/Dim modes, and persistent preferences across pagination and site navigation.

**Firefox Add-ons:** [Vivian Shift Filter](https://addons.mozilla.org/firefox/addon/your-addon-slug/) *(replace `your-addon-slug` with the actual listing slug after publication).*

## GitHub About
Suggested description: `Firefox extension for filtering Vivian Health nursing job listings by shift: days, nights, and evenings/other.`

## Privacy & Permissions
- **Data collection:** None (`data_collection_permissions.required: ["none"]`).
- **Permissions:** `storage` (only saves your filter preferences locally) and host access strictly for `https://www.vivian.com/*`.

## License
This project is released into the public domain under the [Unlicense](LICENSE).

## Test Locally in Firefox
1. Open Firefox and go to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...**.
3. Select `manifest.json` from this folder.
4. Visit https://www.vivian.com/nursing/med-surg/travel/san-francisco-ca/ and use either the floating **Shift Filter** bar (bottom-right) or the toolbar icon popup.
5. Click page 2 / 3 to verify your filter persists across Next.js client-side navigation.

## Upload to Mozilla Add-ons (AMO)
1. Sign in at https://addons.mozilla.org/developers/ (create a free Mozilla account if needed).
2. The extension ID is set to `vivianfilter@mwilstevens.com` in `manifest.json`.
3. Click **Submit a New Add-on** → choose **On this site** (public listing) or **On your own** (private/self-distributed signed `.xpi`).
4. Upload `vivian-shift-filter-1.0.0.zip` from the repository root. The archive contains the extension files directly, with `manifest.json` at the ZIP root.
5. Wait for automated validation checks (`addons-linter`).
6. Fill in the listing details (name, summary, category: Search Tools or Other, license, screenshots) and submit for review.
