/**
 * Headless Chrome test for saving from several places at once: two Instagram tabs and the popup
 * share one stored list, so a save in one of them must not undo a save in another.
 * Run: node tests/two-tabs-e2e.test.js
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function run() {
  console.log('Running Headless Chrome test for saving from two tabs and the popup at the same time...');
  const srcDir = 'file:///' + path.resolve(__dirname, '../src').replace(/\\/g, '/');
  const testHtmlPath = path.join(__dirname, 'mock_two_tabs.html');
  const script = (f) => `<script src="${srcDir}/${f}"></script>`;
  const useMock = (name) => `<script>window.chrome = parent.extensionApi('${name}'); window.confirm = () => true;</script>`;
  const tabHtml = `<!DOCTYPE html><html><head>${useMock('tab')}</head><body><main></main>${['core.js', 'editor.js', 'importer.js', 'content.js'].map(script).join('')}</body></html>`;
  const popupHtml = fs.readFileSync(path.join(__dirname, '../src/popup.html'), 'utf8')
    .replace('<head>', `<head><base href="${srcDir}/" />${useMock('popup')}`);
  const literal = (s) => JSON.stringify(s).replace(/</g, '\\u003c');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>two tabs test</title>
  <script>
    // One extension: a slow shared storage, and ports between the pages and the background worker.
    const store = { ig_scraped_profiles: [{ username: 'old.row', followers: 10 }, { username: 'kept.row', followers: 20 }] };
    const copy = (v) => JSON.parse(JSON.stringify(v));
    const event = () => {
      const fns = [];
      return { addListener: (fn) => fns.push(fn), emit: (...args) => fns.slice().forEach((fn) => fn(...args)) };
    };
    const onConnect = event();
    const storage = {
      local: {
        get: (_keys, cb) => setTimeout(() => cb(copy(store)), 30),
        set: (items, cb) => setTimeout(() => { Object.assign(store, copy(items)); if (cb) cb(); }, 30)
      },
      onChanged: event()
    };
    function connect({ name }) {
      const page = { name, onMessage: event(), onDisconnect: event() };
      const worker = { name, onMessage: event(), onDisconnect: event() };
      page.postMessage = (m) => setTimeout(() => worker.onMessage.emit(m), 1);
      worker.postMessage = (m) => setTimeout(() => page.onMessage.emit(m), 1);
      page.disconnect = () => setTimeout(() => worker.onDisconnect.emit(worker), 1);
      setTimeout(() => onConnect.emit(worker), 1);
      return page;
    }
    window.extensionApi = (name) => ({
      storage,
      runtime: { id: 'test', connect, onMessage: event(), getURL: (p) => p, ...(name === 'worker' ? { onConnect, onInstalled: event(), onStartup: event() } : {}) }
    });
    window.chrome = window.extensionApi('worker');
  </script>
  ${script('core.js')}
  ${script('background.js')}
</head>
<body>
  <script>
    const open = (srcdoc) => new Promise((resolve) => {
      const frame = document.createElement('iframe');
      frame.srcdoc = srcdoc;
      frame.style.cssText = 'width:900px;height:500px';
      frame.onload = () => resolve(frame.contentWindow);
      document.body.appendChild(frame);
    });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    window.addEventListener('load', async () => {
      const out = { ok: true };
      try {
        const [tab1, tab2, popup] = await Promise.all([open(${literal(tabHtml)}), open(${literal(tabHtml)}), open(${literal(popupHtml)})]);
        await sleep(500);
        const names = () => store.ig_scraped_profiles.map((p) => p.username).sort();
        const deleteBtn = popup.document.querySelector('[data-action="delete"][data-username="old.row"]');
        out.before = names();

        // Everything at the same moment: two scrapes finish, a price is typed and a row is deleted.
        const saves = [
          tab1.InstaScraperContent.upsertProfileRecord({ username: 'from.tab1', followers: 1 }),
          tab2.InstaScraperContent.upsertProfileRecord({ username: 'from.tab2', followers: 2 }),
          tab2.InstaScraperContent.updateProfileField('kept.row', 'pricePerReel', '5M')
        ];
        deleteBtn.click();
        await Promise.all(saves);
        await sleep(1000);
        out.after = names();
        out.price = store.ig_scraped_profiles.find((p) => p.username === 'kept.row').pricePerReel;

        // A tab that is closed in the middle of a save must not block the others.
        connect({ name: 'crow-list-lock' }).disconnect();
        await tab1.InstaScraperContent.removeProfileRecord('from.tab2');
        out.afterClosedTab = names();
      } catch (err) {
        out.ok = false;
        out.error = err && err.stack ? err.stack : String(err);
      }
      document.body.setAttribute('data-test-result', JSON.stringify(out));
    });
  </script>
</body>
</html>`;

  fs.writeFileSync(testHtmlPath, html, 'utf8');
  try {
    const fileUrl = 'file:///' + testHtmlPath.replace(/\\/g, '/');
    const dumped = execFileSync(
      CHROME_PATH,
      ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--window-size=1400,1200', '--virtual-time-budget=10000', '--dump-dom', fileUrl],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );
    const match = dumped.match(/data-test-result="([^"]+)"/);
    assert.ok(match, 'Could not find data-test-result in dumped DOM');
    const result = JSON.parse(
      match[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    );
    assert.equal(result.ok, true, `Two tabs test failed: ${result.error}`);
    assert.deepEqual(result.before, ['kept.row', 'old.row']);
    assert.deepEqual(result.after, ['from.tab1', 'from.tab2', 'kept.row'], 'Every save is kept, whichever page made it');
    assert.equal(result.price, '5M');
    assert.deepEqual(result.afterClosedTab, ['from.tab1', 'kept.row']);
    console.log('   [OK] Saves from two tabs and the popup at the same moment are all kept.');
  } finally {
    if (fs.existsSync(testHtmlPath)) fs.unlinkSync(testHtmlPath);
  }
}

run();
