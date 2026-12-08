# TDS Lab v2 — Changes / Perubahan

Internal summary of TDS Lab **version 2** (PR #11–#29), PR by PR, in English and Indonesian. Paste it into Claude as context for a personal update.
Rangkuman internal TDS Lab **versi 2** (PR #11–#29) per PR, dalam bahasa Inggris dan Indonesia. Bisa ditempel ke Claude sebagai konteks untuk update pribadi.

All PRs are merged into `main` of `PTGlobalTiketNetwork/TDSLab` (26 Nov – 8 Dec 2026). PR #13 does not exist.
Semua PR sudah merged ke `main` `PTGlobalTiketNetwork/TDSLab` (26 Nov – 8 Des 2026). PR #13 tidak ada.

| PR | Title | Author | Merged |
| --- | --- | --- | --- |
| #11 | Unify DLP/Promo/Entry Point list, editor and preview UX | yojdottix | 27 Nov |
| #12 | Fix Menu Management page UI | yojdottix | 27 Nov |
| #14 | TTD Promo Asset flow + shared banner editor polish | yojdottix | 27 Nov |
| #15 | TTD polaroid Highlight templates | yojdottix | 27 Nov |
| #16 | Auto-save drafts, To Do vouchers, voucher badge, overlay solid mode | yojdottix | 28 Nov |
| #17 | Editor polish part 2: voucher refinements, Logo Assets multi-select, Home/Analytics fixes | yojdottix | 28 Nov |
| #18 | Fix TTD photo drag-to-reorder | yojdottix | 28 Nov |
| #19 | Fix empty gap after rich text formatting | yojdottix | 28 Nov |
| #20 | Fix custom nudge vertical centering | yojdottix | 28 Nov |
| #21 | Floating vouchers for the To Do Gradient template | yojdottix | 29 Nov |
| #22 | First publish stays v1 + Version Comparison for To Do/DLP | yojdottix | 29 Nov |
| #23 | Auto @tiket.com on login/sign up, "Projects" in Analytics | yojdottix | 29 Nov |
| #24 | Home Recent Drafts thumbnails back | ryansetiawan-tiket | 29 Nov |
| #25 | To Do / DLP improvements (voucher, Copy to, downloads, drafts) | yojdottix | 30 Nov |
| #26 | Content alignment, Copy to style, discard on exit | yojdottix | 1 Dec |
| #27 | Agentation feedback toolbar (dev only) | yojdottix | 8 Dec |
| #28 | Illustrator approval, review marks, notifications, Dev mode | yojdottix | 8 Dec |
| #29 | TDS Lab branding, localhost untracked, test notifications hidden | yojdottix | 8 Dec |

---

## Version 2 highlights / Sorotan versi 2

**EN**
- Two new banner products: **DLP Assets** (header + entry points as one set) and **TTD Promo Asset** (2:1, 3:1, 5:1 + Brand Icon, Gradient or Highlight polaroid templates).
- **Analytics** for admins: projects created, assets delivered, estimated hours saved, time in tool.
- **Safer editing**: auto-save drafts, exit confirmations, correct version numbering, Version Comparison for every banner type.
- **Review workflow** for TTD Promo Asset: illustrator approval, per-ratio comments with drawn marks, minor vs major edit rules enforced on the server, realtime notifications.
- **Clean data**: Dev mode and localhost create test data that stays out of Analytics, other users' lists and live notifications.
- **TDS Lab branding**: new logo and favicon, consistent settings pages and status colours.

**ID**
- Dua produk banner baru: **DLP Assets** (header + entry point dalam satu set) dan **TTD Promo Asset** (2:1, 3:1, 5:1 + Brand Icon, template Gradient atau Highlight polaroid).
- **Analytics** untuk admin: project dibuat, asset terkirim, estimasi jam hemat, waktu di tool.
- **Edit lebih aman**: auto-save draft, konfirmasi keluar, nomor versi yang benar, Version Comparison untuk semua jenis banner.
- **Alur review** TTD Promo Asset: approval illustrator, komentar per ratio dengan coretan, aturan edit kecil vs besar ditegakkan di server, notifikasi realtime.
- **Data bersih**: Dev mode dan localhost membuat test data yang tidak masuk Analytics, list user lain, maupun notifikasi live.
- **Branding TDS Lab**: logo dan favicon baru, halaman settings dan warna status yang seragam.

---

## PR #11 — DLP Assets + unified list/editor

**EN**
- New **DLP Assets** menu: one project holds the DLP Header (Mobile 1:1 / 3:4 + Desktop 4:1) and Entry Point banners (2:1, 3:4, 5:1), with its own stepper, ZIP download (1x–3x) or per-banner download.
- New **Analytics** page (admin) with an active-time tracker; "estimated hours saved" = manual estimate per banner minus real time in the tool.
- New **Desktop 5:1** banner, standalone or added to a 2:1.
- Same toolbar, pagination and sticky bar on every list; Product Entry Point aligned with Promo Banner.
- More flexible 2:1 / 3:4 layouts: content scale and position, two discounts, free currency and units, two-layer overlay, drag and resize in the preview.

**ID**
- Menu baru **DLP Assets**: satu project berisi DLP Header (Mobile 1:1 / 3:4 + Desktop 4:1) dan Entry Point (2:1, 3:4, 5:1), dengan stepper sendiri, download ZIP (1x–3x) atau per banner.
- Halaman **Analytics** baru (admin) dengan tracker waktu aktif; "estimasi jam hemat" = estimasi manual per banner dikurangi waktu nyata di tool.
- Banner **Desktop 5:1** baru, bisa sendiri atau ditambahkan ke 2:1.
- Toolbar, pagination, dan sticky bar seragam di semua list; Product Entry Point disamakan dengan Promo Banner.
- Layout 2:1 / 3:4 lebih fleksibel: skala dan posisi konten, 2 diskon, mata uang dan satuan bebas, overlay 2 lapis, geser dan resize di preview.

## PR #12 — Menu Management tidied / dirapikan

**EN**
- Page properly centred, simpler header, Translate moved to its own "Features" card.
- All switches use tiket blue `#007BFF`.
- TTD Promo Asset registered as a menu item and a create category.

**ID**
- Halaman benar-benar di tengah, header lebih simpel, Translate dipindah ke kartu "Fitur" sendiri.
- Semua switch memakai biru tiket `#007BFF`.
- TTD Promo Asset didaftarkan sebagai item menu dan kategori create.

## PR #14 — TTD Promo Asset

**EN**
- New **TTD Promo Asset** menu: Banner 2:1, 3:1 (new ratio), 5:1 and **Brand Icon** (144px, background removal in the browser, no AI token).
- ZIP download from Summary, the Inspector and bulk actions.
- Partner logo pill colour and "Asset size" (logo grows, pill stays) on every ratio.
- Rename from the right-click menu with a locked prefix and duplicate-name check.
- Menu Management per item: admin-only and "NEW" badge without code changes.
- Many UI fixes: eyedropper, WebP upload and paste, dropdown truncation, grid sizing.

**ID**
- Menu baru **TTD Promo Asset**: Banner 2:1, 3:1 (ratio baru), 5:1, dan **Brand Icon** (144px, hapus background di browser, tanpa token AI).
- Download ZIP dari Summary, Inspector, dan bulk action.
- Warna pill partner logo dan "Asset size" (logo membesar, pill tetap) di semua ratio.
- Rename dari menu klik kanan dengan prefix terkunci dan cek nama kembar.
- Menu Management per item: admin-only dan badge "NEW" tanpa ubah kode.
- Banyak perbaikan UI: eyedropper, upload WebP dan paste, dropdown terpotong rapi, ukuran grid.

## PR #15 — Highlight (polaroid) templates

**EN**
- TTD templates: Gradient, Highlight 2 Image, Highlight 3 Image for 2:1, 3:1 and 5:1 (5:1 mirrored).
- Per photo: crop, zoom, X/Y, flip, tilt, layer order; optional overlay image.
- Shared: Text shadow toggle, darker unit badge text, three preview zoom levels, better upload drop zone, logo "Erase background".

**ID**
- Template TTD: Gradient, Highlight 2 Image, Highlight 3 Image untuk 2:1, 3:1, dan 5:1 (5:1 dicerminkan).
- Per foto: crop, zoom, X/Y, flip, miring, urutan layer; overlay image opsional.
- Bersama: toggle Text shadow, teks badge unit lebih gelap, 3 level zoom preview, drop zone upload lebih baik, "Erase background" untuk logo.

## PR #16 — Auto-save, vouchers, editor polish

**EN**
- **Auto-save drafts** in Promo Banner, DLP and To Do (5 s after the last edit, one draft record, browser warning on leave).
- Decorative **vouchers** on To Do Highlight banners; **Voucher Code** badge.
- Overlay Fade or Solid; recent colours in the picker; builder header 80px and sticky bar polish.

**ID**
- **Auto-save draft** di Promo Banner, DLP, dan To Do (5 detik setelah edit terakhir, satu record draft, peringatan browser saat keluar).
- **Voucher** dekoratif di banner To Do Highlight; badge **Voucher Code**.
- Overlay Fade atau Solid; warna recent di color picker; header builder 80px dan sticky bar dirapikan.

## PR #17 — Editor polish part 2 / Perapian editor bagian 2

**EN**
- Vouchers: master switch, one colour for both shapes, per-ratio slider defaults, "Reset slider to default"; Voucher Code badge refined.
- Photo and overlay scale 50–300%, keeping the image's own shape below 100%.
- Logo Assets **multi-select** (Shift+click, Esc) with bulk Download and Delete.
- Home Recent Drafts opens TTD drafts in the right editor; double toast on asset save fixed; Analytics opens on Daily; new favicon.

**ID**
- Voucher: switch utama, satu warna untuk kedua bentuk, default slider per ratio, "Reset slider to default"; badge Voucher Code dirapikan.
- Skala foto dan overlay 50–300%, bentuk gambar tetap di bawah 100%.
- **Multi-select** Logo Assets (Shift+klik, Esc) dengan bulk Download dan Delete.
- Draft TTD dari Home Recent Drafts terbuka di editor yang benar; toast dobel saat simpan asset diperbaiki; Analytics dibuka di Daily; favicon baru.

## PR #18, #19, #20 — Editor fixes / Perbaikan editor

**EN**
- #18: TTD photo drag-to-reorder works (pointer events instead of native drag and drop).
- #19: no more empty gap under formatted headlines (trailing newline trimmed at the source).
- #20: multi-line custom nudge text stays vertically centred.

**ID**
- #18: drag untuk mengurutkan foto TTD sudah jalan (pointer events, bukan native drag and drop).
- #19: tidak ada lagi celah kosong di bawah headline yang diformat (newline di akhir dipangkas dari sumbernya).
- #20: teks custom nudge multi-baris tetap center secara vertikal.

## PR #21 — Vouchers on the Gradient template / Voucher di template Gradient

**EN**
- The floating vouchers from Highlight now also work on the To Do **Gradient** template, with the same defaults per ratio. No data change.

**ID**
- Voucher melayang dari Highlight sekarang juga bisa dipakai di template **Gradient** To Do, dengan default per ratio yang sama. Tanpa perubahan data.

## PR #22 — Versions and Version Comparison / Versi dan Version Comparison

**EN**
- The first publish of a never-published draft stays **v1** (it used to jump to v2).
- **Version Comparison** works for To Do and DLP, with a sub-banner picker and "Highlight Changes" for To Do-specific edits.

**ID**
- Publish pertama dari draft yang belum pernah di-publish tetap **v1** (dulu langsung jadi v2).
- **Version Comparison** jalan untuk To Do dan DLP, dengan pilihan sub-banner dan "Highlight Changes" untuk perubahan khas To Do.

## PR #23 — @tiket.com login + "Projects" wording

**EN**
- Login and Sign Up only ask for the username; `@tiket.com` is added automatically and the server rejects other domains.
- Analytics says "Projects" instead of "Banners" and shows assets per project.

**ID**
- Login dan Sign Up cukup username; `@tiket.com` ditambahkan otomatis dan server menolak domain lain.
- Analytics memakai istilah "Projects", bukan "Banners", dan menampilkan jumlah asset per project.

## PR #24 — Recent Drafts thumbnails / Thumbnail Recent Drafts

**EN**
- Home > Recent Drafts shows images again: live preview for Promo Banner / Entry Point, the saved PNG thumbnail for DLP / To Do, a placeholder when none exists yet.

**ID**
- Home > Recent Drafts menampilkan gambar lagi: live preview untuk Promo Banner / Entry Point, thumbnail PNG tersimpan untuk DLP / To Do, placeholder kalau belum ada.

## PR #25 — To Do / DLP improvements

**EN**
- Voucher panel below Overlay; DLP Unit 1 / Unit 2 colours stay in sync.
- "Apply to" becomes **"Copy to"** and fits the key visual to the target banner.
- Downloads: ZIP or a single banner (EN or ID) from the context menu and the Inspector.
- Drafts: opening a project without changes never creates a draft, auto-save never overwrites a published project, "Discard Changes" restores the draft.
- Analytics keeps `createdAt` on update, so re-saving doesn't count as new.

**ID**
- Panel voucher di bawah Overlay; warna Unit 1 / Unit 2 DLP selalu sama.
- "Apply to" jadi **"Copy to"** dan key visual disesuaikan ke banner tujuan.
- Download: ZIP atau satu banner (EN atau ID) dari menu klik kanan dan Inspector.
- Draft: membuka project tanpa perubahan tidak membuat draft, auto-save tidak menimpa project yang sudah publish, "Discard Changes" mengembalikan draft.
- Analytics menjaga `createdAt` saat update, jadi simpan ulang tidak dihitung baru.

## PR #26 — Alignment, Copy to, discard on exit

**EN**
- Single-discount block follows the text alignment; 2:1 gets 32px left padding.
- Copy to also copies "label above the number".
- Promo Banner exit, logout and navigation confirmations work again after auto-save; new drafts store the creator name.

**ID**
- Blok diskon tunggal mengikuti perataan teks; 2:1 dapat padding kiri 32px.
- Copy to ikut menyalin "label di atas angka".
- Konfirmasi keluar, logout, dan pindah halaman di Promo Banner jalan lagi setelah auto-save; draft baru menyimpan nama pembuat.

## PR #27 — Agentation toolbar (dev only)

**EN**
- Visual feedback toolbar to annotate the running app; loaded only in development, never in production.

**ID**
- Toolbar feedback visual untuk memberi anotasi di app yang berjalan; hanya dimuat saat development, tidak di production.

## PR #28 — Approval, review marks, notifications, Dev mode

**EN**
- **Illustrator approval** for TTD Promo Asset: members submit; illustrators approve, adjust and approve, or request changes. No publish or download before approval. Per-category switch, off by default.
- **Request changes per ratio** (2:1, 3:1, 5:1, Icon) with comments and an **annotation marker** (8 colours, 3 sizes, undo, EN and ID separately).
- **Edits to approved assets**: compared with the last reviewed version; small edits publish and appear in the reviewer's Changes tab, big ones need a new approval. Enforced on the server.
- **In-app notifications** with a realtime bell.
- **Dev mode** (admin): listed accounts create test data that Analytics ignores and others never see.
- Sidebar menu named "Review" for reviewers, "My submissions" for everyone else.

**ID**
- **Approval illustrator** untuk TTD Promo Asset: member submit; illustrator approve, adjust lalu approve, atau minta perubahan. Tidak bisa publish atau download sebelum di-approve. Switch per kategori, default mati.
- **Minta perubahan per ratio** (2:1, 3:1, 5:1, Icon) dengan komentar dan **marker coretan** (8 warna, 3 ukuran, undo, EN dan ID terpisah).
- **Edit asset yang sudah di-approve**: dibandingkan dengan versi terakhir yang direview; edit kecil langsung publish dan muncul di tab Changes reviewer, edit besar perlu approval lagi. Ditegakkan di server.
- **Notifikasi in-app** dengan bell realtime.
- **Dev mode** (admin): akun yang terdaftar membuat test data yang diabaikan Analytics dan tidak terlihat user lain.
- Menu sidebar bernama "Review" untuk reviewer, "My submissions" untuk yang lain.

## PR #29 — TDS Lab branding, test data, UI polish

**EN**
- New **TDS Lab logo** (sidebar, create header, login) and **favicon**.
- **Localhost is always untracked**: the server tags anything created from localhost as test data; the top bar says "Localhost - analytics untracked".
- **Test notifications hidden on live**: notifications about test data only show to people in Dev mode or on localhost (older ones are checked against their banner).
- **One set of status colours**: approved green, waiting yellow, changes requested orange, deleted black.
- Notification bell in the header of create screens; list shows 3.8 items.
- "ON" badge on the Dev Mode menu item; Menu Management restyled like Access Management; no search / create button on settings pages.

**ID**
- **Logo TDS Lab** baru (sidebar, header create, login) dan **favicon**.
- **Localhost selalu untracked**: server menandai semua yang dibuat dari localhost sebagai test data; bar atas bertuliskan "Localhost - analytics untracked".
- **Notifikasi test disembunyikan di live**: notifikasi tentang test data hanya muncul untuk yang Dev mode atau di localhost (notifikasi lama dicek lewat banner-nya).
- **Warna status seragam**: approved hijau, menunggu kuning, minta perubahan oranye, deleted hitam.
- Bell notifikasi di header layar create; list menampilkan 3,8 item.
- Badge "ON" di menu Dev Mode; Menu Management bergaya seperti Access Management; tidak ada search / tombol create di halaman settings.

---

## Still to check / Masih perlu dicek

**EN**
- Most PRs were verified with `pnpm build` only; the test plans in #25, #28 and #29 have not been run in a browser.
- The edge function is deployed by hand; it is up to date as of PR #29.
- Notifications about banners that were deleted before PR #29 cannot be told apart and stay visible.

**ID**
- Sebagian besar PR baru dicek dengan `pnpm build`; test plan di #25, #28, dan #29 belum dijalankan di browser.
- Edge function di-deploy manual; sudah up to date sampai PR #29.
- Notifikasi tentang banner yang sudah dihapus sebelum PR #29 tidak bisa dibedakan dan tetap terlihat.
