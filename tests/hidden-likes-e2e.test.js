/**
 * Headless Chrome test for hidden like counts (v1.3.1): the tile reader, a full scrape where the
 * mocked Instagram API returns like_count -1, and the edit dialog.
 * Run: node tests/hidden-likes-e2e.test.js
 */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

function run() {
  console.log('Running Headless Chrome hidden-likes test (tiles, API scrape, edit dialog)...');
  const src = (f) => path.resolve(__dirname, '../src', f).replace(/\\/g, '/');
  const testHtmlPath = path.join(__dirname, 'mock_hidden_likes.html');
  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>hidden likes test</title>
  <link rel="stylesheet" href="file:///${src('editor.css')}" />
  <style>
    .grid { display: grid; grid-template-columns: repeat(3, 200px); }
    .grid a { position: relative; display: block; width: 200px; height: 260px; }
  </style>
</head>
<body>
  <header><section><h2>hidden_creator</h2><a href="/hidden_creator/followers/"><span title="100,000">100K</span> followers</a></section></header>
  <main><div class="grid" id="grid"></div></main>
  <script src="file:///${src('core.js')}"></script>
  <script src="file:///${src('editor.js')}"></script>
  <script src="file:///${src('content.js')}"></script>
  <script>
    const LIKES = [3000, -1, 3000, -1, 3000, -1];
    const HEART = '<svg aria-label="Like" width="16" height="16"><title>Like</title></svg>';
    const BUBBLE = '<svg aria-label="Comment" width="16" height="16"><title>Comment</title></svg>';
    const EYE = '<svg aria-label="View count icon" width="16" height="16"><title>View count icon</title></svg>';
    const grid = document.getElementById('grid');

    // A reel tile: view badge always, likes / comments on hover — no likes when they are hidden.
    function fillGrid(labeled) {
      grid.innerHTML = '';
      LIKES.forEach((likes, i) => {
        const a = document.createElement('a');
        a.href = '/hidden_creator/reel/HIDE' + i + 'xyzAB/';
        a.innerHTML = '<div class="badge">' + EYE + '<span>60K</span></div>';
        a.addEventListener('mouseenter', () => {
          if (a.querySelector('.overlay')) return;
          const item = (icon, n) => '<div>' + (labeled ? icon : '<svg width="16" height="16"></svg>') + '<span>' + n + '</span></div>';
          a.insertAdjacentHTML('beforeend', '<div class="overlay">' + (likes >= 0 ? item(HEART, likes) : '') + item(BUBBLE, 100) + '</div>');
        });
        a.addEventListener('mouseleave', () => { const o = a.querySelector('.overlay'); if (o) o.remove(); });
        grid.appendChild(a);
      });
    }

    function mockApi(playCount) {
      const reply = (body) => ({ ok: true, status: 200, json: async () => body });
      window.fetch = async (url) => {
        if (String(url).includes('web_profile_info')) {
          return reply({ data: { user: { id: '42', edge_followed_by: { count: 100000 } } } });
        }
        if (String(url).includes('/clips/user/')) {
          return reply({ items: LIKES.map((likes, i) => ({ media: {
            code: 'HIDE' + i + 'xyzAB', like_count: likes, comment_count: 100, media_type: 2, product_type: 'clips',
            taken_at: 1700000000 - i * 86400, ...(playCount ? { play_count: playCount } : {})
          } })) });
        }
        return { ok: false, status: 404, json: async () => ({}) };
      };
    }

    const brief = (m) => ({
      avgViews: m.avgViews, avgLikes: m.avgLikes, avgComments: m.avgComments, er: m.erFormatted,
      source: m.dataSource, hidden: m.reels.map((r) => r.likesHidden),
      issues: window.InstaScraperCore.assessProfileQuality(m).issues
    });

    window.addEventListener('load', async () => {
      const out = { ok: true };
      try {
        const api = window.InstaScraperContent;
        const options = { excludeMostRecent: false };

        // 1. API unavailable: everything comes from the tiles.
        fillGrid(true);
        window.fetch = async () => ({ ok: false, status: 429, json: async () => ({}) });
        out.tiles = brief(await api.scrapeProfileData('hidden_creator', document, options));

        // 2. API answers with like_count -1.
        mockApi(60000);
        const scraped = await api.scrapeProfileData('hidden_creator', document, options);
        out.api = brief(scraped);

        // 3. API without play counts: tiles are hovered for the views. Their lone unlabeled number is
        //    the comment count and must not become the likes of a reel the API says hides them.
        fillGrid(false);
        mockApi(0);
        out.apiPlusTiles = brief(await api.scrapeProfileData('hidden_creator', document, options));

        // 4. Edit dialog.
        let saved = null;
        const openEditor = (profile) => {
          window.CrowEditor.open({ doc: document, Core: window.InstaScraperCore, profile, onSave: (r) => { saved = r; } });
          const dlg = document.querySelector('.crow-ed-overlay');
          return {
            dlg,
            cell: (n) => dlg.querySelector('input[aria-label="Reel ' + n + ' likes"]'),
            avgLikes: () => Array.from(dlg.querySelectorAll('.crow-ed-field')).find((f) => f.textContent.startsWith('AV LIKE')).querySelector('input').value,
            er: () => dlg.querySelector('.crow-ed-chip-value').textContent,
            type: (input, v) => { input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); },
            save: async () => { dlg.querySelector('.crow-ed-btn-primary').click(); await new Promise((r) => setTimeout(r, 50)); }
          };
        };
        let ed = openEditor(scraped);
        out.cells = [1, 2].map((n) => [ed.cell(n).value, ed.cell(n).placeholder]);
        out.editorNote = Array.from(ed.dlg.querySelectorAll('.crow-ed-warn li')).map((li) => li.textContent);
        ed.type(ed.cell(1), '6000');
        out.afterKnownEdit = [ed.avgLikes(), ed.er()];
        ed.type(ed.cell(2), '8000');
        out.afterHiddenTyped = [ed.avgLikes(), ed.er()];
        ed.type(ed.cell(2), '');
        out.afterCleared = [ed.avgLikes(), ed.er()];
        ed.type(ed.cell(2), '0');
        out.afterZeroTyped = [ed.avgLikes(), ed.er()];
        await ed.save();
        out.saved = { avgLikes: saved.avgLikes, hidden: saved.reels.map((r) => r.likesHidden) };
        ed = openEditor(saved);
        out.reopened = [2, 4].map((n) => [ed.cell(n).value, ed.cell(n).placeholder]);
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
    const dumped = execFileSync(
      CHROME_PATH,
      ['--headless=new', '--disable-gpu', '--allow-file-access-from-files', '--window-size=1400,1200', '--virtual-time-budget=20000', '--dump-dom',
        'file:///' + testHtmlPath.replace(/\\/g, '/')],
      { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
    );
    const match = dumped.match(/data-test-result="([^"]+)"/);
    assert.ok(match, 'Could not find data-test-result in dumped DOM');
    const result = JSON.parse(
      match[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    );
    if (process.env.DEBUG_RESULT) console.log(JSON.stringify(result, null, 1));
    assert.equal(result.ok, true, `Hidden-likes test failed: ${result.error}`);

    const hidden = [false, true, false, true, false, true];
    const note = 'Likes are hidden on 3 of 6 reels — AV LIKE and ER use the other 3.';
    for (const key of ['tiles', 'api', 'apiPlusTiles']) {
      const r = result[key];
      assert.deepEqual([r.avgViews, r.avgLikes, r.avgComments, r.er], [60000, 3000, 100, '3.10%'], key);
      assert.deepEqual(r.hidden, hidden, key);
      assert.ok(r.issues.includes(note), `${key}: must say which reels hide their likes`);
    }
    assert.equal(result.tiles.source, 'tiles');
    assert.equal(result.api.source, 'api');

    assert.deepEqual(result.cells, [['3,000', ''], ['', 'hidden']], 'a hidden count is shown as "hidden", not 0');
    assert.deepEqual(result.editorNote, [note]);
    assert.deepEqual(result.afterKnownEdit, ['4,000', '4.10%'], '(6000 + 3000 + 3000) / 3');
    assert.deepEqual(result.afterHiddenTyped, ['5,000', '5.10%'], '(6000 + 8000 + 3000 + 3000) / 4');
    assert.deepEqual(result.afterCleared, ['4,000', '4.10%'], 'clearing the cell makes it hidden again');
    assert.deepEqual(result.afterZeroTyped, ['3,000', '3.10%'], 'a typed 0 counts as 0');
    assert.deepEqual(result.saved, { avgLikes: 3000, hidden: [false, false, false, true, false, true] });
    assert.deepEqual(result.reopened, [['0', ''], ['', 'hidden']]);
    console.log('   [OK] Hidden likes are left out of AV LIKE / ER from tiles, API and API + tiles; edit dialog correct.');
  } finally {
    if (fs.existsSync(testHtmlPath)) fs.unlinkSync(testHtmlPath);
  }
}

run();
