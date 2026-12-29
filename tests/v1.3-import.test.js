/**
 * Tests for the Crow Scrapper v1.3.0 import feature: the ZIP/DEFLATE reader, the .xlsx and .csv
 * parsers, column matching, imported-row building, merging into the list, source filters, and the
 * Price/REEL formula guard on Google Sheet sync.
 * Run: node tests/v1.3-import.test.js
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const Core = require('../src/core.js');

const ROOT = path.join(__dirname, '..');
let passed = 0;
let skipped = 0;
function test(name, fn) {
  try {
    const res = fn();
    if (res === 'skip') {
      skipped++;
      console.log(`  - skipped: ${name}`);
      return;
    }
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    throw err;
  }
}

const enc = (s) => new TextEncoder().encode(s);

console.log('DEFLATE / ZIP reader');

test('inflateRaw matches zlib at every compression level', () => {
  const text = Buffer.from('USERNAME,Follower,ER\nmmd.fate,"12,000",3.50%\n'.repeat(400));
  const random = crypto.randomBytes(70000); // > 64 KB → several stored blocks at level 0
  const mixed = Buffer.concat([text, random, text]);
  for (const input of [Buffer.alloc(0), Buffer.from('a'), text, random, mixed]) {
    for (const level of [0, 1, 6, 9]) {
      const deflated = zlib.deflateRawSync(input, { level });
      const out = Core.inflateRaw(deflated);
      assert.ok(Buffer.from(out).equals(input), `level ${level}, ${input.length} bytes`);
      const sized = Core.inflateRaw(deflated, input.length);
      assert.ok(Buffer.from(sized).equals(input));
    }
  }
});

test('inflateRaw rejects damaged data instead of hanging', () => {
  const deflated = zlib.deflateRawSync(Buffer.from('hello world '.repeat(100)));
  assert.throws(() => Core.inflateRaw(deflated.subarray(0, 5)));
  assert.throws(() => Core.inflateRaw(new Uint8Array([0xff, 0xff, 0xff])));
});

test('readZipArchive reads deflated entries of a real ZIP (the v1.2.0 release)', () => {
  const zipPath = path.join(ROOT, 'Crow-Scrapper-v1.2.0.zip');
  if (!fs.existsSync(zipPath)) return 'skip';
  const zip = Core.readZipArchive(fs.readFileSync(zipPath));
  const license = zip.names.find((n) => /(^|\/)LICENSE$/.test(n));
  assert.ok(license, 'LICENSE is in the zip');
  assert.equal(zip.readText(license).replace(/\r\n/g, '\n'), fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf8').replace(/\r\n/g, '\n'));
  const manifestName = zip.names.find((n) => /(^|\/)manifest\.json$/.test(n));
  assert.equal(JSON.parse(zip.readText(manifestName)).version, '1.2.0');
});

const SAMPLE = [
  {
    username: 'mmd.fate',
    followers: 12000,
    avgViews: 5000,
    avgViewsFormatted: '5K',
    avgLikes: 400,
    avgComments: 20,
    er: 3.5,
    erFormatted: '3.50%',
    vr: 41.67,
    vrFormatted: '41.67%',
    likesPerComment: 20,
    pricePerReel: '=IMPORTDATA("http://x")',
    contactInfo: '+98 912 000 0000'
  },
  {
    username: 'Second_Page',
    followers: 250000,
    avgViews: 90000,
    avgViewsFormatted: '90K',
    avgLikes: 3000,
    avgComments: 150,
    er: 1.26,
    erFormatted: '1.26%',
    vr: 36,
    vrFormatted: '36.00%',
    likesPerComment: 20,
    pricePerReel: '15,000,000',
    contactInfo: ''
  }
];

console.log('Excel (.xlsx)');

test('a workbook exported by Crow Scrapper imports back with every column', () => {
  const bytes = Core.generateXlsxBytes(SAMPLE);
  const res = Core.parseImportFile(bytes, 'Crow-Scrapper-export.xlsx', { importedAt: '2026-12-01T10:00:00.000Z' });
  assert.equal(res.ok, true, res.error);
  assert.equal(res.kind, 'xlsx');
  assert.deepEqual(res.missingColumns, []);
  assert.equal(res.profiles.length, 2);
  const [a, b] = res.profiles;
  assert.equal(a.username, 'mmd.fate');
  assert.equal(a.followers, 12000);
  assert.equal(a.er, 3.5);
  assert.equal(a.vr, 41.67);
  assert.equal(a.avgViews, 5000);
  assert.equal(a.avgLikes, 400);
  assert.equal(a.avgComments, 20);
  assert.equal(a.likesPerComment, 20);
  assert.equal(a.pricePerReel, '=IMPORTDATA("http://x")', 'text is kept as typed (exports/sync neutralize it)');
  assert.equal(a.contactInfo, '+98 912 000 0000');
  assert.equal(a.dataSource, 'import');
  assert.equal(a.importedFrom, 'Crow-Scrapper-export.xlsx');
  assert.equal(a.importedAt, '2026-12-01T10:00:00.000Z');
  assert.equal(a.scrapedAt, '');
  assert.equal(a.profileUrl, 'https://www.instagram.com/mmd.fate/');
  assert.equal(b.username, 'Second_Page');
  assert.equal(b.followers, 250000);
  assert.equal(b.pricePerReel, '15,000,000');
  assert.equal(b.erBenchmark, 1.7);
  assert.equal(b.vrBand, 'High');
});

test('names and prices with "_x2020_" in them survive an Excel export', () => {
  const names = ['ali_x2020_', '_xface_x0041_', 'a_x005F_b', 'plain_x_name'];
  const bytes = Core.generateXlsxBytes(names.map((username) => ({ username, followers: 10, pricePerReel: `${username} & co` })));
  const res = Core.parseImportFile(bytes, 'names.xlsx');
  assert.deepEqual(res.skipped, []);
  assert.deepEqual(res.profiles.map((p) => p.username), names);
  assert.deepEqual(res.profiles.map((p) => p.pricePerReel), names.map((n) => `${n} & co`));
  // Links are plain URLs: nothing is escaped there.
  const rels = Core.readZipArchive(bytes).readText('xl/worksheets/_rels/sheet1.xml.rels');
  assert.ok(rels.includes('Target="https://www.instagram.com/ali_x2020_/"'));
});

function havePython() {
  try {
    execFileSync('python', ['-c', 'import openpyxl'], { stdio: 'ignore' });
    return true;
  } catch (_err) {
    return false;
  }
}

test('an Excel-made workbook (shared strings, % formats, title rows, Persian headers, 2 sheets)', () => {
  if (!havePython()) return 'skip';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'crow-import-'));
  const file = path.join(tmp, 'team.xlsx');
  const py = `
import sys, openpyxl
wb = openpyxl.Workbook()
notes = wb.active
notes.title = "Notes"
notes["A1"] = "This workbook lists pages from our team"
ws = wb.create_sheet("Influencers")
ws["A1"] = "Campaign: winter"
ws.append([])
ws.append(["آیدی", "فالوور", "نرخ تعامل", "V.R.", "AV VIEW", "AV LIKE", "AV COMMENTS", "قیمت", "شماره تماس"])
ws.append(["@First.Page", 15400, 0.0523, 0.4, 6160, 770, 35, 12000000, "0912 111 2222"])
ws.append(["https://www.instagram.com/second_page/?hl=en", "1.2M", "1.8%", "22%", "264K", "20K", "1,600", "", "@manager"])
ws.append(["", "", "", "", "", "", "", "", ""])
ws.append(["not a username!", 100, 0.1, 0.1, 10, 1, 1, "", ""])
ws.append(["first.page", 99999, 0.5, 0.5, 1, 1, 1, "", ""])
ws.append(["جمع", 1215400, "", "", "", "", "", "", ""])
for row in ws.iter_rows(min_row=4, max_row=9, min_col=3, max_col=4):
    for c in row:
        if isinstance(c.value, float):
            c.number_format = "0.00%"
ws["A10"] = "=1+1"
wb.save(sys.argv[1])
`;
  execFileSync('python', ['-c', py, file]);
  const res = Core.parseImportFile(fs.readFileSync(file), 'team.xlsx');
  fs.rmSync(tmp, { recursive: true, force: true });
  assert.equal(res.ok, true, res.error);
  assert.equal(res.sheetName, 'Influencers', 'skips the sheet without a username column');
  assert.equal(res.headerRow, 3);
  assert.deepEqual(res.columns, ['username', 'followers', 'er', 'vr', 'avgViews', 'avgLikes', 'avgComments', 'pricePerReel', 'contactInfo']);
  assert.deepEqual(res.missingColumns, ['likesPerComment']);
  assert.equal(res.profiles.length, 2, JSON.stringify(res.profiles.map((p) => p.username)));
  const [first, second] = res.profiles;
  // The later duplicate row of first.page wins (same as scraping twice) but keeps the price.
  assert.equal(first.username.toLowerCase(), 'first.page');
  assert.equal(second.username, 'second_page');
  assert.equal(second.followers, 1200000);
  assert.equal(second.er, 1.8);
  assert.equal(second.vr, 22);
  assert.equal(second.avgViews, 264000);
  assert.equal(second.avgLikes, 20000);
  assert.equal(second.avgComments, 1600);
  assert.equal(second.likesPerComment, 12.5, 'computed when the file has no LPC column');
  assert.equal(second.contactInfo, '@manager');
  assert.equal(res.duplicatesInFile, 1);
  const reasons = res.skipped.map((s) => s.reason).join(' | ');
  assert.match(reasons, /not a valid Instagram username/);
  assert.match(reasons, /summary row/);
});

test('percent cells: 0.0523 formatted as % reads as 5.23%', () => {
  if (!havePython()) return 'skip';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'crow-import-'));
  const file = path.join(tmp, 'pct.xlsx');
  const py = `
import sys, openpyxl
wb = openpyxl.Workbook()
ws = wb.active
ws.append(["USERNAME", "Follower", "ER", "V.R."])
ws.append(["page.one", 15400, 0.0523, 0.4])
ws["C2"].number_format = "0.00%"
ws["D2"].number_format = "0%"
ws.append(["page.two", 1000, 0.05, 0.3])
wb.save(sys.argv[1])
`;
  execFileSync('python', ['-c', py, file]);
  const res = Core.parseImportFile(fs.readFileSync(file), 'pct.xlsx');
  fs.rmSync(tmp, { recursive: true, force: true });
  assert.equal(res.ok, true, res.error);
  assert.equal(res.profiles[0].er, 5.23);
  assert.equal(res.profiles[0].vr, 40);
  // Unformatted fractions: no counts to compare with → kept as written.
  assert.equal(res.profiles[1].er, 0.05);
});

test('number cells with three decimals (an =AVERAGE result) are not read as thousands', () => {
  // Swap two written numbers for the forms Excel and other tools store (same length: the ZIP stays valid).
  const own = Core.generateXlsxBytes([{ username: 'page.avg', followers: 10000, avgLikes: 123456, avgComments: 654321 }]);
  const xml = Buffer.from(own).toString('latin1').replace('<v>123456</v>', '<v>1.2E+3</v>').replace('<v>654321</v>', '<v>12.125</v>');
  const res = Core.parseImportFile(new Uint8Array(Buffer.from(xml, 'latin1')), 'avg.xlsx');
  assert.equal(res.ok, true, res.error);
  assert.equal(res.profiles[0].avgLikes, 1200, '1.2E+3 was read as 1');
  assert.equal(res.profiles[0].avgComments, 12, '12.125 was read as 12125');
  assert.equal(res.profiles[0].followers, 10000);
  // The same digits written as text are still a count with a thousands dot.
  const text = Core.parseImportFile(enc('USERNAME;Follower\npage.txt;12.125\n'), 'dots.csv');
  assert.equal(text.profiles[0].followers, 12125);
});

test('old .xls / password-protected files get a clear "save as .xlsx or CSV" message', () => {
  const ole = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, 0, 0, 0, 0]);
  const res = Core.parseImportFile(ole, 'old.xls');
  assert.equal(res.ok, false);
  assert.match(res.error, /\.xlsx/);
  assert.match(res.error, /CSV/);
  const broken = Core.parseImportFile(new Uint8Array([0x50, 0x4b, 3, 4, 1, 2, 3]), 'broken.xlsx');
  assert.equal(broken.ok, false);
  assert.ok(broken.error.length > 10);
  assert.equal(Core.parseImportFile(new Uint8Array(0), 'empty.csv').ok, false);
});

console.log('CSV');

test('a CSV exported by Crow Scrapper (BOM, ="+98…" phone, \'= price) imports back', () => {
  const csv = Core.generateCsvContent(SAMPLE);
  const res = Core.parseImportFile(enc(csv), 'export.csv');
  assert.equal(res.ok, true, res.error);
  assert.equal(res.kind, 'csv');
  assert.equal(res.profiles.length, 2);
  assert.equal(res.profiles[0].contactInfo, '+98 912 000 0000');
  assert.equal(res.profiles[0].pricePerReel, '=IMPORTDATA("http://x")');
  assert.equal(res.profiles[0].er, 3.5);
  assert.equal(res.profiles[1].pricePerReel, '15,000,000');
});

test('semicolon CSV with decimal commas, quotes and line breaks in cells', () => {
  const csv = 'sep=;\r\nUsername;Followers;Engagement rate;Views;Notes\r\n"page.a";"12.500";"3,5 %";"4,2K";"line1\r\nline2; ""quoted"""\r\npage.b;800;10%;900;\r\n';
  const res = Core.parseImportFile(enc(csv), 'eu.csv');
  assert.equal(res.ok, true, res.error);
  assert.equal(res.profiles.length, 2);
  assert.equal(res.profiles[0].username, 'page.a');
  assert.equal(res.profiles[0].er, 3.5);
  assert.equal(res.profiles[0].avgViews, 4200);
  assert.equal(res.profiles[1].followers, 800);
  assert.equal(res.profiles[1].er, 10);
});

test('averages with a decimal comma are not read ten times too high', () => {
  const csv = 'Username;Followers;Avg likes;Avg comments\r\npage.a;10.000;1234,5;45,5\r\npage.b;1.250.000;12.345,67;1.234,5K\r\n';
  const res = Core.parseImportFile(enc(csv), 'eu.csv');
  assert.equal(res.ok, true, res.error);
  const [a, b] = res.profiles;
  assert.equal(a.followers, 10000);
  assert.equal(a.avgLikes, 1235, 'was 12345');
  assert.equal(a.avgComments, 46, 'was 455');
  assert.equal(a.er, 12.81);
  assert.equal(b.followers, 1250000);
  assert.equal(b.avgLikes, 12346, 'was 12');
  assert.equal(b.avgComments, 1234500, 'was 1235');
  // The dot is still the decimal sign in "1,234.5" and commas / dots still group thousands.
  for (const [text, count] of [['1,234.5', 1235], ['1,234.5K', 1234500], ['1,234,567K', 1234567000], ['373,760', 373760], ['1.234.567', 1234567], ['1,5M', 1500000], ['0', 0]]) {
    assert.equal(Core.parseCount(text), count, text);
  }
});

test('parseCsvText handles quoted delimiters, escaped quotes, CRLF and a final line without newline', () => {
  const rows = Core.parseCsvText('a,b,c\r\n"x,1","he said ""hi""",3\n4,,"6"');
  assert.deepEqual(rows, [['a', 'b', 'c'], ['x,1', 'he said "hi"', '3'], ['4', '', '6']]);
  assert.equal(Core.detectCsvDelimiter('a\tb\tc\n1\t2\t3'), '\t');
  assert.equal(Core.detectCsvDelimiter('a;b;c\n1,5;2;3'), ';');
});

test('UTF-16 and Windows-1256 (Persian Excel) CSV files are decoded', () => {
  const text = 'آیدی,فالوور\r\npage.fa,۱۲٫۵ هزار\r\n';
  const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, 'utf16le')]);
  const r16 = Core.parseImportFile(utf16, 'fa16.csv');
  assert.equal(r16.ok, true, r16.error);
  assert.equal(r16.profiles[0].username, 'page.fa');
  assert.equal(r16.profiles[0].followers, 12500);

  // Windows-1256 bytes for "آیدی,فالوور" (built by hand: Node can decode but not encode it).
  const cp1256 = Buffer.from([0xc2, 0xed, 0xcf, 0xed, 0x2c, 0xdd, 0xc7, 0xe1, 0xe6, 0xe6, 0xd1, 0x0d, 0x0a,
    ...Buffer.from('page.fa,2500\r\n')]);
  const decoded = Core.decodeTextFileBytes(cp1256);
  // Windows-1256 only has the Arabic yeh (ي); header matching treats it as the Persian ی.
  assert.match(decoded, /^آ[یي]د[یي],فالوور/);
  const r1256 = Core.parseImportFile(cp1256, 'fa1256.csv');
  assert.equal(r1256.ok, true, r1256.error);
  assert.equal(r1256.profiles[0].followers, 2500);
});

test('a plain list of usernames / profile links without a header imports as usernames', () => {
  const csv = 'https://www.instagram.com/page.one/\n@page_two\npage3\n\nhttps://instagram.com/reel/ABCDEF123/\n';
  const res = Core.parseImportFile(enc(csv), 'list.txt');
  assert.equal(res.ok, true, res.error);
  assert.equal(res.headerless, true);
  assert.deepEqual(res.profiles.map((p) => p.username), ['page.one', 'page_two', 'page3']);
  assert.equal(res.profiles[0].followers, 0);
  assert.equal(res.skipped.length, 1, 'the reel link is skipped');
});

test('a title such as "Instagram" above the table is not taken for the header', () => {
  for (const title of ['Instagram', 'Page', 'اکانت']) {
    const res = Core.parseImportFile(enc(`${title},,\n,,\nUSERNAME,Follower,ER\nmmd.fate,12000,3.5%\n`), 'titled.csv');
    assert.equal(res.ok, true, res.error);
    assert.equal(res.headerRow, 3, title);
    assert.deepEqual(res.columns, ['username', 'followers', 'er']);
    assert.deepEqual(res.profiles.map((p) => [p.username, p.followers, p.er]), [['mmd.fate', 12000, 3.5]]);
  }
  // A file that only has a username column still works.
  const only = Core.parseImportFile(enc('Instagram\npage.one\npage.two\n'), 'only.csv');
  assert.equal(only.headerRow, 1);
  assert.deepEqual(only.profiles.map((p) => p.username), ['page.one', 'page.two']);
});

test('a file without a username column is refused with a helpful message', () => {
  const res = Core.parseImportFile(enc('Name,Age\nAli Rezaei,30\nSara Ahmadi,25\n'), 'people.csv');
  assert.equal(res.ok, false);
  assert.match(res.error, /USERNAME/);
});

test('the real username column wins over a display name or link column', () => {
  const read = (csv) => {
    const res = Core.parseImportFile(enc(csv), 'names.csv');
    assert.equal(res.ok, true, res.error);
    assert.deepEqual(res.skipped, []);
    return res.profiles.map((p) => p.username);
  };
  assert.deepEqual(read('Page name,Username,Followers\nAli Rezaei,ali.rz,12000\nNike,nike_official,500\n'), ['ali.rz', 'nike_official']);
  assert.deepEqual(read('پیج,آیدی پیج,فالوور\nNike,nike_official,500\n'), ['nike_official']);
  assert.deepEqual(read('Profile,Profile link\nNike,https://www.instagram.com/nike_official/\n'), ['nike_official']);
  assert.deepEqual(read('Username,Page name\nali.rz,Ali\n'), ['ali.rz']);
  // Alone, those names still mean the username.
  assert.deepEqual(read('Page name,Followers\nali.rz,12000\n'), ['ali.rz']);
});

test('"ID" means the username when there is no other username column, else the contact', () => {
  const a = Core.parseImportFile(enc('ID,Follower\npage.x,1000\n'), 'a.csv');
  assert.equal(a.profiles[0].username, 'page.x');
  const b = Core.parseImportFile(enc('USERNAME,ID,Follower\npage.y,@agent,1000\n'), 'b.csv');
  assert.equal(b.profiles[0].username, 'page.y');
  assert.equal(b.profiles[0].contactInfo, '@agent');
});

test('mobile (m.) and app (/_u/) profile links give the username', () => {
  const csv = 'Profile link,Followers\nhttps://m.instagram.com/page.one/,5\nhttps://www.instagram.com/_u/page_two,6\nm.instagram.com/page3?hl=en,7\n';
  const res = Core.parseImportFile(enc(csv), 'links.csv');
  assert.equal(res.ok, true, res.error);
  assert.deepEqual(res.skipped, []);
  assert.deepEqual(res.profiles.map((p) => [p.username, p.followers]), [['page.one', 5], ['page_two', 6], ['page3', 7]]);
  // The same link typed in a Google Sheet is the same profile, not a new row.
  const plan = Core.planGoogleSheetSync([Core.SHEET_COLUMNS, ['https://m.instagram.com/page.one/']], res.profiles.slice(0, 1));
  assert.deepEqual([plan.updates.length, plan.appends.length], [1, 0]);
  const scriptKey = new Function(`${Core.generateGoogleAppsScriptCode()}; return normalizeKey;`)(); // eslint-disable-line no-new-func
  for (const link of ['https://m.instagram.com/Page.One/', 'https://www.instagram.com/_u/page.one', 'https://www.instagram.com/page.one/', '@page.one']) {
    assert.equal(scriptKey(link), 'page.one', link);
  }
});

test('rates without a %: 0.035 next to counts that give 3.5% is read as 3.5%', () => {
  const res = Core.parseImportFile(enc('USERNAME,Follower,ER,AV LIKE,AV COMMENTS\npage.z,10000,0.035,340,10\npage.w,10000,0.9,40,10\n'), 'r.csv');
  assert.equal(res.profiles[0].er, 3.5);
  assert.equal(res.profiles[1].er, 0.9, 'kept: 0.9 is closer to the computed 0.5% than 90%');
});

test('a 0.00% rate next to real counts is treated as missing (computed instead)', () => {
  const csv = [
    'USERNAME,Follower,ER,V.R.,AV VIEW,AV LIKE,AV COMMENTS',
    'page.q,10000,0.00%,0%,3000,340,10',
    'page.r,10000,0%,0%,0,0,0'
  ].join('\n');
  const res = Core.parseImportFile(enc(csv), 'z.csv');
  assert.equal(res.profiles[0].er, 3.5);
  assert.equal(res.profiles[0].vr, 30);
  assert.equal(res.profiles[1].er, 0);
});

test('typing a price for an imported row keeps the ER / V.R. / likes per comment of the file', () => {
  const csv = 'USERNAME,Follower,ER,V.R.,AV VIEW,LIKES PER COMMENT\nrates.only,10000,5.2%,33%,,18.5\nrounded.views,15400,3.5%,33.44%,5.1K,20\n';
  const [rates, rounded] = Core.parseImportFile(enc(csv), 'team.csv').profiles;
  // The edit dialog always sends every count, changed or not.
  const save = (p, changes) => Core.recalculateProfileMetrics(p, {
    followers: p.followers, avgViews: p.avgViews, avgLikes: p.avgLikes, avgComments: p.avgComments, pricePerReel: '20M', contactInfo: '', ...changes
  });
  const priced = save(rates);
  assert.equal(priced.pricePerReel, '20M');
  assert.equal(priced.erFormatted, '5.20%', 'was 0.00%');
  assert.equal(priced.erAboveBenchmark, true);
  assert.equal(priced.vrFormatted, '33.00%', 'was 0.00%');
  assert.equal(priced.vrBand, 'High');
  assert.equal(priced.likesPerComment, 18.5);
  assert.equal(save(rounded).vrFormatted, '33.44%', 'was 33.12%, computed from the rounded 5.1K');
  // Nothing to compute from: a corrected follower count must not wipe the rate either.
  const moreFollowers = save(rates, { followers: 200000 });
  assert.equal(moreFollowers.erFormatted, '5.20%');
  assert.equal(moreFollowers.erBenchmark, 1.7);
  // Typed counts still win.
  const typed = save(rates, { avgLikes: 900, avgComments: 100, avgViews: 2000 });
  assert.deepEqual([typed.erFormatted, typed.vrFormatted, typed.likesPerComment], ['10.00%', '20.00%', 9]);
  assert.equal(save(rounded, { followers: 5100 }).vrFormatted, '100.00%');
});

console.log('Merging into the list');

const existing = [
  { username: 'mmd.fate', followers: 11000, er: 3, erFormatted: '3.00%', pricePerReel: '', contactInfo: '0912', dataSource: 'api', scrapedAt: '2026-11-01T00:00:00Z' },
  { username: 'kept.page', followers: 500, pricePerReel: '1M', contactInfo: '', dataSource: 'api', scrapedAt: '2026-11-02T00:00:00Z' }
];
const imported = Core.parseImportFile(Core.generateXlsxBytes(SAMPLE), 'team.xlsx', { importedAt: '2026-12-01T00:00:00Z' }).profiles;

test('merge (default): new rows are added, existing rows keep their numbers and get empty fields filled', () => {
  const res = Core.mergeImportedProfiles(existing, imported, { mode: 'merge' });
  assert.equal(res.added, 1);
  assert.equal(res.updated, 1);
  assert.equal(res.unchanged, 0);
  assert.equal(res.total, 3);
  const mmd = res.list.find((p) => p.username === 'mmd.fate');
  assert.equal(mmd.followers, 11000, 'scraped numbers kept');
  assert.equal(mmd.dataSource, 'api');
  assert.equal(mmd.pricePerReel, '=IMPORTDATA("http://x")', 'empty price filled from the file');
  assert.equal(mmd.contactInfo, '0912', 'typed contact kept');
  assert.equal(res.list[2].username, 'Second_Page');
  // Running the same import again changes nothing.
  const again = Core.mergeImportedProfiles(res.list, imported, { mode: 'merge' });
  assert.equal(again.added, 0);
  assert.equal(again.updated, 0);
  assert.equal(again.unchanged, 2);
});

test('merge with overwrite: the file\'s numbers replace the row, typed Price/ID survive empty file cells', () => {
  const fileRows = Core.parseImportFile(enc('USERNAME,Follower,Price/REEL,ID/Phone\nmmd.fate,13000,,\nkept.page,,2M,\n'), 'f.csv').profiles;
  const res = Core.mergeImportedProfiles(existing, fileRows, { mode: 'merge', overwrite: true });
  const mmd = res.list.find((p) => p.username === 'mmd.fate');
  assert.equal(mmd.followers, 13000);
  assert.equal(mmd.dataSource, 'import');
  assert.equal(mmd.contactInfo, '0912');
  const kept = res.list.find((p) => p.username === 'kept.page');
  assert.equal(kept.followers, 500, 'a file row without followers never wipes a scraped row');
  assert.equal(kept.pricePerReel, '1M', 'keep-mine: only empty fields are filled');
});

test('a phone or price list next to a statistics file never wipes its numbers', () => {
  const read = (csv, name) => Core.parseImportFile(enc(csv), name).profiles;
  const stats = read('USERNAME,Follower,ER,Price/REEL\npage.a,12000,3.5%,10M\npage.b,800,1%,\n', 'a-stats.csv');
  const phones = read('USERNAME,ID/Phone,Price/REEL\nPAGE.A,09121234567,\npage.b,,2M\npage.c,@c_mgr,\n', 'b-phones.csv');
  const brief = (p) => [p.username, p.followers, p.er, p.pricePerReel, p.contactInfo];
  const expected = [['page.a', 12000, 3.5, '10M', '09121234567'], ['page.b', 800, 1, '2M', ''], ['page.c', 0, 0, '', '@c_mgr']];
  assert.deepEqual(Core.combineImportedProfiles([...stats, ...phones]).map(brief), expected);
  assert.deepEqual(Core.mergeImportedProfiles([], [...stats, ...phones], {}).list.map(brief), expected);
  assert.equal(Core.combineImportedProfiles([...stats, ...phones])[0].importedFrom, 'a-stats.csv');
  // The same inside one file; with numbers in both rows the later one still wins.
  const one = Core.parseImportFile(enc('USERNAME,Follower,ID/Phone\npage.a,12000,\npage.a,,0912\npage.d,5,\npage.d,7,\n'), 'one.csv');
  assert.deepEqual(one.profiles.map((p) => [p.username, p.followers, p.contactInfo]), [['page.a', 12000, '0912'], ['page.d', 7, '']]);
  assert.equal(one.duplicatesInFile, 2);
});

test('replace: the list becomes the file', () => {
  const res = Core.mergeImportedProfiles(existing, imported, { mode: 'replace' });
  assert.equal(res.total, 2);
  assert.equal(res.removed, 2);
  assert.deepEqual(res.list.map((p) => p.username), ['mmd.fate', 'Second_Page']);
});

test('source helpers: summarize, filter and timestamps', () => {
  const list = Core.mergeImportedProfiles(existing, imported, {}).list.concat(
    Core.parseImportFile(enc('USERNAME\nother.page\n'), 'other.csv', { importedAt: '2026-12-05T00:00:00Z' }).profiles
  );
  const sources = Core.summarizeProfileSources(list);
  assert.deepEqual(sources.map((s) => [s.key, s.count]), [['scraped', 2], ['file:other.csv', 1], ['file:team.xlsx', 1]]);
  assert.equal(Core.filterProfilesBySource(list, 'all').length, 4);
  assert.equal(Core.filterProfilesBySource(list, 'scraped').length, 2);
  assert.equal(Core.filterProfilesBySource(list, 'imported').length, 2);
  assert.deepEqual(Core.filterProfilesBySource(list, 'file:team.xlsx').map((p) => p.username), ['Second_Page']);
  assert.equal(Core.getProfileTimestamp(list[3]), Date.parse('2026-12-05T00:00:00Z'));
});

test('re-scraping an imported row clears its file tag', () => {
  const fresh = Core.calculateProfileMetrics({ username: 'Second_Page', followers: 1000, posts: [] });
  assert.equal(fresh.importedFrom, '');
  assert.equal(fresh.importedAt, '');
  const merged = Core.deduplicateProfiles([imported[1], fresh]);
  assert.equal(merged.length, 1);
  assert.equal(Core.getProfileSource(merged[0]).kind, 'scraped');
});

console.log('Google Sheet sync safety');

test('Price/REEL that looks like a formula is sent to the sheet as text', () => {
  const row = Core.formatProfileForSheetRow(SAMPLE[0]);
  const price = row[8];
  assert.equal(price, '\'=IMPORTDATA("http://x")');
  assert.equal(Core.formatProfileForSheetRow({ ...SAMPLE[0], pricePerReel: '+1 000' })[8], "'+1 000");
  assert.equal(Core.formatProfileForSheetRow({ ...SAMPLE[0], pricePerReel: '2M' })[8], '2M');
  // A price typed in the sheet itself (kept on sync) is not touched.
  assert.equal(Core.formatProfileForSheetRow({ ...SAMPLE[0], pricePerReel: '' }, '=A1*2')[8], '=A1*2');
});

test('the Apps Script also stores formula-looking prices as text', () => {
  const code = Core.generateGoogleAppsScriptCode('secret-token');
  assert.match(code, /if \(\/\^\[=\+\\-@\]\/\.test\(price\)\) price = "'" \+ price;/);
  // The generated script must still be valid JavaScript.
  new Function(code); // eslint-disable-line no-new-func
});

console.log(`\nAll v1.3 import tests passed (${passed} passed${skipped ? `, ${skipped} skipped` : ''}).`);
