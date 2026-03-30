# LinkedIn Promoted Job Filter

A lightweight browser extension that hides promoted jobs from LinkedIn job search results.

The extension runs on `linkedin.com/jobs/*`, watches the results list for changes, and removes cards that are labeled `Promoted` or `Promoted by hirer`.

## Features

- Hides promoted job cards from LinkedIn job search results.
- Handles dynamically loaded results with a `MutationObserver`.
- Runs extra startup and fallback scans to catch late-rendered cards.
- Ships with both Firefox and Chrome manifest files.

## Project Files

- `manifest.json`: Firefox Manifest V3 definition, including the Gecko extension ID.
- `manifest.chrome.json`: Chrome-compatible Manifest V3 definition.
- `content.js`: Content script that scans LinkedIn job results and hides promoted listings.
- `icons/`: Extension icons in `16x16`, `32x32`, `48x48`, and `128x128`.

## How It Works

The content script injects a small CSS rule that hides matched cards with `display: none !important`.

It identifies promoted listings in two ways:

1. It scans footer labels such as `.job-card-container__footer-item`.
2. It falls back to scanning known job card containers and checking their footer text.

Because LinkedIn loads and updates results asynchronously, the script also:

- debounces rescans after DOM mutations,
- runs several timed scans shortly after page load,
- keeps a periodic fallback scan running every 2 seconds.

## Install In Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click `Load Temporary Add-on`.
3. Select [`manifest.json`](C:/Development/Code/Firefox%20Extensions/LinkedIn/manifest.json).

For a permanent install, package and sign the extension through Firefox Add-ons tooling before distribution.

## Install In Chrome

Chrome requires the Chrome manifest filename to be `manifest.json`, so use the Chrome manifest when loading it:

1. Copy the project to a separate folder, or temporarily swap manifest files.
2. Rename `manifest.chrome.json` to `manifest.json` in that Chrome-specific copy.
3. Open `chrome://extensions`.
4. Enable `Developer mode`.
5. Click `Load unpacked`.
6. Select the Chrome-specific folder.

## Development

If you change the content script or icons:

- reload the temporary add-on in Firefox, or
- click `Reload` for the unpacked extension in Chrome.

To adjust matching behavior, update the text detection and selector logic in [`content.js`](C:/Development/Code/Firefox%20Extensions/LinkedIn/content.js).

## Notes

- The extension only affects LinkedIn job pages matched by `*://www.linkedin.com/jobs/*`.
- LinkedIn can change its DOM structure at any time. If selectors change, the filter logic in `content.js` will need to be updated.
