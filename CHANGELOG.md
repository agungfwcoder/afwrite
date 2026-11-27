# Changelog

## 2.0.0 — 2026-10-20

Engine baru: [Tiptap](https://tiptap.dev) 3 / [ProseMirror](https://prosemirror.net), menggantikan
`contenteditable` + `document.execCommand`. Tampilan, komponen Alpine, API `Editor`, event, dan
format HTML output tetap, sehingga konten v1 tetap terbaca.

Sampai ada pemakai, perubahan kecil berikutnya digabung ke 2.0.0 ini. CDN `@2` dan
`npm install github:agungfwcoder/afwrite#semver:^2` selalu mengambil v2 terbaru.

### Berubah
- `alpinejs` kini peer dependency opsional
- Bahasa antarmuka bawaan kini bahasa Inggris (`lang: 'en'`), termasuk komponen Blade Laravel.
  Pakai `lang: 'id'` (atau `lang="id"` di Blade) untuk bahasa Indonesia
- Perilaku mengetik, list, format, dan kursor ditangani ProseMirror: sama di semua browser,
  tanpa tambalan khusus Chrome/Safari
- JSON memakai format dokumen ProseMirror (`{ type: 'doc', content: [...] }`); format v1
  (`blocks` + `marks` rentang) tidak lagi didukung
- Nama paket menjadi `afwrite` (sebelumnya `wyswyg`, nama yang di npm sudah dipakai paket lain):
  `import afwrite from 'afwrite'`, `import 'afwrite/style.css'`. Berkas build menjadi
  `dist/afwrite.js` & `dist/afwrite.css`. Komponen `x-data="wysiwyg(...)"`, event, dan nama di
  integrasi Laravel (`WyswygHtml`, route `wyswyg.upload`) tidak berubah
- `dist/` ikut di repo agar bisa dipasang dari GitHub dan dimuat lewat CDN
- Build: modul ES `dist/afwrite.js` (Tiptap/ProseMirror sebagai dependency, sekitar 135 KB gzip di
  aplikasi) dan build standalone untuk CDN (lihat di bawah). Build UMD v1 dihapus
- Toolbar & bubble bawaan kini berisi tombol garis bawah, coret (toolbar saja), warna & stabilo,
  dan perataan (lihat Baru). Mode artikel (`title: true`) tetap seperti sebelumnya
- JSON: node `paragraph` & `heading` membawa `attrs.textAlign` (`null` = rata kiri), node `image`
  membawa `attrs.mediaId`
- Catatan konten lama: `<strong>`/`<em>` dibaca, tetapi editor selalu menulis `<b>`/`<i>`. Konten lama
  yang dibuka lalu disimpan ulang akan berubah tag-nya (isinya sama)

### Baru
- Gambar/video yang disisipkan saat kursor di item list masuk di bawah teks item itu (bukan setelah
  seluruh list), dan `<figure>` di `<li>` biasa kini dipertahankan sanitizer. Item checklist dan
  kutipan tetap tanpa media
- **Checklist** ala GitLab (format `checklist`): `/checklist`, tombol toolbar, atau ketik `[ ] `,
  `[x] `, `- [ ] `. Klik kotak untuk mencentang; Tab/Shift+Tab membuat sub-checklist. Output
  `<ul data-type="taskList"><li data-checked="true|false">`. Paste dari GitLab/GitHub (kotak centang),
  Tiptap, dan Google Docs dikenali; item `[ ]`/`[x]` dalam list biasa ikut menjadi checklist
- **Tabel** (format `table`): `/tabel` atau tombol toolbar menyisipkan tabel 3×3 dengan baris
  judul. Toolbar tabel (saat kursor di tabel): tambah/hapus baris & kolom, baris judul, hapus tabel.
  Tab/Shift+Tab pindah sel (Tab di sel terakhir menambah baris), Enter = baris baru di sel. Output
  `<table><tbody><tr><th|td colspan rowspan>`, isi sel teks + `<br>`; paste dari Google Sheets/Excel
  dipertahankan (baris yang kurang sel dilengkapi), tabel lebar bisa digeser. Tanpa format ini
  (dan di mode artikel) isi tabel menjadi paragraf seperti sebelumnya
- JSON: node `taskList`/`taskItem` (`attrs.checked`) dan `table`/`tableRow`/`tableHeader`/`tableCell`
- Whitelist HTMLPurifier di integrasi Laravel ikut menerima checklist & tabel
- **Tanpa Alpine**: `create(el, options)` (CDN: `Afwrite.create`) memberi UI lengkap (toolbar,
  bubble, slash menu, tombol `+`, media bar, palet, pegangan drag) dengan JavaScript biasa. Opsi
  sama dengan `wysiwyg({...})`; event lewat `on('change', fn)` dan event DOM `wysiwyg-*`;
  `destroy()` mengembalikan elemen seperti semula. Komponen Alpine kini adapter tipis di atasnya,
  cara pakainya tidak berubah
- Contoh wrapper React & Vue di `examples/` (diuji dari aplikasi Vite terpisah, termasuk React
  StrictMode) dan halaman docs JavaScript, React, Vue
- UI & konten editor diberi `x-ignore` otomatis, jadi `create()` aman di halaman yang memakai Alpine
- Build standalone `dist/afwrite.min.js` untuk `<script>` / CDN (jsDelivr), sudah berisi
  Tiptap/ProseMirror. Plugin terdaftar otomatis, API di `window.Afwrite`
- Opsi `headings` (bawaan `[2, 3]`): level judul H2–H6. Tombol toolbar & bubble (bubble paling
  banyak 2 level), slash menu, shortcut Ctrl/⌘+Alt+2…6, dan markdown `##`…`######` mengikuti
  level aktif; level lain diturunkan ke level aktif terdekat. Prop Blade `:headings`, dan
  `WyswygHtml::clean()` kini mengizinkan h2–h6
- `toJSON(html, options)` / `fromJSON(doc, options)` menerima `headings`
- Ikon H4, H5, H6 dan helper `withHeadings()` untuk menyusun toolbar sendiri
- Tepat dua level judul aktif (termasuk bawaan): tombolnya tampil sebagai **T** besar dan **t** kecil
  seperti Medium; tiga level atau lebih tetap H2/H3/…
- Opsi `title` (mode artikel ala Medium): baris pertama selalu judul `<h1>` (teks polos), dengan
  placeholder dan label "Judul/Subjudul" di margin kiri saat editor cukup lebar dan bloknya sudah
  berisi. Tombol judul kecil di baris tepat setelah judul membuat subjudul `<p class="afw-subtitle">` (teks + link); di
  tempat lain tetap judul bagian biasa. Format yang tidak berlaku tampil redup. Paste beberapa
  baris ke judul: baris pertama jadi judul, sisanya isi. Prop Blade `:title`, dan
  `WyswygHtml::clean()` mengizinkan `h1` & class `afw-subtitle`
- Mode artikel: gambar, video, dan pemisah boleh di atas judul (teks pertama tetap judul). Tombol
  `+` atau `/` di judul kosong (menu berisi Gambar/Video/Pemisah), atau tempel/seret gambar ke judul,
  memasangnya tepat di atas judul; kursor tetap di judul
- `getMeta()`: `{ image, title, subtitle }` dari gambar pertama, teks pertama, dan teks kedua,
  seperti preview cerita di Medium
- Pindah blok: pegangan ⋮⋮ muncul di kiri blok saat mouse di atasnya (satu slot dengan tombol `+`,
  yang kini 24px). Seret untuk memindah (penanda posisi & satu langkah undo), klik untuk memilih
  blok utuh. Ctrl/⌘+Shift+↑/↓ memindah blok lewat keyboard. Judul/subjudul artikel tidak ikut
  dipindah. Opsi `dragHandle: false` untuk mematikan pegangan. API `moveBlock()`, `selectBlock()`
- `slugify(teks, { maxLength })`: slug untuk URL dari judul ("Café Pagi!" -> `cafe-pagi`). Hanya
  pratinjau; slug final tetap dibuat server
- `getMeta()` ikut mengembalikan `slug`, dan event `wysiwyg-change` kini membawa `{ html, meta }`
- Opsi `titleName`: input hidden berisi judul (`<h1>` artikel / teks pertama). Prop Blade `title-name`
- `editor.tiptap`: akses ke instance Tiptap untuk kebutuhan lanjutan
- Gap cursor (kursor di antara dua media) dan penanda posisi saat menyeret gambar
- Format tambahan, opsi `formats` (bawaan semua; mode artikel tidak ada, tetap polos ala Medium):
  garis bawah `<u>` (Ctrl/⌘+U), coret `<s>` (Ctrl/⌘+Shift+X), warna teks
  `<span style="color: #…">` dan stabilo `<mark style="background-color: #…">` lewat palet (opsi
  `colors`, `highlights`), serta perataan paragraf & judul `class="afw-align-center|right|justify"`
  (Ctrl/⌘+Shift+L/E/R/J). Warna selalu ditulis sebagai hex agar round-trip stabil; warna di luar
  palet dibuang. Konten lama dengan `ql-align-*` (Quill), `style="text-align"`, `<strike>`, `<del>`,
  `<ins>`, `<font color>`, dan `<mark data-color>` ikut terbaca. Perintah `underline`, `strike`,
  `color`, `highlight`, `align`, `alignLeft/Center/Right/Justify`; helper `withFormats()`. Prop Blade
  `:formats`, dan `WyswygHtml::clean()` mengizinkan semuanya
- `data-media-id` pada gambar (ID media library aplikasi, hanya angka): `upload(file)` boleh
  mengembalikan `{ url, mediaId, alt }`; nilainya ikut di `getMeta().image.mediaId`.
  `window.wyswygUpload(url, { field })` membaca `mediaId` dari respons JSON
- Opsi `extensions` (extension Tiptap tambahan) dan `sanitize: { allowTags, allowAttributes,
  allowClasses }` untuk node/mark milik aplikasi tanpa fork
- Dark mode mengikuti class `.dark` pada ancestor (Tailwind, Flux, Nuxt UI) tanpa reload;
  `data-afw-theme="light"` untuk tetap terang
- `editor.normalizeHTML(html)` dan `editor.formatValues()`
- Gambar dari galeri aplikasi: opsi `imageRequest: true` membuat perintah `image` (tombol, `/gambar`)
  memancarkan event `wysiwyg-image-request` dengan `{ insert, pickFiles, cancel }` alih-alih membuka
  dialog file, jadi aplikasi bisa menampilkan media picker sendiri. Seleksi disimpan saat event
  dipancarkan, dan tiap fungsi hanya berlaku sekali. `exec('image', { src, alt?, mediaId?, size? })`
  (atau array-nya) dan method `insertImage()` menyisipkan gambar dari URL dalam satu langkah undo;
  `src` divalidasi seperti HTML paste. Event core `imagerequest`, teks `blocks.imageRequest` dan
  `errorImageSrc`. Drag & drop dan paste file tetap lewat `upload`
- Ganti gambar yang sudah ada: tombol **Ganti gambar** di toolbar media, perintah `replaceImage`,
  `editor.replaceMedia(deskriptor | File)`, dan method `replaceImage()`. Caption, posisi, dan ukuran
  tetap dalam satu langkah undo; alt dan `mediaId` mengikuti gambar baru. Dengan `imageRequest`,
  event `wysiwyg-image-request` membawa `mode: 'replace'` dan `current: { src, alt, mediaId }`
  (perintah `image` memakai `mode: 'insert'`). Upload gagal mengembalikan gambar lama.
  `selectedMedia()` kini juga berisi `src` dan `mediaId`

### Perbaikan
- HP: saat keyboard virtual terbuka, bubble format menempel di atas keyboard (tidak lagi tertutup
  keyboard atau berebut tempat dengan menu Cut/Copy bawaan OS); seleksi digeser agar tetap terlihat.
  Elemen melayang diukur terhadap `visualViewport`
- x-model / `$wire`: HTML dari luar yang isinya sama tetapi beda penulisan (mis. hasil
  `WyswygHtml::clean()` setelah simpan) tidak lagi memuat ulang editor, sehingga kursor tidak
  melompat dan riwayat undo tetap
- Integrasi Laravel: `resources/js/wyswyg.js` tidak lagi mengimpor dan menjalankan Alpine sendiri
  (bentrok dengan Alpine bawaan Livewire). Diuji dengan Laravel 13 + Livewire 4: x-model `$wire`,
  simpan, reload, dan `wire:navigate` berulang tanpa listener/instance yang tertinggal
- Seleksi yang dipasang lewat script, atau tombol yang ditekan sangat cepat setelah
  Shift+Panah, kini selalu terbaca sebelum perintah dijalankan
- Drop HTML/teks dari luar memakai aturan yang sama dengan paste di semua browser

## 1.1.0 — 2026-10-17

### Termin 6: lanjutan
- Blok kode `<pre><code>`: ```` ``` ````, `/kode`, tombol toolbar, Ctrl/⌘+Alt+C; Enter, Tab,
  Shift+Tab, dan paste sebagai teks di dalam blok
- Model JSON: `getJSON()` / `setJSON()`, `toJSON()` / `fromJSON()`, opsi `format: 'json'`
- Autosave draf ke localStorage dengan banner Pulihkan / Buang
- Integrasi Laravel: komponen `<x-wysiwyg>`, controller upload, `WyswygHtml::clean()`
  (HTMLPurifier) beserta feature test
- Test: 115 unit test, 207 pemeriksaan browser per engine (Chromium, Firefox, WebKit)

## 1.0.0 — 2026-10-17

Rilis pertama.

### Termin 5: API & stabilitas
- Undo/redo dengan riwayat sendiri (ketikan beruntun digabung; operasi media ikut tercatat),
  tombol undo/redo di toolbar, dan dukungan menu Edit browser
- Mode baca saja (`readonly`, `setReadOnly()`)
- Dukungan `x-model` lewat `x-modelable="html"`, event `wysiwyg-ready/focus/blur/error`
- Bahasa Indonesia & Inggris (`lang`, `strings`)
- Class `.afw-prose` untuk menampilkan hasil dengan tipografi yang sama
- Aksesibilitas: navigasi toolbar dengan panah/Home/End, `aria-activedescendant` di slash menu
- API `editor.paste({ html, text, files })`
- Perbaikan Safari: posisi kursor setelah membuat list, mematikan list, ketikan setelah
  shortcut markdown, spasi saat paste
- Test browser di Chromium, Firefox, dan WebKit (`npm run test:browser -- all`)

### Termin 4: media
- Gambar (upload, caption, alt text, ukuran normal/lebar/penuh), video YouTube/Vimeo, pemisah

### Termin 3: UI modern
- Bubble toolbar, link inline, slash command, tombol `+`, shortcut markdown, statistik

### Termin 2: sanitasi & paste
- Sanitasi berbasis whitelist; paste dari Word/Google Docs/web dibersihkan

### Termin 1: editor dasar
- Format teks, heading, kutipan, list, link, shortcut keyboard, CSS terisolasi `afw`
