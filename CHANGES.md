# Perubahan

Rangkuman buat diskusi. Semua PR dibuat oleh **yojdottix** dan sudah **merged** ke `main` (26–29 Nov 2026).

> **PR #13 tidak ada** di repo `PTGlobalTiketNetwork/TDSLab` (nomor itu tidak terpakai sebagai PR maupun issue), jadi tidak masuk rangkuman ini.

| PR | Judul | Branch | File | Merged |
| --- | --- | --- | --- | --- |
| #11 | Unify DLP/Promo/Entry Point list, editor and preview UX | `DLP-Header-Feature` | 66 | 27 Nov 2026 |
| #12 | Fix Menu Management page UI: centering, layout, and switch color | `menu-management-fix-ui` | 9 | 27 Nov 2026 |
| #14 | TTD Promo Asset flow + shared banner editor polish | `TTD-Promo-Assets` | 38 | 27 Nov 2026 |
| #15 | TTD polaroid Highlight templates and editor polish | `feat/ttd-polaroid-templates` | 20 | 27 Nov 2026 |
| #16 | Banner editor polish: auto-save drafts, To Do vouchers, voucher badge, overlay solid mode | `fix-nudge-type-grouping` | 35 | 28 Nov 2026 |
| #18 | Fix TTD Promo photo drag-to-reorder not working | `fix-polaroid-photo-drag-reorder` | 1 | 28 Nov 2026 |
| #19 | Fix empty gap after rich text headline formatting | `fix-richtext-trailing-newline-gap` | 5 | 28 Nov 2026 |
| #20 | Fix custom nudge text off-center vertically | `fix-custom-nudge-vertical-centering` | 1 | 28 Nov 2026 |
| #21 | Floating voucher decorations for TTD gradient template | `feat/todo-gradient-voucher-float` | 5 | 29 Nov 2026 |
| #22 | First publish stays v1, and Version Comparison works for TTD/DLP | `fix/draft-first-publish-version-and-compare-preview` | 3 | 29 Nov 2026 |
| #23 | Auto-append @tiket.com on login/sign up, Projects wording in Analytics | `feat/login-page-auto-tiket` | 4 | 29 Nov 2026 |

---

# PR #11 — DLP Assets + list/editor jadi seragam

## Intinya

1. **Menu baru: DLP Assets** — satu project berisi DLP Header (Mobile 1:1/3:4 + Desktop 4:1) dan Entry Point Banner (2:1, 3:4, 5:1), dengan stepper sendiri, bisa disimpan, diedit lagi, dan di-download sebagai ZIP.
2. **Menu baru: Analytics (admin saja)** — hasil pembuatan banner per minggu / bulan / tahun / semester / rentang bebas, bisa difilter per creator.
3. **Tracker waktu pembuatan** — mencatat waktu aktif saat bikin banner, dipakai untuk hitung jam hemat di Analytics.
4. **Banner Desktop 5:1 (baru)** — bisa dibuat sendiri, atau ditambahkan ke banner 2:1 lewat "Add desktop version?".
5. **Halaman list seragam** — toolbar, pagination, dan segmented control yang sama di Logo Assets, Promo Banner, Product Entry Point, DLP Assets, dan Drafts.
6. **Sticky bar konsisten** — shadow baru muncul saat benar-benar menempel, dan lebar bar sampai ke tepi.
7. **Product Entry Point disamakan** — penamaan (vertical dulu, ada prefix) dan ukuran preview sama dengan Promo Banner/DLP.
8. **Layout 2:1 & 3:4 lebih fleksibel** — skala/posisi konten, 2 diskon, mata uang & satuan bebas, overlay 2 lapis, geser/resize langsung di preview.

## Sedikit lebih detail

**DLP Assets**
- Langkah: Select Option → Setup DLP Header → Entry Point Banner → Summary. Langkah yang tidak dipilih hilang dari stepper.
- Project Name wajib dan tidak boleh kembar di DLP Assets; nama diawali prefix vertical ("General - …").
- Entry Point Banner: satu accordion per ukuran, form dan preview sama dengan Promo Banner. Ada "Copy content from" untuk menyalin teks, key visual, dan logo dari ukuran lain.
- Summary: preview semua banner + **Download as ZIP** (pilih 1x / 1.5x / 2x / 3x), atau download per banner (EN + ID).
- Panel kanan di list punya switcher Mobile / Desktop untuk preview header.

**Analytics & tracker**
- Kartu: banners created, assets delivered (EN + ID dihitung terpisah), estimated hours saved, avg time in tool, published.
- Grafik tren, rincian per kategori / vertical / ratio, tabel per creator, plus kalimat ringkasan siap copy.
- Waktu dihitung hanya saat tab terlihat dan ada aktivitas dalam 60 detik terakhir.
- **Rumus "Estimated hours saved"** (per banner dalam rentang yang dipilih, lalu dijumlah):
  ```
  estimasi manual per banner (menit, default 30, bisa diubah di halaman Analytics)
    − waktu aktual di tool (menit)
  = menit hemat (0 kalau hasilnya negatif, biar banner yang makan waktu lebih lama tidak mengurangi total)
  ```
  Dijumlah untuk semua banner di rentang itu, lalu dibagi 60 untuk jadi jam. "Estimasi manual" adalah angka yang kamu set sendiri (anggapan lama bikin manual tanpa tool); bukan diukur, murni asumsi pembanding.
- **"Waktu aktual di tool"** per banner datang dari `creationTimer` (`utils/creationTimer.ts`): mulai menghitung begitu form banner dibuka, +1 detik tiap detik selama tab ini sedang terlihat **dan** ada aktivitas (mouse/keyboard/scroll/touch) dalam 60 detik terakhir — idle atau pindah tab tidak dihitung. Detik ini tersimpan di `metadata.creation_seconds` setiap kali banner disimpan.
- Kalau sebuah banner belum pernah punya `creation_seconds` (dibuat sebelum tracker ini ada, atau gagal tersimpan), "waktu aktual"-nya diisi rata-rata dari semua banner yang sudah punya data asli — supaya banner lama tidak dihitung hemat 30 menit penuh (yang akan membesar-besarkan angka).
- Kartu "Avg time in tool" hanya menghitung banner yang benar-benar punya `creation_seconds` asli (tidak termasuk yang dipakaikan rata-rata di atas).

**Desktop 5:1**
- Ukuran 2000×400, teks memakai tampilan yang sama dengan 2:1. CTA di kanan, T&C di kanan bawah.
- Logo campaign & partner: satu pill di kiri atas, atau campaign logo bebas ditaruh di mana saja.

**Editor banner**
- 2 diskon sekaligus, masing-masing dengan nudge sendiri ("up to", "from", …).
- Mata uang Rp / IDR / custom / tanpa mata uang; satuan k, mio, rb, jt, %, atau kosong.
- Overlay bisa 2 lapis (Opacity, Start, Stop) + Reset to default.
- Bounding box untuk geser & resize konten, key visual, logo, dan T&C di preview.
- "Copy settings from…" untuk menyalin pengaturan dari banner lain.
- Banner lama tidak diedit langsung: muncul "Duplicate & edit" yang membuat draft baru.

**Lain-lain**
- Filter Product & Ratio bisa pilih banyak + search; vertical "Transport" dipecah jadi Flight dan NFT.
- Analytics: judul/subjudul dobel dihapus, kartu ringkasan diganti nama.
- DLP sub-banner editor: header "Preview" ditambah, divider/layout yang bocor dibenahi.
- Shadow CTA dihapus, wording bulk action untuk DLP ("DLP" bukan "banners"), fallback upload logo.
- Font seragam Tiket Odyssey.

## File baru
- `components/dlp-assets/DlpAssetsFlow.tsx`, `EntryPointEditor.tsx` — alur DLP Assets
- `pages/AnalyticsPage.tsx` — halaman Analytics
- `utils/creationTimer.ts` — tracker waktu
- `create-banner/BannerDesktop51.tsx` — banner 5:1
- `create-banner/components/BoundingBox.tsx`, `ImageBox.tsx`, `CopySettingsFrom.tsx`
- `create-banner/settingsVersion.ts` — versi pengaturan banner
- `ui/ListToolbar.tsx`, `ui/SegmentedControl.tsx`, `hooks/useStickyBar.ts` — komponen list & sticky bar
- `assets/SingleAssetUploadDialog.tsx` — upload asset baru langsung dari form

---

# PR #12 — Menu Management dirapikan

## Intinya

1. **Halaman center dengan benar** — margin selebar sidebar yang dobel dihapus, jadi konten di tengah area konten (sama seperti `/settings/access`).
2. **Header lebih simpel** — cukup judul halaman, tanpa ikon dan deskripsi.
3. **Translate dipisah** — punya kartu sendiri "Fitur", terpisah dari daftar sub-menu banner. Mematikannya hanya menyembunyikan tombol Translate di form banner.
4. **Switch warna biru tiket** — semua toggle di aplikasi kini `#007BFF` saat aktif (sebelumnya hitam).
5. **TTD Promo Asset didaftarkan** — sebagai item menu yang bisa diatur di Menu Management dan sebagai pilihan kategori di create banner.

---

# PR #14 — TTD Promo Asset + perapian editor bersama

## Intinya

1. **Menu baru: TTD Promo Asset** — satu project berisi Banner 2:1, 3:1, 5:1 (Desktop), dan Brand Icon. Pilih yang dibutuhkan saja.
2. **Download ZIP untuk TTD** — dari Summary, panel kanan di list, dan bulk download, sama seperti DLP.
3. **Partner logo lebih fleksibel di semua ratio** — warna background pill dan "Asset size" yang hanya membesarkan logo (pill tetap).
4. **Default & form 5:1 dirapikan** — partner logo 160%, campaign logo 145%, CTA dan T&C punya kartu sendiri.
5. **Rename dari menu klik kanan** — untuk semua kategori, prefix nama terkunci, dan ada cek nama kembar.
6. **Menu Management per item** — bisa diatur admin-only dan badge NEW tanpa ubah kode.
7. **Banyak perbaikan UI** — eyedropper, upload WebP + paste, panel kanan, dropdown, grid list, dan lain-lain.

## Sedikit lebih detail

**TTD Promo Asset**
- Langkah: Select → Edit → Summary. Nama project diawali prefix terkunci **"To Do - "** dan tidak boleh kembar di TTD Promo Asset.
- Banner 3:1 adalah ratio baru (layout 2:1 di kanvas lebih lebar), hanya dipakai TTD.
- Default khusus TTD: partner logo langsung aktif, slot 1 kategori Partner, content scale 2:1 = 125%, 3:1 = 105%, 5:1 = 150%.
- **Brand Icon** (dulu "Vertical Icon"):
  - Pilih background lingkaran Default (biru) atau Brand Days OTW (kuning).
  - Logo bisa digeser & di-resize (bounding box + slider Scale / Position X / Position Y).
  - Export **144px** (2x = 288, 3x = 432).
  - Remove background jalan di browser, **tanpa token AI**.
- Info popover "TTD Banner Package" pakai thumbnail visual: 5:1 teks di kanan, Brand Icon berupa lingkaran.
- Panel kanan di list: switcher item yang dipilih (2:1 / 3:1 / 5:1 / Brand Icon), ukuran preview 3:1 sudah benar.
- Isi ZIP: `01 Banner 2x1`, `02 Banner 3x1`, `03 Banner 5x1 (Desktop)` (masing-masing EN + ID) dan `04 Brand Icon/Brand Icon.png`.

**Partner logo (Promo Banner, DLP, TTD)**
- Background pill: toggle + preset (N0, B100, Y500, B400, B500, Black) + warna custom. Default tetap putih.
- "Asset size" (50–150%) di 2:1, 3:1, 3:4, 1:1: hanya logo yang membesar, ukuran pill tetap.
- 5:1 / 4:1: "Partner asset size" juga hanya membesarkan logo; pill tetap di ukuran default.
- Drop shadow di bawah pill dihapus (sekarang flat di semua ratio, sama dengan 5:1).
- Pilihan kategori logo (Payment, Airlines, …) tidak lagi meluber keluar panel.

**5:1**
- Default partner logo 160% dan campaign logo asset size 145% (DLP 4:1 tetap 100%).
- Pill partner punya padding atas-bawah, tidak mepet lagi.
- Form: CTA Button dan Terms and Condition masing-masing punya kartu sendiri; ukuran font T&C pindah ke toolbar rich editor T&C (sama seperti DLP 4:1).

**Editor banner**
- Mata uang "None" hanya menyembunyikan Rp/IDR; angka diskon tetap tampil.
- Format nudge (bold/regular) seragam di Promo, DLP, dan TTD.
- Eyedropper di tab Custom semua color picker (Chrome/Edge).
- Chevron back di stepper mundur satu langkah; konfirmasi keluar hanya dari langkah 1.
- DLP: tidak ada konfirmasi keluar kalau project masih kosong.

**List & aplikasi**
- **Rename** di menu klik kanan untuk semua kategori:
  - Prefix "<Vertical> - " / "To Do - " terkunci, hanya bagian setelahnya yang bisa diubah.
  - Cek nama kembar: DLP & TTD per kategori, lainnya di semua banner.
- **Perbaikan simpan:** Rename, Move to Drafts, dan Publish Drafts (bulk) sebelumnya gagal karena server butuh record lengkap — sekarang digabung ke record tersimpan dulu.
- **Upload:** semua uploader gambar terima WebP dan bisa paste dari clipboard.
- **Panel kanan:** tidak lagi tembus border card yang terpilih (Inspector dan Asset Inspector).
- **Dropdown:** teks panjang dipotong dengan "…".
- **Asset Library:** klik area kosong menutup panel kanan.
- **Grid list:** card tidak lagi besar-kecil saat panel kanan terbuka.
- **Halaman "Asset Updated":** posisi di atas, tidak di tengah layar.
- **Remove Background** di halaman Add/Edit Asset jalan di browser tanpa token AI.

**Menu Management**
- Tiap item menu bisa diatur **admin-only** dan **badge NEW** lewat toggle.
- TTD Promo Asset default admin-only selama masih dikembangkan.

## File baru
- `components/ttd-promo-asset/TtdPromoAssetFlow.tsx` — alur TTD Promo Asset
- `components/ttd-promo-asset/TtdBrandIconPreview.tsx` — preview Brand Icon di panel kanan
- `utils/removeWhiteBackground.ts` — hapus background putih di browser (tanpa AI)

## Perlu dicek
- Semua perubahan di PR #14 baru lolos `pnpm build` dan `pnpm check:ai-access`; checklist test plan di PR belum dites di browser.
- Ukuran Brand Icon 144px dan default-default baru sebaiknya dikonfirmasi ke design.

---

# PR #15 — Template Highlight (polaroid) untuk TTD

## Intinya

1. **Template baru di TTD Promo Asset** — Gradient (tampilan lama), Highlight 2 Image, Highlight 3 Image untuk 2:1, 3:1, dan 5:1. Brand Icon tidak berubah.
2. **Highlight** — background solid atau linear gradient (default B400) dengan foto polaroid miring sesuai Figma. Foto 1 = key visual.
3. **Per foto** — crop dengan drag, zoom, X/Y, flip H/V, tilt, urutan layer (drag untuk reorder).
4. **Overlay image** opsional di antara background dan polaroid (gambar sendiri atau Foto 1, opacity, fade, crop, flip).
5. **5:1** — layout dan gradient dicerminkan (teks di kanan).

## Sedikit lebih detail

**TTD**
- Semua item terpilih default, edit langsung buka Setup Banners, satu editor terbuka sekaligus.
- Project disimpan dengan product `ToDos` (project lama tanpa product kini terbaca ToDos, bukan Accom).
- 3:1: konten dan T&C geser 12px ke kanan, T&C 4px lebih bawah. Tab Inspector "Brand Icon" jadi "Icon".

**Bersama (Promo Banner, DLP, TTD)**
- Toggle **Text shadow** di Content Nudge, default off (banner lama ikut hilang shadow-nya sampai dinyalakan).
- Teks badge unit (%, k, rb) default satu token lebih gelap dari warna background pertama.
- Preview editor 2:1/3:1: 3 level zoom, default stacked 75%.
- 5:1: key visual ikut Flip H/V; benefit row center di area yang terlihat.
- Upload gambar: drop zone dashed, klik di mana saja untuk browse, hover + ⌘V untuk paste.
- Dialog upload logo: Erase background (putih) dengan undo; "Edit Assets" jadi "Change asset".
- Banner 2:1 baru default content scale 125%.

**DLP**
- Satu editor terbuka sekaligus; edit project lama buka di langkah setup pertama.

---

# PR #16 — Auto-save, voucher To Do, dan perapian editor

## Intinya

1. **Auto-save draft** di Promo Banner, DLP, dan To Do — kerjaan aman kalau halaman ter-refresh.
2. **Voucher dekoratif di To Do** (Visual & Logo) — bentuk tiket di tepi atas & bawah banner Highlight.
3. **Badge Voucher Code** — label "Promo Code:" / "Kode Promo:" + kode, dengan divider putus-putus.
4. **Overlay Fade / Solid** — overlay bisa blok warna solid atau linear gradient, bukan hanya fade.
5. **Scale foto & overlay image 50–300%** — di bawah 100% gambar tidak lagi terpotong jadi kotak.
6. **Color picker** — seluruh bar bisa diklik, maksimal 8 warna recent.
7. **Header & sticky bar** — header builder 80px dengan divider saat sticky bar muncul; sticky bar padding 16px atas-bawah.
8. **Export desktop maks 1600px**, nama ZIP DLP `DLP (<Product>) - <Nama project>.zip`.

## Sedikit lebih detail

**Auto-save**
- Simpan otomatis 5 detik setelah edit terakhir, setelah field wajib Save Draft terisi. Ada indikator "Saving…" / "Draft saved hh:mm".
- Satu record draft dipakai ulang oleh auto-save, Save Draft, dan Publish — tidak ada duplikat.
- Ada peringatan browser kalau keluar halaman dengan perubahan belum tersimpan.
- Discard pada project baru menghapus draft hasil auto-save.
- Auto-save di DLP & To Do tidak render/upload thumbnail (traffic); thumbnail dibuat saat Save Draft / Publish manual.

**Voucher (To Do, template Highlight)**
- Switch utama untuk menyalakan/mematikan keduanya, plus toggle per bentuk (Top / Bottom).
- Satu warna untuk kedua voucher (default #FFD300).
- Slider urut Scale (75–120%), Position X/Y (±5%), Rotation (±15°), dengan default per ratio (2:1, 3:1, 5:1) dan tombol "Reset slider to default".
- "Apply to…" hanya membawa on/off dan warna; posisi, rotasi, scale tetap per ukuran.
- Urutan section di Visual & Logo: Photos → Overlay image → Voucher.

**Badge Voucher Code (Additional Info)**
- Pilihan Label: Preset / Custom / Voucher. Voucher default "VOUCHERCODE", maks 19 karakter, teks #007BFF di atas putih.
- Padding 8px atas, 6px bawah, 10px kiri-kanan; tanpa drop shadow.
- Divider vertikal putus-putus 6 dash (0.5px), dash pertama & terakhir menempel tepi; ikut warna teks.

**Foto polaroid (To Do)**
- Thumbnail tidak bisa di-pan; drag thumbnail ke foto lain untuk tukar gambar. Double-click atau ikon expand membuka preview ukuran penuh.
- Badge nomor hanya muncul di slot kosong. Tilt ±8°; Foto 1 di Highlight 2 default miring 8°.
- Drag foto yang diperkecil (<100%) kini mengikuti kursor, termasuk melewati tepi frame.
- Highlight 3: posisi foto 1/2 ditukar sesuai Figma (project lama otomatis dimigrasi).

**Editor banner (semua flow)**
- Teks Perks: ukuran bisa diatur, toggle "Sync style" di baris Icon.
- Rich text: ukuran saat semua teks terpilih mengubah ukuran blok; batas karakter juga saat paste.
- Mematikan Discount Amount & Unit ikut mematikan prefix, nudge di atas angka, dan ikon unit.
- Tinggi headline EN/ID sama saat diskon mati; jarak 2 headline 4px; "Max 5 words" jadi "Rec. 5 words".
- Slot partner baru default Partner, antar slot ada divider.
- Desktop 5:1 punya Flip sendiri.

**List & lain-lain**
- List TTD: filter "All Template" (Gradient / 2 Highlight / 3 Highlight) menggantikan Product/Ratio.
- Analytics: range Daily dengan grafik per jam, **default dibuka di Daily** (sebelumnya Monthly).
- Upload asset: ikon hapus kotak di kanan atas, teks "Browse file or paste from clipboard", logo baru langsung muncul di form.
- Color picker: urutan Neutral, Blue, Yellow, Red; swatch transparan pakai checkerboard; hex 8 digit.
- Home: "Recent Drafts" diganti jadi kartu info sederhana (kategori, nama, waktu) tanpa preview gambar, karena preview lama gagal untuk draft DLP/TTD (nested per-ukuran, bukan satu banner datar) dan malah menampilkan placeholder "Legacy Preview Disabled". Badge rasio hanya muncul untuk kategori Promo Banner.
- Fix: membuka draft TTD Promo Asset dari Home membawa ke editor Promo Banner yang salah (peta slug kategori belum punya entri TTD) — sekarang ke editor TTD yang benar.
- Fix: menyimpan/mengedit asset di Logo Assets menampilkan 2 snackbar sekaligus ("Asset updated successfully" hijau + versi hitam) — snackbar duplikatnya dihapus.
- **Logo Assets: multi-select** (klik = pilih satu, Shift+klik = tambah/kurangi dari seleksi, Esc = batal pilih), panel kanan beralih ke ringkasan + Bulk Actions (**Move**, **Download**, **Delete** — tanpa Duplicate) saat 2+ terpilih. *(File asli tempat fitur ini pertama dibangun, `AssetListPage.tsx`, ternyata tidak pernah dipakai route manapun — logic-nya dipindah ke `AssetLibraryPage.tsx`, file yang benar-benar dipakai `/assets/:category`, dan file lama itu dihapus.)*
- Favicon: kotak biru B500 (`#0064D2`) dengan lingkaran B400 (`#007BFF`) di tengah.

## File baru
- `hooks/useAutoSaveDraft.tsx` — hook auto-save + indikator
- `public/favicon.svg` — favicon

## Perlu dicek
- Semua perubahan di PR #16 baru lolos `pnpm build`; belum dites di browser.
- Saat merge, status check PR "unstable" (kemungkinan preview Vercel) — cek deploy `main`.
- Auto-save **tidak** membuat/meng-upload thumbnail (hemat traffic); thumbnail diperbarui saat Save Draft / Publish manual. Draft baru yang hanya ter-auto-save belum punya thumbnail di list.
- Divider 0.5px bisa terlihat samar di layar 1x.

---

# PR #18 — Fix drag-to-reorder foto TTD Promo

## Intinya
Drag handle (atau thumbnail) di list foto "Photo N" tidak berfungsi untuk tukar posisi; cuma tombol panah atas/bawah yang beneran mengubah urutan.

## Detail
- Penyebab: drag pakai native HTML5 drag-and-drop tanpa `dataTransfer.setData()`, yang di sebagian browser bisa gagal memulai drag sama sekali. Semua interaksi drag lain di codebase ini (`panOverlayThumb`, `startMove`/`startScale`, drag gradient stop) sudah pakai pointer events, bukan native DnD.
- Drag foto diubah total ke pointer events, mengikuti pola yang sudah terbukti jalan itu: drag grip handle sekarang memindahkan urutan (sama seperti tombol panah), drag thumbnail tetap menukar gambar antar slot (crop/scale/rotation per slot tidak ikut berubah).

## Perlu dicek
- Belum dites manual di browser (sandbox tidak ada Playwright/chromium-cli dan fitur butuh login) — baru lolos `pnpm build`.

---

# PR #19 — Fix celah kosong setelah format rich text

## Intinya
Setelah format teks headline/sub-headline (misal semi-bold sebagian teks), preview banner kadang menampilkan celah kosong besar di bawah teks.

## Detail
- Penyebab: menekan Enter di akhir baris menyisakan `<div><br></div>` kosong di contentEditable Chrome. Serializer `RichTextEditor` mengubah ini jadi newline nyasar di string tersimpan. Ada 3 tempat terpisah yang mengubah string tag jadi HTML render, dan 2 di antaranya (`BannerSquare.tsx`, `BannerEntryPoint.tsx`) tidak memangkas newline tersebut — hanya `BannerLegacy.tsx` yang sudah punya workaround, makanya bug ini tidak muncul di semua ratio.
- Fix: newline di akhir dipangkas dari sumbernya (`RichTextEditor`), dan pemangkasan sisi-render disatukan ke helper `tagsToHtml` yang dipakai bersama (dipakai ulang di `BannerSquare`, menggantikan implementasi duplikatnya yang basi); `BannerEntryPoint` tetap pakai implementasi class-based sendiri tapi dapat pemangkasan yang sama.

## Perlu dicek
- Belum dites manual di browser — baru lolos `pnpm build`.
- Pastikan baris kosong yang memang disengaja di tengah teks tidak ikut terpotong (pemangkasan hanya menyasar newline di ujung string).

---

# PR #20 — Fix custom nudge tidak center secara vertikal

## Intinya
Teks nudge "Custom" (bebas, misal 2 baris "All packages" / "Discount") terlihat tidak center vertikal dibanding posisi yang seharusnya.

## Detail
- Penyebab: posisi Y default nudge diasumsikan tinggi tetap `fontSize * 2` untuk 2 baris, tapi teks Custom dirender dengan `lineHeight: 1.1` (atau nilai custom dari kontrol line-height) dan bisa berapa pun jumlah barisnya. Karena bagian atas box dipaku ke Y tersimpan dan hanya tumbuh ke bawah, kelebihan tinggi menggeser titik tengah visual ke bawah — jadi posisi yang "sudah di-center" jadi meleset khusus untuk teks nudge Custom multi-baris. Preset nudge ("Discount", "Start from", dst) pakai geometri tetap hasil tuning manual, jadi tidak kena.
- Fix: blok teks Custom digeser sebesar setengah selisih antara tinggi render sebenarnya dan asumsi `fontSize * 2`, supaya tetap center di titik yang sama berapa pun jumlah baris atau line-height-nya.

## Perlu dicek
- Belum dites manual di browser — baru lolos `pnpm build`.
- Cek juga preset nudge (Discount, Start from, dst) memang tidak ikut bergeser.

---

# PR #21 — Voucher melayang untuk template Gradient (To Do)

## Intinya
Dekorasi voucher (bentuk tiket kuning yang menyembul dari tepi atas/bawah banner) yang sebelumnya hanya ada di template Highlight (polaroid) sekarang juga bisa dipakai di template **Gradient** pada TTD Promo Asset.

## Detail
- Posisi, bentuk, dan default slider (Scale, Position X/Y, Rotation) disalin persis dari template Highlight 2 per rasio (2:1, 3:1, 5:1), jadi tampilannya konsisten antar template.
- Komponen baru `VoucherDecorations` (di `PolaroidCollage.tsx`) menggambar voucher tanpa collage, ukurannya dalam % banner sehingga jalan di container mana pun. Dirender di `BannerLegacy` (2:1/3:1) dan `BannerDesktop51` (5:1), di atas gradient overlay dan di bawah teks.
- Kontrol voucher (toggle, warna, slider atas/bawah, reset) dipisah dari `PolaroidVisualFields` jadi komponen `VoucherFields`, dipakai bersama oleh template Highlight dan Gradient. Di template Gradient kartunya muncul di bawah kartu Gradient Overlay (tab Visual & Logo).
- Data tetap di field `polaroidVouchers`, tanpa perubahan skema, jadi banner lama tidak terpengaruh.

## Perlu dicek
- Baru lolos `pnpm build`; belum dites di browser, termasuk hasil download/export banner.
- Cek di tiap rasio (2:1, 3:1, 5:1) bahwa voucher tidak mengganggu keterbacaan teks; voucher ada di bawah teks tapi di atas overlay.

---

# PR #22 — Versi publish pertama tetap v1 + Version Comparison untuk To Do/DLP

## Intinya
1. **Publish pertama tetap v1** — project baru atau hasil Duplicate yang di-publish tidak lagi langsung jadi v2.
2. **Version Comparison jalan di To Do dan DLP** — preview yang tadinya kosong sekarang tampil, dengan pilihan sub-banner.
3. **Highlight Changes** bisa dipakai untuk perubahan khas To Do.

## Detail

**Hitungan versi (edge function)**
- Penyebab: server selalu menaikkan versi saat publish (`currentVer + 1`). Draft v1 yang belum pernah di-publish dianggap versi lama, disimpan ke history, lalu langsung jadi v2. Efek sampingnya activity log selalu menulis "edited banner … to v2" meski itu publish pertama.
- Sekarang: publish pertama dari draft yang belum pernah di-publish tetap v1, tanpa snapshot history, dan activity tercatat "published". v2 baru muncul saat banner yang sudah ter-publish diedit lalu di-publish lagi. Restore tidak berubah.
- Data lama tidak diubah (project yang sudah terlanjur v2, mis. Habitat, tetap v2).

**Version Comparison (`ComparisonViewer.tsx`)**
- Penyebab preview kosong ("Legacy Preview Disabled"): To Do dan DLP menyimpan banner aslinya bersarang di `form_data.ttd` / `form_data.dlp`, tapi viewer menyerahkan wrapper luarnya langsung ke renderer.
- Pilihan sub-banner di baris sendiri di bawah header. To Do: 2:1, 3:1, 5:1. DLP: Header Mobile, Header Desktop, Entry 2:1, Entry 3:4, Entry 5:1. Ukuran yang berbeda dari versi pembanding diberi titik oranye.
- Banner Desktop 5:1 / 4:1 sebelumnya render kosong (lebar container 0, karena banner ini mengukur lebar induknya); sekarang kotaknya diberi lebar tetap.
- Toggle "Highlight Changes" selalu tampil untuk paket; redup dan tidak bisa diklik kalau ukuran yang dipilih tidak berubah.
- Bar "Changes:" jadi satu baris, di tengah atas panel.

**Deteksi perubahan (`diffUtils.ts`)**
- Ikut terdeteksi: template (Gradient/Highlight), foto dan pengaturan polaroid termasuk voucher, overlay, key visual desktop, serta skala dan posisi konten 5:1.

## Perlu dicek
- Brand Icon (To Do) tidak ada di pilihan sub-banner.
- Belum dites di browser, dan edge function (Deno) tidak tercakup `pnpm build`.

---

# PR #23 — Email @tiket.com otomatis + istilah "Projects" di Analytics

## Intinya
1. **Login dan Sign Up** — user cukup mengetik username, `@tiket.com` ditambahkan otomatis. Server menolak sign up dengan domain lain.
2. **Analytics** — "Banners" diganti "Projects", dan ditampilkan rata-rata asset per project supaya mudah dijelaskan: 1 project outputnya berapa asset.

## Detail
- `Login.tsx` / `SignUp.tsx`: input email jadi username + suffix `@tiket.com` yang tidak bisa diubah; kalau user menempel email lengkap, bagian setelah `@` dibuang.
- Edge function `/signup`: menolak email yang tidak berakhiran `@tiket.com` (400).
- `AnalyticsPage.tsx`: kartu "Projects created", judul grafik "Projects created over time", kolom "Projects" di tabel By creator, sub-teks kartu, kalimat ringkasan, dan toast error ikut diganti. Kartu Assets delivered menampilkan "≈ N assets per project · EN + ID counted separately", dan kalimat ringkasan memuat "about N per project".
- Hanya teks tampilan yang berubah; nama variabel/field di kode tetap `banner`, tanpa perubahan data.

## Perlu dicek
- Belum dites di browser.
