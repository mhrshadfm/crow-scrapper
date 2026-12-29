<div align="center">

<img src="icons/icon128.png" alt="Crow Scrapper Logo" width="110" height="110" />

# Crow Scrapper

**Instagram Reels & Profile Engagement Analytics Chrome Extension**  
Created & Owned by **[@mhrshadfm](https://www.instagram.com/mhrshadfm/)**

[![Manifest V3](https://img.shields.io/badge/Chrome_Extension-Manifest_V3-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](#installation)
[![Creator](https://img.shields.io/badge/Created_by-%40mhrshadfm-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/mhrshadfm/)
[![Google Sheets Sync](https://img.shields.io/badge/Google_Sheets-Live_Sync-0F9D58?style=for-the-badge&logo=googlesheets&logoColor=white)](#shared-google-sheet-live-sync)
[![License: MIT](https://img.shields.io/badge/License-MIT-f59e0b?style=for-the-badge)](LICENSE)

<br />

<img src="icons/social-preview.png" alt="Crow Scrapper by @mhrshadfm Banner" width="100%" />

</div>

---

## Overview

**Crow Scrapper** (by **[@mhrshadfm](https://www.instagram.com/mhrshadfm/)**) is a lightweight, zero-dependency **Manifest V3 Chrome Extension** built for influencer marketing, creator vetting, and social media analytics on Instagram.

When you open any Instagram profile (`https://www.instagram.com/<username>/`), **Crow Scrapper** injects a **Scrape Profile** button with the white crow emblem directly next to the creator's username. With one click, it analyzes their **6 most recent non-pinned Reels** (automatically skipping pinned posts so old viral pins never skew your numbers), calculates **Engagement Rate (`ER`)**, **View Rate (`V.R.`)**, **Average Views (`AV VIEW` in `K`/`M`)**, **Average Likes**, **Average Comments**, and **Likes Per Comment**, and exports your list to **Excel (`.xlsx`)**, **CSV (`.csv`)**, or a **Shared Google Sheet** with clickable profile links and strict duplicate prevention.

Since **v1.3** it also works the other way round: **import an Excel or CSV file** (an export from another computer, a teammate's list, a Google Sheet download) and see all of those profiles in the extension next to the ones you scraped.

---

## Key Features

- **Import Excel / CSV (v1.3)** — Press **⤓ Import** (popup, full view or the Instagram panel) or **drop a file** on the list. Reads `.xlsx` and `.csv` (comma, semicolon or tab; UTF-8, UTF-16 or Windows-1256 for Persian Excel files). Columns are matched by name — the extension's own export, English names like `Username / Followers / Engagement rate`, or Persian ones like `آیدی / فالوور / نرخ تعامل / قیمت`; a plain list of usernames or profile links works too. A preview shows what was found before anything is saved, and you choose **Add to my list** (rows you have keep their numbers; optionally use the file's numbers) or **Replace my list**. Imported rows are tagged **⤓ imported** with the file name and date, can be filtered by file, edited, exported, synced, or **↻ re-scraped** to get fresh numbers.
- **Full-page view (v1.3)** — The ⤢ button opens the whole list in a browser tab: big table, search, sort, filter by source, drag & drop import.
- **In-Header 1-Click Scrape Button** — Appears right next to the username on any Instagram profile page (`https://www.instagram.com/<username>/`).
- **Compact Top Panel (v1.2)** — The in-page list lives behind a small **crow icon at the top of the screen** (drag it anywhere — the position is remembered). Click it to open the list right under the icon; minimize (or press `Esc`) and it shrinks back to just the icon. The list never opens by itself (v1.3): new pages start with just the icon, and scrape results show as a small toast next to it. **Resize the list window** by dragging its edge or corner grip (double-click an edge to reset); the size is remembered. Includes search, sorting and a count badge that turns orange when a row needs a check.
- **Fix Wrong Scrapes (v1.2)** — Every row has **✎ Edit** (correct followers, averages, or each of the 6 reels used — ER / V.R. recalculate live) and **↻ Re-scrape fresh** (reloads the profile and scrapes it again with no cached data). Rows that look mis-scraped (likes above views, views equal to comments, absurd V.R., too few reels, page-tile fallback) are marked **⚠ check**.
- **ID / Phone Column (v1.2)** — Store each creator's contact (ID, phone or email) next to **Price/REEL**; it is exported to Excel, CSV and your Google Sheet, and phone numbers stay as text (`+98…` is never turned into a formula).
- **6 Recent Non-Pinned Reels Only** — Automatically detects and excludes up to 3 pinned posts/Reels (via API metadata, DOM pin badges, and timestamp-inversion detection) so old pinned posts never distort current performance. Includes an optional **"Skip most recent post/reel"** toggle to exclude newly published posts that haven't matured yet.
- **Written `K` / `M` Reel View Scraping** — Scrapes the written view count (`1.5M`, `450K`, `85K`) directly from the profile's Reels, counting `M` as Millions (`× 1,000,000`) and `K` as Thousands (`× 1,000`), and enters `AV VIEW` in clean `K` / `M` notation.
- **View Rate (`V.R.`) & 5 Performance Bands** — Calculates `V.R. = (AV VIEW / Follower) × 100%` and classifies each profile into **Very low**, **Low**, **Medium**, **High**, or **Very high**.
- **Engagement Rate (`E.R.`) & Follower Tier Benchmarks** — Calculates `ER = ((AV LIKE + AV COMMENTS) / Follower) × 100%` and compares it against industry follower-tier benchmarks (`≤1K` to `≥100K`).
- **Clickable Usernames Everywhere** — Every username in the extension popup, in-page floating panel, exported **Excel (`.xlsx`)**, and **Shared Google Sheet** is a clickable hyperlink that opens `https://www.instagram.com/<username>/`.
- **Native Styled Excel (`.xlsx`) & UTF-8 CSV (`.csv`) Export** — Generates color-coded OpenXML `.xlsx` spreadsheets and `.csv` files locally with zero external dependencies.
- **Shared Google Sheet Sync with Strict Deduplication** — Connects to any Shared Google Sheet via a **1-Click Copy Google Apps Script** (no Google Cloud OAuth setup required) or **Google Sheets REST API v4**. Existing usernames are updated in place (a `Price/REEL` value typed in the sheet always wins over the extension's copy) and are **never added twice**.

---

## 10-Column Output Layout

Every scraped profile is stored and exported using the following 10-column structure:

| # | Column Name | Header Color | Format / Formula | Description |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **`USERNAME`** | Sky Blue (`#78C8F0`) | Clickable Hyperlink | Creator's handle linked to `https://www.instagram.com/<username>/` |
| **2** | **`Follower`** | Green (`#92D050`) | `#,##0` | Total follower count (e.g., `373,760`) |
| **3** | **`ER`** | Purple (`#D878D8`) | `0.00%` + Benchmark Badge | `((AV LIKE + AV COMMENTS) / Follower) × 100%` |
| **4** | **`V.R.`** | Purple (`#D878D8`) | `0.00%` + Band Badge | `(AV VIEW / Follower) × 100%` |
| **5** | **`AV VIEW`** | Orange (`#F4B084`) | Written `K` / `M` | Average Reel views across 6 recent non-pinned Reels (e.g., `1.5M`, `120K`) |
| **6** | **`AV LIKE`** | Orange (`#F4B084`) | `#,##0` | Average likes across 6 recent non-pinned Reels (Reels with a hidden like count are left out) |
| **7** | **`AV COMMENTS`** | Orange (`#F4B084`) | `#,##0` | Average comments across 6 recent non-pinned Reels |
| **8** | **`LIKES PER COMMENT`** | Orange (`#F4B084`) | `0.0` | `AV LIKE / AV COMMENTS` rounded to 1 decimal place |
| **9** | **`Price/REEL`** | Orange (`#F4B084`) | Editable / Empty (`""`) | Kept empty by default for your pricing notes |
| **10** | **`ID/Phone`** | Orange (`#F4B084`) | Editable text / Empty (`""`) | Creator's contact — ID, phone number or email (stored as text) |

---

## Benchmarks & View Rate Bands

### 1. View Rate (`V.R.`) Bands
> **Formula:** `V.R. = Average Plays of Last 6 Non-Pinned Reels ÷ Total Followers`

| V.R. Band | View Rate Range | Meaning |
| :--- | :--- | :--- |
| **Very low** | `≤ 10%` | Views are significantly below follower count |
| **Low** | `10% – 15%` | Below-average Reel reach |
| **Medium** | `15% – 30%` | Healthy, standard Reel reach |
| **High** | `30% – 50%` | Strong viral/algorithmic reach |
| **Very high** | `≥ 50%` | Exceptional reach relative to audience size |

### 2. Engagement Rate (`E.R.`) Benchmarks by Follower Tier
> **Formula:** `E.R. = (Average Likes + Average Comments of Last 6 Non-Pinned Reels) ÷ Total Followers`
>
> **Hidden likes (v1.3.1):** when a creator hides the like count of a Reel, its likes are unknown, not 0. That Reel is left out of the like average (its views and comments still count) and the row shows **⚠ check** with how many Reels were affected. If every Reel hides its likes, E.R. can only count comments. You can type the real number in **✎ Edit**.

| Follower Tier | Target E.R. Benchmark |
| :--- | :--- |
| **`≤ 1,000` followers** | **`8.0%`** |
| **`1,000 – 5,000` followers** | **`5.7%`** |
| **`5,000 – 10,000` followers** | **`4.0%`** |
| **`10,000 – 100,000` followers** | **`2.4%`** |
| **`≥ 100,000` followers** | **`1.7%`** |

---

## Installation

1. **Download the Release ZIP or Clone this Repository:**
   - **Option A (Easiest):** Download **`Crow-Scrapper-v1.3.1.zip`** from the [Releases](https://github.com/mhrshadfm/crow-scrapper/releases) section and extract the folder.
   - **Option B (Git Clone):**
     ```bash
     git clone https://github.com/mhrshadfm/crow-scrapper.git
     ```
2. Open Google Chrome and navigate to:
   ```text
   chrome://extensions
   ```
3. Turn on **Developer mode** using the toggle in the top-right corner.
4. Click **Load unpacked** in the top-left corner and select the `crow-scrapper` folder (the folder containing `manifest.json`).
5. Open any profile on [Instagram](https://www.instagram.com/) and click the **`Scrape Profile`** button next to their username!

---

## Importing Excel / CSV files (v1.3)

1. Open the **full view** (⤢ in the toolbar popup) or the crow panel on Instagram and press **⤓ Import** — or drop the file straight on the list. (The toolbar popup sends you to the full view first: on several systems a file chooser closes the popup.)
2. Pick one or more `.xlsx` / `.csv` files. The **preview** lists, per file, how many profiles were found, which columns were recognized and which rows were skipped and why (empty or invalid username, a "Total" row…).
3. Choose:
   - **Add to my list** — new usernames are added; usernames you already have keep their scraped numbers, and only an empty `Price/REEL` or `ID/Phone` is filled from the file. Tick **Use the file's numbers…** to overwrite those rows with the file's figures instead (your typed Price/ID is kept when the file has none).
   - **Replace my list** — the list becomes the file.
4. Press **Import**. Use the **source filter** (next to Sort) to show only scraped rows, only one file, or everything. While a filter is on, **Excel / CSV / Sync / Clear shown** act on the rows shown.

What is read:

| Column | Accepted header names (examples) | Notes |
|---|---|---|
| USERNAME | `USERNAME`, `Username`, `Instagram`, `Handle`, `Profile link`, `ID`, `آیدی`, `پیج` | `@name`, `name` or `https://instagram.com/name/` — required |
| Follower | `Follower`, `Followers`, `فالوور` | `12,345`, `12.3K`, `1.2M`, `۱۲٫۳ هزار` |
| ER / V.R. | `ER`, `Engagement rate`, `نرخ تعامل` / `V.R.`, `View rate` | `5.2%`, `5,2 %` or an Excel percent cell; computed from the counts when missing |
| AV VIEW / AV LIKE / AV COMMENTS | `AV VIEW`, `Views`, `Avg likes`, `کامنت` … | counts like Follower |
| LIKES PER COMMENT | `LIKES PER COMMENT`, `LPC` | computed when missing |
| Price/REEL / ID/Phone | `Price`, `قیمت` / `Phone`, `Contact`, `شماره تماس` | kept as text |

Old `.xls` (Excel 97-2003) and password-protected workbooks can't be read — open them in Excel and **Save As → Excel Workbook (.xlsx)** or **CSV UTF-8**.

---

## Shared Google Sheet Live Sync

**Crow Scrapper** can sync your scraped list directly into a **Shared Google Sheet** while guaranteeing **zero duplicate rows**:

1. Click the **Crow Scrapper** icon in your Chrome toolbar and expand **☁ Shared Google Sheet connection**. (These settings are only in the toolbar popup and its full view; the panel on Instagram has just the **Sync Sheet** button.)
2. Paste your **Shared Google Sheet URL** (`https://docs.google.com/spreadsheets/d/.../edit`). The list is written to the first tab of that spreadsheet.
3. Click **📋 Copy Sheet Script**.
4. In your Google Sheet, open **Extensions → Apps Script**, replace any code in `Code.gs` with the copied script, and click **Save**.
5. Click **Deploy → New deployment**:
   - **Select type:** `Web app`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
6. Click **Deploy**, copy the generated **Web App URL** (`https://script.google.com/macros/s/.../exec`), and paste it into **Apps Script Web App URL** in **Crow Scrapper**.
7. Click **Save & Sync** (and optionally tick **Auto-add/update in Google Sheet on every scrape**).

> **Updating from v1.0.0?** Click **📋 Copy Sheet Script** again, paste it over the old code, and redeploy (**Deploy → Manage deployments → Edit → New version**). The v1.1.0 script only accepts requests that carry your extension's private sync token and always writes to *your* sheet, so knowing the Web App URL alone is no longer enough to modify it.

> **Updating to v1.2.0?** Copy the script and redeploy once more so the sheet gets the new **ID/Phone** column (J).

> **Updating from v1.2.0 or older?** Copy the script and redeploy once more: the new script stores a Price/REEL that starts with `=`, `+`, `-` or `@` as text, so a value such as `=IMPORTDATA(…)` (typed, or coming from an imported file) can never run as a formula in your sheet. (The Sheets-API mode is protected without redeploying.)

> **Smart Deduplication:** Whenever you sync or re-scrape a profile that already exists in your Google Sheet, Crow Scrapper updates that creator's row in place and preserves any `Price/REEL` (Column I) and `ID/Phone` (Column J) value you already entered.

---

## Safe Usage Tips

- **Human-Initiated Only:** Crow Scrapper never crawls profiles in the background—it only runs when you manually click **Scrape Profile** on a profile you are viewing.
- **Recommended Pace:** Wait **5–10 seconds** between scraping different profiles and keep daily volume under **~30–40 profiles/hour** (`~150–200 profiles/day`) to avoid temporary Instagram rate limits.

---

## Project Structure

```text
├── icons/
│   ├── crow-white.png       # White crow emblem (256x256 transparent PNG)
│   ├── icon16.png           # Toolbar icon (16x16)
│   ├── icon48.png           # Extension management icon (48x48)
│   └── icon128.png          # Chrome Web Store / High-DPI icon (128x128)
├── src/
│   ├── core.js              # Metrics engine, K/M parser, .xlsx writer & reader (ZIP/DEFLATE), CSV parser, import merge, Google Sheets sync planner
│   ├── content.js           # Instagram profile button, Reels scraper, & top launcher + in-page list panel
│   ├── content.css          # Styles for the in-header button, launcher icon & panel
│   ├── editor.js            # Shared "Edit profile" dialog (panel + popup): fix numbers, per-reel edits
│   ├── editor.css           # Styles for the edit & import dialogs and shared metric badges
│   ├── importer.js          # Import dialog (panel + popup/full view): pick/drop files, preview, add or replace
│   ├── popup.html           # Extension toolbar popup UI (also the full-page view: popup.html?view=full)
│   ├── popup.js             # Popup / full-view controller, import, exports, & Google Sheet settings
│   ├── popup.css            # Styles for the extension popup
│   └── background.js        # Manifest V3 service worker (badge counter, Google Sheet sync relay & list lock)
├── tests/
│   ├── scraper.test.js      # Unit & Apps Script VM test suite
│   ├── xlsx-and-dom.test.js # OpenXML .xlsx ZIP/CRC32/XML schema & hyperlink verifier
│   ├── browser-e2e.test.js  # Headless Chrome E2E tests for content script & popup UI
│   ├── panel-ui-e2e.test.js # Headless Chrome test for the top panel, ID/Phone & edit dialog
│   ├── tile-reading-e2e.test.js # Headless Chrome test for reading reel tiles when the API is unavailable
│   ├── v1.1-regressions.test.js
│   ├── v1.2-features.test.js
│   ├── v1.3-import.test.js  # Excel/CSV reader, column matching, merge modes, sheet formula guard
│   ├── import-ui-e2e.test.js # Headless Chrome test for the import dialog (full view + panel)
│   ├── v1.3.1-hidden-likes.test.js # Hidden like counts: detection, averages, warnings, edits
│   ├── hidden-likes-e2e.test.js # Headless Chrome test for hidden likes (tiles, API scrape, edit dialog)
│   └── two-tabs-e2e.test.js # Headless Chrome test for saving from two tabs and the popup at once
├── manifest.json            # Chrome Extension Manifest V3 configuration
├── LICENSE                  # MIT License
└── README.md                # Documentation
```

---

## Running Tests

```bash
node tests/scraper.test.js
node tests/xlsx-and-dom.test.js
node tests/browser-e2e.test.js
node tests/v1.1-regressions.test.js
node tests/v1.2-features.test.js
node tests/panel-ui-e2e.test.js
node tests/tile-reading-e2e.test.js
node tests/v1.3-import.test.js
node tests/import-ui-e2e.test.js
node tests/v1.3.1-hidden-likes.test.js
node tests/hidden-likes-e2e.test.js
node tests/two-tabs-e2e.test.js
```

---

## Contributing

Found a bug or have an idea? [CONTRIBUTING.md](CONTRIBUTING.md) explains how to report it, run the project from source and send a change.

---

## Author & License

- **Creator & Owner:** **[@mhrshadfm](https://www.instagram.com/mhrshadfm/)**
- **License:** Distributed under the [MIT License](LICENSE). Attribution to **@mhrshadfm** must be retained in all copies or substantial portions of the software.
