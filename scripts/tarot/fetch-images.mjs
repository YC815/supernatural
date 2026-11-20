// 從 Wikimedia Commons 下載 Rider-Waite-Smith 1909/1910 原版牌圖（公有領域）到 public/tarot/。
// 用法：node scripts/tarot/fetch-images.mjs [--dry]   可重跑；已存在的檔案會略過。
// 只收 License 標示為公有領域、且說明文字提到 1909/1910 的檔案；其餘列出並略過。
// Commons 縮圖對 PNG 仍是 PNG，故以 macOS `sips` 轉成 JPEG。
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public', 'tarot');
const UA = 'tarot-image-fetch/1.0';
const API = 'https://commons.wikimedia.org/w/api.php';
const DRY = process.argv.includes('--dry');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MAJOR = [
  ['00', 'fool', 'The Fool'],
  ['01', 'magician', 'The Magician'],
  ['02', 'high-priestess', 'The High Priestess'],
  ['03', 'empress', 'The Empress'],
  ['04', 'emperor', 'The Emperor'],
  ['05', 'hierophant', 'The Hierophant'],
  ['06', 'lovers', 'The Lovers'],
  ['07', 'chariot', 'The Chariot'],
  ['08', 'fortitude', 'Strength'],
  ['09', 'hermit', 'The Hermit'],
  ['10', 'wheel-of-fortune', 'Wheel of Fortune'],
  ['11', 'justice', 'Justice'],
  ['12', 'hanged-man', 'The Hanged Man'],
  ['13', 'death', 'Death'],
  ['14', 'temperance', 'Temperance'],
  ['15', 'devil', 'The Devil'],
  ['16', 'tower', 'The Tower'],
  ['17', 'star', 'The Star'],
  ['18', 'moon', 'The Moon'],
  ['19', 'sun', 'The Sun'],
  ['20', 'last-judgment', 'Judgement'],
  ['21', 'world', 'The World'],
];

const SUITS = [
  ['wands', 'Wands'],
  ['cups', 'Cups'],
  ['swords', 'Swords'],
  ['pentacles', 'Pentacles'],
];
const COURT = { 11: ['page', 'Page'], 12: ['knight', 'Knight'], 13: ['queen', 'Queen'], 14: ['king', 'King'] };

function buildList() {
  const list = MAJOR.map(([n, slug, name]) => ({
    file: `major-${n}-${slug}.jpg`,
    title: `File:RWS Tarot 1910 - ${n} ${name}.png`,
  }));
  for (const [suit, S] of SUITS) {
    for (let n = 1; n <= 14; n++) {
      const nn = String(n).padStart(2, '0');
      const rank = n === 1 ? 'Ace' : COURT[n]?.[1];
      const label = rank ? `${nn} (${rank})` : nn;
      const slug = n <= 10 ? nn : COURT[n][0];
      list.push({ file: `${suit}-${slug}.jpg`, title: `File:RWS Tarot 1910 - ${S} ${label}.png` });
    }
  }
  return list;
}

async function api(params) {
  for (let attempt = 0; attempt < 5; attempt++) {
    await sleep(400);
    const res = await fetch(`${API}?${new URLSearchParams({ format: 'json', ...params })}`, {
      headers: { 'User-Agent': UA },
    });
    if (res.ok) return res.json();
    await sleep(5000 * (attempt + 1));
  }
  throw new Error('API failed');
}

const strip = (s) => (s ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

async function fetchInfo(list) {
  const info = new Map();
  for (let i = 0; i < list.length; i += 20) {
    const chunk = list.slice(i, i + 20);
    const j = await api({
      action: 'query',
      titles: chunk.map((c) => c.title).join('|'),
      prop: 'imageinfo',
      iiprop: 'url|extmetadata',
      iiurlwidth: '600',
    });
    for (const p of Object.values(j.query.pages)) {
      info.set(p.title, p.imageinfo?.[0]);
    }
  }
  return info;
}

function isPublicDomain(md) {
  const lic = `${md.License?.value ?? ''} ${md.LicenseShortName?.value ?? ''}`.toLowerCase();
  const ok = /(^|\W)pd(\W|$)|public domain/.test(lic);
  const desc = strip(`${md.ImageDescription?.value ?? ''} ${md.Credit?.value ?? ''} ${md.ObjectName?.value ?? ''}`);
  const era = /19(09|10)/.test(desc) || /19(09|10)/.test(strip(md.DateTimeOriginal?.value));
  const modern = /1971|u\.?s\.? games/i.test(desc);
  return { ok: ok && !modern, era, desc };
}

async function download(url, dest) {
  for (let attempt = 0; attempt < 5; attempt++) {
    await sleep(400);
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    await sleep(5000 * (attempt + 1));
  }
  throw new Error(`download failed: ${url}`);
}

mkdirSync(OUT, { recursive: true });
const list = buildList();
const info = await fetchInfo(list);
const manifest = [];
const skipped = [];

for (const item of list) {
  const ii = info.get(item.title);
  if (!ii) {
    skipped.push({ ...item, reason: 'not found on Commons' });
    continue;
  }
  const md = ii.extmetadata ?? {};
  const { ok, era, desc } = isPublicDomain(md);
  if (!ok || !era) {
    skipped.push({ ...item, reason: `license=${md.LicenseShortName?.value} era1909/1910=${era}` });
    continue;
  }
  manifest.push({
    file: item.file,
    commonsTitle: item.title.replace(/^File:/, ''),
    commonsUrl: ii.descriptionurl,
    license: md.LicenseShortName?.value ?? md.License?.value,
    artist: strip(md.Artist?.value),
    description: desc.slice(0, 300),
  });
  const dest = join(OUT, item.file);
  if (DRY || existsSync(dest)) continue;
  const tmp = `${dest}.png`;
  writeFileSync(tmp, await download(ii.thumburl, dest));
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '75', '--resampleWidth', '600', tmp, '--out', dest], { stdio: 'ignore' });
  rmSync(tmp);
  console.log('ok', item.file);
}

if (!DRY) {
  // 重跑時 manifest 一律以當次查詢結果為準
  writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
}
console.log(`accepted ${manifest.length}/${list.length}`);
for (const s of skipped) console.log('SKIPPED', s.file, s.reason);
