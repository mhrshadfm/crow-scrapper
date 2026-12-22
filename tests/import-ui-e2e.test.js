/**
 * Headless Chrome test for the v1.3.0 import UI: dropping Excel / CSV files on the full-page
 * view (popup.html?view=full) and on the in-page Instagram panel, the preview dialog, add /
 * update / replace, the "imported" tag, the source filter and "Clear shown".
 * Run: node tests/import-ui-e2e.test.js
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const Core = require('../src/core.js');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function seed() {
  return [
    {
      ...Core.calculateProfileMetrics({
        username: 'mmd.fate',
        followers: 373760,
        dataSource: 'api',
        posts: Array.from({ length: 6 }, (_v, i) => ({
          code: `MMD${i}abcde`, play_count: 120000, like_count: 78000, comment_count: 870,
          media_type: 2, product_type: 'clips', taken_at: 1700000000 - i * 86400
        }))
      }),
      pricePerReel: '30M'
    }
  ];
}

// Helpers injected into both test pages.
const PAGE_HELPERS = `
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // --virtual-time-budget runs timers ahead of real disk/blob reads, so the test files are served
  // from memory (by name) to keep the run deterministic. The importer still calls file.arrayBuffer().
  const MEM_FILES = new Map();
  const realArrayBuffer = File.prototype.arrayBuffer;
  File.prototype.arrayBuffer = function () {
    const bytes = MEM_FILES.get(this.name);
    return bytes ? Promise.resolve(bytes.slice().buffer) : realArrayBuffer.call(this);
  };
  function memFile(content, name, type) {
    const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : new Uint8Array(content);
    MEM_FILES.set(name, bytes);
    return new File([bytes], name, { type: type || '' });
  }
  function dropFiles(target, files) {
    const dt = new DataTransfer();
    files.forEach((f) => dt.items.add(f));
    const fire = (type) => target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: dt }));
    fire('dragenter');
    fire('dragover');
    const highlighted = target.classList.contains('crow-im-dragging');
    fire('drop');
    return highlighted;
  }
  function readDialog() {
    const dlg = document.querySelector('.crow-im-dialog');
    if (!dlg) return null;
    const btns = Array.from(dlg.querySelectorAll('.crow-ed-foot button'));
    const importBtn = btns.find((b) => b.classList.contains('crow-ed-btn-primary'));
    return {
      fileLines: Array.from(dlg.querySelectorAll('.crow-im-file-msg')).map((n) => n.textContent),
      fileErrors: dlg.querySelectorAll('.crow-im-file-error').length,
      colsOn: Array.from(dlg.querySelectorAll('.crow-im-col-on')).map((n) => n.textContent.replace(/^✓\\s*/, '')),
      previewRows: dlg.querySelectorAll('.crow-im-table tbody tr').length,
      tags: Array.from(dlg.querySelectorAll('.crow-im-tag')).map((n) => n.textContent),
      skipped: (dlg.querySelector('.crow-im-skipped summary') || {}).textContent || '',
      summary: (dlg.querySelector('.crow-im-summary') || {}).textContent || '',
      importText: importBtn ? importBtn.textContent : '',
      importHidden: importBtn ? importBtn.hidden : true,
      importDisabled: importBtn ? importBtn.disabled : true
    };
  }
  async function waitForDialog(ms = 3000) {
    const start = Date.now();
    while (!document.querySelector('.crow-im-dialog') && Date.now() - start < ms) await sleep(50);
    return document.querySelector('.crow-im-dialog');
  }
  async function waitForNoDialog(ms = 3000) {
    const start = Date.now();
    while (document.querySelector('.crow-im-dialog') && Date.now() - start < ms) await sleep(50);
  }
  function clickImport() {
    const dlg = document.querySelector('.crow-im-dialog');
    dlg.querySelector('.crow-ed-btn-primary').click();
  }
  const CSV_TEXT = 'USERNAME,Follower,ER,V.R.,AV VIEW,AV LIKE,AV COMMENTS,Price/REEL,ID/Phone\\r\\n' +
    'mmd.fate,400000,5%,30%,120K,20K,500,,0912 000 0000\\r\\n' +
    'new.page,15000,4.2%,35%,5.2K,600,30,8M,@agent\\r\\n' +
    'bad name,1,1,1,1,1,1,,\\r\\n';
  const csvFile = () => memFile(CSV_TEXT, 'team.csv', 'text/csv');
`;

function runChrome(fileUrl) {
  const dumped = execFileSync(
    CHROME_PATH,
    ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--window-size=1500,900', '--virtual-time-budget=10000', '--dump-dom', fileUrl],
    { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 }
  );
  const match = dumped.match(/data-test-result="([^"]+)"/);
  assert.ok(match, 'Could not find data-test-result in dumped DOM');
  return JSON.parse(
    match[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  );
}

function testFullView() {
  console.log('Running Headless Chrome import test on the full-page view (popup.html?view=full)...');
  const popupHtml = fs.readFileSync(path.resolve(__dirname, '../src/popup.html'), 'utf8');
  const testPath = path.resolve(__dirname, '../src/test_import_full_e2e.html');
  const html = popupHtml
    .replace('<script src="core.js"></script>', `<script>
      localStorage.clear();
      localStorage.setItem('ig_scraped_profiles', ${JSON.stringify(JSON.stringify(seed()))});
      window.confirm = () => true;
    </script>
    <script src="core.js"></script>`)
    .replace('</body>', `<script>
      ${PAGE_HELPERS}
      window.addEventListener('load', async () => {
        const out = { ok: true };
        try {
          await sleep(200);
          out.fullView = document.body.classList.contains('view-full');
          out.title = document.title;
          out.scrapeBtnHidden = getComputedStyle(document.getElementById('scrape-active-btn')).display === 'none';
          out.filterHiddenAtStart = document.getElementById('source-filter').classList.contains('hidden');
          out.headersStart = Array.from(document.querySelectorAll('#results-table thead th')).length;

          // ---- 1. drop a CSV: preview → add
          const container = document.querySelector('.popup-container');
          out.dropHighlight = dropFiles(container, [csvFile()]);
          await sleep(400);
          out.dialog1 = readDialog();
          out.statusAfterDrop = document.getElementById('status-banner').textContent;
          if (!out.dialog1) throw new Error('no dialog; status: ' + out.statusAfterDrop + ' / dragging=' + out.dropHighlight);
          clickImport();
          await sleep(400);
          out.dialogClosed = !document.querySelector('.crow-im-dialog');
          out.status1 = document.getElementById('status-banner').textContent;
          out.count1 = document.getElementById('profile-count').textContent;
          out.rows1 = Array.from(document.querySelectorAll('#results-tbody a.user-profile-link')).map((a) => a.textContent);
          out.importedFlags1 = document.querySelectorAll('#results-tbody .flag-imported').length;
          const stored1 = JSON.parse(localStorage.getItem('ig_scraped_profiles'));
          const mmd1 = stored1.find((p) => p.username === 'mmd.fate');
          const new1 = stored1.find((p) => p.username === 'new.page');
          out.mmdAfterAdd = { followers: mmd1.followers, price: mmd1.pricePerReel, contact: mmd1.contactInfo, source: mmd1.dataSource };
          out.newAfterAdd = { followers: new1.followers, er: new1.er, vr: new1.vr, avgViews: new1.avgViews, price: new1.pricePerReel, contact: new1.contactInfo, from: new1.importedFrom };
          const filter = document.getElementById('source-filter');
          out.filterVisible = !filter.classList.contains('hidden');
          out.filterOptions = Array.from(filter.options).map((o) => o.value + '=' + o.textContent);

          // ---- 2. drop an Excel file with "use the file's numbers" ticked
          const xlsx = InstaScraperCore.generateXlsxBytes([
            { username: 'mmd.fate', followers: 500000, avgViews: 150000, avgLikes: 90000, avgComments: 900, er: 18.18, erFormatted: '18.18%', vr: 30, vrFormatted: '30.00%', likesPerComment: 100 },
            { username: 'third.page', followers: 2000, avgViews: 900, avgLikes: 100, avgComments: 4, er: 5.2, erFormatted: '5.20%', vr: 45, vrFormatted: '45.00%', likesPerComment: 25 }
          ]);
          dropFiles(container, [memFile(xlsx, 'other-pc.xlsx')]);
          const dlg2 = await waitForDialog();
          if (!dlg2) throw new Error('no xlsx dialog; status: ' + document.getElementById('status-banner').textContent);
          const overwrite = dlg2.querySelector('.crow-im-check input');
          overwrite.checked = true;
          overwrite.dispatchEvent(new Event('change', { bubbles: true }));
          out.dialog2 = readDialog();
          clickImport();
          await sleep(400);
          const stored2 = JSON.parse(localStorage.getItem('ig_scraped_profiles'));
          const mmd2 = stored2.find((p) => p.username === 'mmd.fate');
          out.mmdAfterOverwrite = { followers: mmd2.followers, er: mmd2.er, price: mmd2.pricePerReel, contact: mmd2.contactInfo, from: mmd2.importedFrom };
          out.count2 = document.getElementById('profile-count').textContent;

          // ---- 3. filter to one file, "Clear shown" removes only those rows
          filter.value = 'file:team.csv';
          filter.dispatchEvent(new Event('change', { bubbles: true }));
          await sleep(100);
          out.filteredRows = Array.from(document.querySelectorAll('#results-tbody a.user-profile-link')).map((a) => a.textContent);
          const clearBtn = document.getElementById('clear-list-btn');
          out.clearLabel = clearBtn.textContent;
          clearBtn.click();
          await sleep(300);
          out.afterClear = JSON.parse(localStorage.getItem('ig_scraped_profiles')).map((p) => p.username).sort();
          out.filterAfterClear = filter.value;

          // ---- 4. sort by followers
          const sortSel = document.getElementById('popup-sort');
          sortSel.value = 'followers';
          sortSel.dispatchEvent(new Event('change', { bubbles: true }));
          await sleep(50);
          out.sortedRows = Array.from(document.querySelectorAll('#results-tbody a.user-profile-link')).map((a) => a.textContent);

          // ---- 5. an old .xls file is refused with a clear message
          dropFiles(container, [memFile([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0], 'old.xls')]);
          await sleep(300);
          out.dialogXls = readDialog();
          document.querySelector('.crow-im-dialog .crow-ed-x').click();
          await sleep(50);

          // ---- 6. replace the whole list
          dropFiles(container, [csvFile()]);
          await sleep(300);
          const dlg6 = document.querySelector('.crow-im-dialog');
          const replace = dlg6.querySelector('input[type="radio"][value="replace"]');
          replace.checked = true;
          replace.dispatchEvent(new Event('change', { bubbles: true }));
          out.dialogReplace = readDialog();
          clickImport();
          await sleep(300);
          out.afterReplace = JSON.parse(localStorage.getItem('ig_scraped_profiles')).map((p) => p.username).sort();
        } catch (err) {
          out.ok = false;
          out.error = String(err && err.stack || err);
        }
        document.body.setAttribute('data-test-result', JSON.stringify(out));
      });
    </script>
    </body>`);
  fs.writeFileSync(testPath, html, 'utf8');
  let res;
  try {
    res = runChrome('file:///' + testPath.replace(/\\/g, '/') + '?view=full');
  } finally {
    fs.rmSync(testPath, { force: true });
  }
  assert.equal(res.ok, true, res.error);
  assert.equal(res.fullView, true);
  assert.equal(res.title, 'Crow Scrapper — all profiles');
  assert.equal(res.scrapeBtnHidden, true, 'no "scrape active tab" button in a tab of its own');
  assert.equal(res.filterHiddenAtStart, true);
  assert.equal(res.headersStart, 11);

  assert.equal(res.dropHighlight, true, 'drop zone highlights while a file is dragged over');
  const d1 = res.dialog1;
  assert.ok(d1, 'preview dialog opened');
  assert.match(d1.fileLines[0], /^2 profiles/);
  assert.deepEqual(d1.colsOn, ['USERNAME', 'Follower', 'ER', 'V.R.', 'AV VIEW', 'AV LIKE', 'AV COMMENTS', 'Price/REEL', 'ID/Phone']);
  assert.equal(d1.previewRows, 2);
  assert.deepEqual(d1.tags, ['in list', 'new']);
  assert.match(d1.skipped, /1 row skipped/);
  assert.match(d1.summary, /^Adds 1 new profile, updates 1 row\. Your list will have 2 profiles\.$/);
  assert.equal(d1.importText, 'Import 2 profiles');

  assert.equal(res.dialogClosed, true);
  assert.match(res.status1, /Imported from team\.csv: 1 new · 1 updated/);
  assert.equal(res.count1, '2');
  assert.deepEqual(res.rows1, ['mmd.fate', 'new.page']);
  assert.equal(res.importedFlags1, 1);
  assert.deepEqual(res.mmdAfterAdd, { followers: 373760, price: '30M', contact: '0912 000 0000', source: 'api' },
    'scraped numbers & typed price kept; empty ID/Phone filled from the file');
  assert.deepEqual(res.newAfterAdd, { followers: 15000, er: 4.2, vr: 35, avgViews: 5200, price: '8M', contact: '@agent', from: 'team.csv' });
  assert.equal(res.filterVisible, true);
  assert.deepEqual(res.filterOptions, ['all=All profiles (2)', 'scraped=Scraped here (1)', 'file:team.csv=⤓ team.csv (1)']);

  assert.match(res.dialog2.summary, /^Adds 1 new profile, updates 1 row\./);
  assert.deepEqual(res.mmdAfterOverwrite, { followers: 500000, er: 18.18, price: '30M', contact: '0912 000 0000', from: 'other-pc.xlsx' });
  assert.equal(res.count2, '3');

  assert.deepEqual(res.filteredRows, ['new.page']);
  assert.equal(res.clearLabel, 'Clear shown');
  assert.deepEqual(res.afterClear, ['mmd.fate', 'third.page'], 'only the filtered file\'s rows were removed');
  assert.equal(res.filterAfterClear, 'all', 'filter falls back to "all" when its file is gone');
  assert.deepEqual(res.sortedRows, ['mmd.fate', 'third.page']);

  assert.equal(res.dialogXls.fileErrors, 1);
  assert.match(res.dialogXls.fileLines[0], /Save As/);
  assert.equal(res.dialogXls.importHidden, true);

  assert.match(res.dialogReplace.summary, /the 2 current rows will be removed/);
  assert.equal(res.dialogReplace.importText, 'Replace with 2 profiles');
  assert.deepEqual(res.afterReplace, ['mmd.fate', 'new.page']);
  console.log('   [OK] Full-view import test passed (drop CSV/XLSX, preview, add/update/overwrite/replace, filter, Clear shown, .xls error).');
}

function testPanel() {
  console.log('Running Headless Chrome import test on the in-page Instagram panel...');
  const src = (f) => path.resolve(__dirname, '../src', f).replace(/\\/g, '/');
  const testPath = path.join(__dirname, 'mock_panel_import.html');
  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>panel import test</title>
  <link rel="stylesheet" href="file:///${src('content.css')}" />
  <link rel="stylesheet" href="file:///${src('editor.css')}" />
  <style>body { margin: 0; width: 1500px; height: 900px; background: #000; }</style>
  <script>
    localStorage.clear();
    localStorage.setItem('ig_scraped_profiles', ${JSON.stringify(JSON.stringify(seed()))});
    window.confirm = () => true;
  </script>
</head>
<body>
  <header><section><div><h2>mmd.fate</h2></div></section></header>
  <main><article><div></div></article></main>
  <script src="file:///${src('core.js')}"></script>
  <script src="file:///${src('editor.js')}"></script>
  <script src="file:///${src('importer.js')}"></script>
  <script src="file:///${src('content.js')}"></script>
  <script>
    ${PAGE_HELPERS}
    window.addEventListener('load', async () => {
      const out = { ok: true };
      try {
        await sleep(300);
        document.getElementById('crow-launcher').click();
        await sleep(250);
        out.hasImportBtn = Boolean(document.getElementById('crow-import-btn'));
        out.hasFullViewBtn = Boolean(document.getElementById('crow-full-view-btn'));
        out.sourceHiddenAtStart = document.getElementById('crow-source-wrap').hidden;
        const card = document.getElementById('ig-scraper-panel-body');
        out.dropHighlight = dropFiles(card, [csvFile()]);
        await sleep(400);
        out.dialog = readDialog();
        clickImport();
        await sleep(400);
        out.rows = Array.from(document.querySelectorAll('#ig-scraper-tbody tr')).length;
        out.importedFlags = document.querySelectorAll('#ig-scraper-tbody .crow-flag-imported').length;
        out.footer = document.getElementById('crow-foot-summary').textContent;
        out.badge = document.getElementById('ig-scraper-count-badge').textContent;
        out.sourceVisible = !document.getElementById('crow-source-wrap').hidden;
        out.sourceOptions = Array.from(document.getElementById('crow-source').options).map((o) => o.value);
        const sel = document.getElementById('crow-source');
        sel.value = 'scraped';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        await sleep(50);
        out.scrapedOnlyRows = document.querySelectorAll('#ig-scraper-tbody tr').length;
        out.clearLabel = document.getElementById('ig-scraper-clear-btn').textContent;
      } catch (err) {
        out.ok = false;
        out.error = String(err && err.stack || err);
      }
      document.body.setAttribute('data-test-result', JSON.stringify(out));
    });
  </script>
</body>
</html>`;
  fs.writeFileSync(testPath, html, 'utf8');
  let res;
  try {
    res = runChrome('file:///' + testPath.replace(/\\/g, '/'));
  } finally {
    fs.rmSync(testPath, { force: true });
  }
  assert.equal(res.ok, true, res.error);
  assert.equal(res.hasImportBtn, true);
  assert.equal(res.hasFullViewBtn, true);
  assert.equal(res.sourceHiddenAtStart, true);
  assert.equal(res.dropHighlight, true);
  assert.ok(res.dialog, 'preview dialog opened on the Instagram page');
  assert.deepEqual(res.dialog.tags, ['in list', 'new']);
  assert.equal(res.rows, 2);
  assert.equal(res.importedFlags, 1);
  assert.match(res.footer, /2 profiles · ⤓ 1 imported/);
  assert.equal(res.badge, '2');
  assert.equal(res.sourceVisible, true);
  assert.deepEqual(res.sourceOptions, ['all', 'scraped', 'file:team.csv']);
  assert.equal(res.scrapedOnlyRows, 1);
  assert.equal(res.clearLabel, 'Clear shown');
  console.log('   [OK] Panel import test passed (Import + full-view buttons, drop on panel, preview, imported tag, source filter).');
}

testFullView();
testPanel();
console.log('=== Import UI tests passed ===');
