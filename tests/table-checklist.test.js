import { createDocument, getHTMLFromFragment, getSchema } from '@tiptap/core';
import { describe, expect, test } from 'vitest';
import { normalizeFormats } from '../src/core/formats.js';
import { fromJSON, toJSON } from '../src/core/model.js';
import { sanitize } from '../src/core/sanitize.js';
import { createExtensions } from '../src/core/schema.js';

// Jalur yang sama dengan Editor: setHTML (sanitize -> parse ProseMirror) lalu getHTML (serialize -> sanitize).
function loader(opts = {}) {
  const schema = getSchema(createExtensions({ formats: normalizeFormats(opts.formats, opts.title), title: opts.title }));
  return (html) => {
    const doc = createDocument(sanitize(html, opts) || '<p></p>', schema);
    return sanitize(getHTMLFromFragment(doc.content, schema), opts);
  };
}
const load = loader();

describe('checklist', () => {
  test.each([
    // Format sendiri (stabil saat dimuat ulang).
    ['<ul data-type="taskList"><li data-checked="true">a</li><li data-checked="false">b</li></ul>',
      '<ul data-type="taskList"><li data-checked="true">a</li><li data-checked="false">b</li></ul>'],
    // Hasil render GitLab / GitHub (input checkbox).
    ['<ul class="task-list"><li class="task-list-item"><input type="checkbox" class="task-list-item-checkbox" checked disabled> selesai</li>' +
      '<li class="task-list-item"><input type="checkbox" disabled> belum</li></ul>',
      '<ul data-type="taskList"><li data-checked="true">selesai</li><li data-checked="false">belum</li></ul>'],
    // HTML Tiptap (label + input + div).
    ['<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><label><input type="checkbox" checked><span></span></label><div><p>a</p></div></li></ul>',
      '<ul data-type="taskList"><li data-checked="true">a</li></ul>'],
    // Google Docs.
    ['<ul><li role="checkbox" aria-checked="true">a</li><li role="checkbox" aria-checked="false">b</li></ul>',
      '<ul data-type="taskList"><li data-checked="true">a</li><li data-checked="false">b</li></ul>'],
    // Teks markdown "[ ]" / "[x]".
    ['<ul><li>[x] a</li><li>[ ] b</li></ul>', '<ul data-type="taskList"><li data-checked="true">a</li><li data-checked="false">b</li></ul>'],
    // <ol> berisi tugas -> checklist; item tanpa status dianggap belum dicentang.
    ['<ol><li data-checked="true">a</li><li>b</li></ol>', '<ul data-type="taskList"><li data-checked="true">a</li><li data-checked="false">b</li></ul>'],
    // Bertingkat, juga campur list biasa.
    ['<ul data-type="taskList"><li data-checked="false">a<ul data-type="taskList"><li data-checked="true">b</li></ul><ul><li>c</li></ul></li></ul>',
      '<ul data-type="taskList"><li data-checked="false">a<ul data-type="taskList"><li data-checked="true">b</li></ul><ul><li>c</li></ul></li></ul>'],
    // data-checked di list biasa / data-type lain dibuang.
    ['<ul data-type="x"><li>a</li></ul>', '<ul><li>a</li></ul>'],
    ['<p>[ ] bukan item list</p>', '<p>[ ] bukan item list</p>'],
  ])('%s', (input, expected) => {
    expect(sanitize(input)).toBe(expected);
    expect(load(input)).toBe(expected);
  });

  test('tanpa format checklist: list biasa', () => {
    const opts = { formats: ['table'] };
    const html = '<ul data-type="taskList"><li data-checked="true">a</li></ul>';
    expect(sanitize(html, opts)).toBe('<ul><li>a</li></ul>');
    expect(loader(opts)(html)).toBe('<ul><li>a</li></ul>');
  });

  test('mode artikel: tidak ada checklist', () => {
    expect(sanitize('<h1>J</h1><ul data-type="taskList"><li data-checked="true">a</li></ul>', { title: true })).toBe('<h1>J</h1><ul><li>a</li></ul>');
  });
});

describe('tabel', () => {
  test.each([
    ['<table><tbody><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></tbody></table>',
      '<table><tbody><tr><th>A</th><th>B</th></tr><tr><td>1</td><td>2</td></tr></tbody></table>'],
    // thead/tfoot, urutan dipertahankan; atribut & style dibuang.
    ['<table border="1" style="width:100%"><tfoot><tr><td>f</td></tr></tfoot><thead><tr><th style="color:red">h</th></tr></thead><tbody><tr><td class="x">b</td></tr></tbody></table>',
      '<table><tbody><tr><th>h</th></tr><tr><td>b</td></tr><tr><td>f</td></tr></tbody></table>'],
    // Baris yang kurang sel dilengkapi; sel kosong tetap ada.
    ['<table><tr><td>a</td><td>b</td></tr><tr><td>c</td></tr></table>',
      '<table><tbody><tr><td>a</td><td>b</td></tr><tr><td>c</td><td></td></tr></tbody></table>'],
    // colspan / rowspan dipertahankan.
    ['<table><tr><td colspan="2">a</td></tr><tr><td rowspan="2">b</td><td>c</td></tr><tr><td>d</td></tr></table>',
      '<table><tbody><tr><td colspan="2">a</td></tr><tr><td rowspan="2">b</td><td>c</td></tr><tr><td>d</td></tr></tbody></table>'],
    // Isi sel: format inline dipertahankan, blok menjadi baris (<br>).
    ['<table><tr><td><p><b>a</b></p><p>b</p><ul><li>c</li></ul></td></tr></table>',
      '<table><tbody><tr><td><b>a</b><br>b<br>c</td></tr></tbody></table>'],
    // Format dari style sel (Google Sheets / Excel).
    ['<table><tr><td style="font-weight:bold">a</td><td style="font-style:italic">b</td></tr></table>',
      '<table><tbody><tr><td><b>a</b></td><td><i>b</i></td></tr></tbody></table>'],
    // Caption menjadi paragraf di atas tabel.
    ['<table><caption>Judul</caption><tr><td>a</td></tr></table>', '<p>Judul</p><table><tbody><tr><td>a</td></tr></tbody></table>'],
    // Tabel di dalam paragraf diangkat keluar.
    ['<p>x<table><tr><td>a</td></tr></table>y</p>', '<p>x</p><table><tbody><tr><td>a</td></tr></tbody></table><p>y</p>'],
    // Tabel bertingkat: jadi teks di sel induknya.
    ['<table><tr><td>a<table><tr><td>b</td><td>c</td></tr></table></td></tr></table>',
      '<table><tbody><tr><td>a<br>b c</td></tr></tbody></table>'],
    ['<table></table>', ''],
  ])('%s', (input, expected) => {
    expect(sanitize(input)).toBe(expected);
    expect(load(input)).toBe(expected);
  });

  test('tabel di dalam item list dipertahankan; di kutipan menjadi teks', () => {
    expect(sanitize('<ul><li>a<table><tr><td>b</td><td>c</td></tr><tr><td>d</td></tr></table></li></ul>'))
      .toBe('<ul><li>a<table><tbody><tr><td>b</td><td>c</td></tr><tr><td>d</td><td></td></tr></tbody></table></li></ul>');
    expect(sanitize('<ul data-type="taskList"><li data-checked="true">a<table><tr><td>b</td></tr></table></li></ul>', { formats: ['checklist', 'table'] }))
      .toBe('<ul data-type="taskList"><li data-checked="true">a<table><tbody><tr><td>b</td></tr></tbody></table></li></ul>');
    expect(sanitize('<blockquote><table><tr><td>a</td></tr></table></blockquote>')).toBe('<blockquote>a</blockquote>');
  });

  test('format inline yang membungkus tabel masuk ke tiap sel', () => {
    expect(sanitize('<b><table><tr><td>a</td><td>b</td></tr></table></b>'))
      .toBe('<table><tbody><tr><td><b>a</b></td><td><b>b</b></td></tr></tbody></table>');
  });

  test('tanpa format table: isi menjadi paragraf (seperti sebelumnya)', () => {
    const html = '<table><tr><td>a</td><td>b</td></tr><tr><td>c</td></tr></table>';
    expect(sanitize(html, { formats: ['checklist'] })).toBe('<p>a b</p><p>c</p>');
    expect(sanitize(html, { title: true })).toBe('<p>a b</p><p>c</p>');
  });

  test('colspan/rowspan tidak valid diabaikan, dibatasi', () => {
    expect(sanitize('<table><tr><td colspan="x" rowspan="-1">a</td></tr></table>')).toBe('<table><tbody><tr><td>a</td></tr></tbody></table>');
    expect(sanitize('<table><tr><td rowspan="9">a</td></tr><tr></tr></table>')).toBe('<table><tbody><tr><td>a</td></tr></tbody></table>');
  });
});

describe('JSON', () => {
  test('checklist & tabel bolak-balik', () => {
    const html = '<ul data-type="taskList"><li data-checked="true">a</li></ul>' +
      '<table><tbody><tr><th>h</th></tr><tr><td>b</td></tr></tbody></table>';
    const doc = toJSON(html);
    expect(doc.content.map((n) => n.type)).toEqual(['taskList', 'table']);
    expect(doc.content[0].content[0].attrs.checked).toBe(true);
    expect(fromJSON(doc)).toBe(html);
  });
});
