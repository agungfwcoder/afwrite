// Checklist (daftar tugas ala GitLab) dan tabel: slash menu, toolbar, shortcut markdown,
// centang lewat klik, toolbar tabel, Tab/Enter di sel, dan mode artikel tanpa keduanya.
import { launch, BASE_URL, SHOTS } from './setup.mjs';

const { browser } = await launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

const results = [];
const bail = (e) => { console.log(results.join('\n')); console.log('ERROR', e.message.split('\n')[0]); process.exit(1); };
process.on('uncaughtException', bail);
process.on('unhandledRejection', bail);
const check = (name, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  -> ' + extra : ''}`);
const wait = (ms = 150) => page.waitForTimeout(ms);

await page.goto(`${BASE_URL}/?lang=id`);
await page.waitForSelector('.afw-btn');

async function mount(id, options = '{}', content = '<p></p>') {
  const html = `<div id="${id}" x-data="wysiwyg({ lang: 'id', ...${options} })">${content}</div>`;
  await page.evaluate(({ id, html }) => {
    document.getElementById(`${id}-host`)?.remove();
    const host = document.createElement('div');
    host.id = `${id}-host`;
    host.innerHTML = html;
    document.body.prepend(host);
  }, { id, html });
  await page.waitForSelector(`#${id} .afw-content`);
}
const data = (id) => `Alpine.$data(document.getElementById('${id}'))`;
const out = (id) => page.evaluate(`${data(id)}.getHTML()`);
const set = async (id, html) => {
  await page.evaluate(`${data(id)}.setHTML(${JSON.stringify(html)})`);
  await page.click(`#${id} .afw-content`);
  await page.keyboard.press('ControlOrMeta+End');
};
// Paste sungguhan (ClipboardEvent) ke editor yang sedang fokus.
const paste = (id, html) => page.evaluate(({ id, html }) => {
  const data = new DataTransfer();
  data.setData('text/html', html);
  document.querySelector(`#${id} .afw-content`).dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
}, { id, html });
const visible = (sel) => page.$eval(sel, (el) => el.classList.contains('afw-is-ready')).catch(() => false);

// ---------- Checklist ----------
await mount('cek');
await set('cek', '');
await page.keyboard.type('/check');
await wait();
const slashItems = await page.$$eval('#cek .afw-menu-item .afw-menu-label', (els) => els.map((e) => e.textContent));
check('Slash: "/check" menemukan Checklist', slashItems[0] === 'Checklist', JSON.stringify(slashItems));
await page.keyboard.press('Enter');
await page.keyboard.type('Beli susu');
await page.keyboard.press('Enter');
await page.keyboard.type('Bayar listrik');
await wait();
check('Checklist dari slash menu', (await out('cek')) === '<ul data-type="taskList"><li data-checked="false">Beli susu</li><li data-checked="false">Bayar listrik</li></ul>', await out('cek'));

await page.click('#cek .afw-content li:first-child input[type="checkbox"]');
await wait();
check('Klik kotak centang menandai selesai', (await out('cek')).includes('<li data-checked="true">Beli susu</li>'), await out('cek'));
check('Item selesai dicoret', await page.$eval('#cek .afw-content li[data-checked="true"] p', (p) => getComputedStyle(p).textDecorationLine.includes('line-through')));

// Tab = sub-item; Enter di item kosong = keluar dari list.
await page.keyboard.press('Enter');
await page.keyboard.press('Tab');
await page.keyboard.type('Sub');
await wait();
check('Tab di checklist = sub-checklist', (await out('cek')).includes('Bayar listrik<ul data-type="taskList"><li data-checked="false">Sub</li></ul>'), await out('cek'));
await page.keyboard.press('Enter');
await page.keyboard.press('Enter');
await page.keyboard.press('Enter');
await page.keyboard.type('Paragraf');
await wait();
check('Enter di item kosong keluar dari checklist', (await out('cek')).endsWith('</ul><p>Paragraf</p>'), await out('cek'));

// Shift+Tab di item tingkat teratas tidak memecah list (seperti GitLab / Google Docs).
await set('cek', '<ul><li>a</li><li>b</li><li>c</li></ul>');
await page.evaluate(() => getSelection().collapse(document.querySelectorAll('#cek .afw-content li p')[1].firstChild, 1));
await wait();
await page.keyboard.press('Shift+Tab');
await wait();
check('Shift+Tab di item tingkat teratas: list utuh', (await out('cek')) === '<ul><li>a</li><li>b</li><li>c</li></ul>', await out('cek'));
await page.keyboard.press('Tab');
await page.keyboard.press('Shift+Tab');
await wait();
check('Tab lalu Shift+Tab kembali seperti semula', (await out('cek')) === '<ul><li>a</li><li>b</li><li>c</li></ul>', await out('cek'));

// Shortcut markdown.
await set('cek', '');
await page.keyboard.type('[ ] satu');
await wait();
check('Markdown "[ ] " -> checklist', (await out('cek')) === '<ul data-type="taskList"><li data-checked="false">satu</li></ul>', await out('cek'));
await set('cek', '');
await page.keyboard.type('[x] dua');
await wait();
check('Markdown "[x] " -> sudah dicentang', (await out('cek')) === '<ul data-type="taskList"><li data-checked="true">dua</li></ul>', await out('cek'));
await set('cek', '');
await page.keyboard.type('- [ ] tiga');
await wait();
check('Markdown "- [ ] " ala GitLab', (await out('cek')) === '<ul data-type="taskList"><li data-checked="false">tiga</li></ul>', await out('cek'));
await set('cek', '<p>x</p>');
await page.keyboard.press('Enter');
await page.keyboard.type('[ ]x');
await wait();
check('"[ ]" di tengah teks tidak berubah', (await out('cek')) === '<p>x</p><p>[ ]x</p>', await out('cek'));

// Tombol toolbar.
await set('cek', '<p>tugas</p>');
await page.click('#cek .afw-toolbar .afw-btn[aria-label="Checklist"]');
await wait();
check('Tombol toolbar Checklist', (await out('cek')) === '<ul data-type="taskList"><li data-checked="false">tugas</li></ul>', await out('cek'));
check('Tombol Checklist aktif', await page.$eval('#cek .afw-toolbar .afw-btn[aria-label="Checklist"]', (b) => b.classList.contains('afw-is-active')));

// Paste dari GitLab.
await set('cek', '');
await paste('cek', '<ul class="task-list"><li class="task-list-item"><input type="checkbox" checked disabled> a</li><li class="task-list-item"><input type="checkbox" disabled> b</li></ul>');
await wait();
check('Paste checklist dari GitLab', (await out('cek')) === '<ul data-type="taskList"><li data-checked="true">a</li><li data-checked="false">b</li></ul>', await out('cek'));

// Read-only: kotak centang tidak mengubah isi.
await page.evaluate(`${data('cek')}.setReadOnly(true)`);
await page.click('#cek .afw-content li:last-child input[type="checkbox"]');
await wait();
check('Read-only: centang tidak berubah', (await out('cek')).includes('<li data-checked="false">b</li>'), await out('cek'));
await page.evaluate(`${data('cek')}.setReadOnly(false)`);
await page.screenshot({ path: `${SHOTS}/15-checklist.png`, clip: { x: 0, y: 0, width: 900, height: 360 } });

// ---------- Tabel ----------
await mount('tab');
await set('tab', '<p>Awal</p>');
await page.keyboard.press('Enter');
await page.keyboard.type('/tabel');
await wait();
await page.keyboard.press('Enter');
await wait();
const empty = '<tr><td></td><td></td><td></td></tr>';
check('Slash: tabel 3x3 dengan baris judul', (await out('tab')) === `<p>Awal</p><table><tbody><tr><th></th><th></th><th></th></tr>${empty}${empty}</tbody></table>`, await out('tab'));
check('Kursor di sel pertama', await page.evaluate(() => getSelection().anchorNode?.closest?.('th') === document.querySelector('#tab .afw-content th')));

await page.keyboard.type('Nama');
await page.keyboard.press('Tab');
await page.keyboard.type('Umur');
await page.keyboard.press('Tab');
await page.keyboard.press('Tab');
await page.keyboard.type('Ani');
await page.keyboard.press('Enter');
await page.keyboard.type('Budi');
await wait();
const html1 = await out('tab');
check('Tab pindah sel, Enter = baris baru di sel', html1.includes('<tr><th>Nama</th><th>Umur</th><th></th></tr><tr><td>Ani<br>Budi</td>'), html1);

check('Toolbar tabel muncul', await visible('#tab .afw-tablebar'));
const tableLabels = await page.$$eval('#tab .afw-tablebar .afw-btn', (els) => els.map((b) => b.getAttribute('aria-label')));
check('Toolbar tabel berisi 6 tombol', tableLabels.length === 6, JSON.stringify(tableLabels));
check('Tombol baris judul aktif', await page.$eval('#tab .afw-tablebar .afw-btn[aria-label="Baris judul"]', (b) => b.classList.contains('afw-is-active')));
await page.screenshot({ path: `${SHOTS}/15-tabel.png`, clip: { x: 0, y: 0, width: 900, height: 420 } });

const rows = () => page.$$eval('#tab .afw-content tr', (els) => els.length);
const cols = () => page.$$eval('#tab .afw-content tr:first-child > *', (els) => els.length);
await page.click('#tab .afw-tablebar .afw-btn[aria-label="Tambah baris di bawah"]');
await wait();
check('Tambah baris', (await rows()) === 4);
await page.click('#tab .afw-tablebar .afw-btn[aria-label="Tambah kolom di kanan"]');
await wait();
check('Tambah kolom', (await cols()) === 4);
await page.click('#tab .afw-tablebar .afw-btn[aria-label="Hapus kolom"]');
await wait();
check('Hapus kolom', (await cols()) === 3);
await page.click('#tab .afw-tablebar .afw-btn[aria-label="Hapus baris"]');
await wait();
check('Hapus baris', (await rows()) === 3);
await page.click('#tab .afw-tablebar .afw-btn[aria-label="Baris judul"]');
await wait();
check('Matikan baris judul', !(await out('tab')).includes('<th>'), await out('tab'));
await page.click('#tab .afw-tablebar .afw-btn[aria-label="Baris judul"]');
await wait();

// Di dalam tabel: blok lain (list, judul, tabel) tidak berlaku.
const disabled = await page.evaluate(`['ul', 'checklist', 'h2', 'table'].map((c) => ${data('tab')}.disabled[c])`);
check('Di sel: list/judul/tabel nonaktif', disabled.every(Boolean), JSON.stringify(disabled));

// Tab di sel terakhir menambah baris.
await page.evaluate(() => {
  const cells = document.querySelectorAll('#tab .afw-content td');
  const p = cells[cells.length - 1].querySelector('p');
  getSelection().collapse(p, 0);
});
await wait();
await page.keyboard.press('Tab');
await wait();
check('Tab di sel terakhir = baris baru', (await rows()) === 4);

// Muat ulang: HTML stabil.
const before = await out('tab');
await page.evaluate(`${data('tab')}.setHTML(${data('tab')}.getHTML())`);
check('setHTML(getHTML()) stabil', (await out('tab')) === before, await out('tab'));

// Klik di luar tabel: toolbar tabel hilang. Hapus tabel lewat tombol.
await page.click('#tab .afw-content > p');
await wait();
check('Toolbar tabel hilang di luar tabel', !(await visible('#tab .afw-tablebar')));
await page.click('#tab .afw-content td');
await wait();
await page.click('#tab .afw-tablebar .afw-btn[aria-label="Hapus tabel"]');
await wait();
check('Hapus tabel', !(await out('tab')).includes('<table>'), await out('tab'));

// Paste tabel (mis. dari Google Sheets / Excel).
await set('tab', '');
await paste('tab', '<table style="border-collapse:collapse"><tr><td style="font-weight:bold">a</td><td>b</td></tr><tr><td>c</td><td>d</td></tr></table>');
await wait();
check('Paste tabel', (await out('tab')) === '<table><tbody><tr><td><b>a</b></td><td>b</td></tr><tr><td>c</td><td>d</td></tr></tbody></table>', await out('tab'));

// Tabel lebar bisa digeser, halaman tidak ikut melebar.
await set('tab', `<table><tr>${'<td>kolom</td>'.repeat(40)}</tr></table>`);
await wait();
const scroll = await page.$eval('#tab .afw-content .tableWrapper', (w) => ({ sw: w.scrollWidth, cw: w.clientWidth, overflow: getComputedStyle(w).overflowX }));
check('Tabel lebar: wrapper bisa digeser', scroll.sw > scroll.cw && scroll.overflow === 'auto', JSON.stringify(scroll));

// ---------- Mode artikel & formats ----------
await mount('art', "{ title: true }", '<h1>Judul</h1><p>x</p>');
await page.click('#art .afw-content > p');
await page.keyboard.press('End');
await page.keyboard.press('Enter');
await page.keyboard.type('/');
await wait();
const artBlocks = await page.$$eval('#art .afw-menu-item .afw-menu-label', (els) => els.map((e) => e.textContent));
check('Mode artikel: tanpa checklist & tabel', artBlocks.length > 5 && !artBlocks.includes('Checklist') && !artBlocks.includes('Tabel'), JSON.stringify(artBlocks));
await page.keyboard.press('Escape');
check('Mode artikel: tanpa toolbar tabel', (await page.$$eval('#art .afw-tablebar .afw-btn', (els) => els.length)) === 0);

await mount('fmt', "{ formats: ['table'] }", '<p>x</p>');
const fmtToolbar = await page.$$eval('#fmt .afw-toolbar .afw-btn', (els) => els.map((b) => b.getAttribute('aria-label')));
check('formats: [\'table\'] -> tombol Tabel tanpa Checklist', fmtToolbar.includes('Tabel') && !fmtToolbar.includes('Checklist'), JSON.stringify(fmtToolbar));

check('Tanpa error JavaScript', errors.length === 0, errors.join(' | '));
console.log(results.join('\n'));
await browser.close();
process.exit(results.some((r) => r.startsWith('FAIL')) ? 1 : 0);
