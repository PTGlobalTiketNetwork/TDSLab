# 🎨 TDS Lab by tiket.com — Banner & Asset Dashboard

TDS Lab is tiket.com's internal tool for building, reviewing and managing promo banners and brand assets. Banners are built in a live editor, saved as drafts, reviewed, versioned and downloaded in EN and ID, ready to use. Built with React, TypeScript, Tailwind CSS and Supabase.

![Status](https://img.shields.io/badge/Status-Live-success)
![Version](https://img.shields.io/badge/Version-2.0.0-007BFF)
![React](https://img.shields.io/badge/React-18.3.1-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-Enabled-blue)
![Vite](https://img.shields.io/badge/Vite-6.3.5-646CFF)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4.1-blue)
![Supabase](https://img.shields.io/badge/Supabase-Auth%20%7C%20Storage%20%7C%20Edge-3ECF8E)

Live: https://tdslab.vercel.app

---

## ✨ Main Features

### 🖼️ Banner types
| Type | What you get |
| --- | --- |
| **Promo Banner** | One banner in 2:1, 1:1, 3:4 or Desktop 5:1, in EN and ID |
| **Product Entry Point** | Mobile and desktop entry point banners |
| **DLP Assets** | One project = DLP Header (Mobile 1:1 / 3:4 + Desktop 4:1) + Entry Point banners (2:1, 3:4, 5:1) |
| **TTD Promo Asset** | One project = Banner 2:1, 3:1, 5:1 + Brand Icon, with Gradient or Highlight (polaroid) templates |

### ✏️ Banner editor
- **Live preview** with drag and resize for content, key visual, logos and T&C
- **Rich text** headlines and sub-headlines, EN and ID side by side
- **Benefits**: up to two discounts with nudges ("up to", "from", custom), any currency and unit
- **Visuals**: layered gradient or solid overlays, polaroid photos, overlay images, decorative vouchers, voucher code badge
- **Logos**: partner and campaign logos from the shared Logo Assets library, with pill colour and size
- **Reuse**: "Copy settings from" another banner, and "Copy to" between sizes in a set
- **Auto-save**: drafts are saved a few seconds after the last edit; leaving with unsaved changes asks first

### 🎯 Lists and Inspector
- **Grid and list views** for every banner type and for Logo Assets
- **Search, filters and sort** (product, ratio, template, date)
- **Inspector panel** (right side): preview, edit, rename, duplicate, download, delete, version history
- **Bulk actions**: select several items to download, move, publish or delete
- **Presence**: see who else is editing the same banner

### 📦 Versions and downloads
- Every publish after the first creates a new version; **Version Comparison** with "Highlight Changes"
- **Download** one banner (EN or ID) or a **ZIP** of the whole set, at 1x, 1.5x, 2x or 3x

### ✅ Review and approval (TTD Promo Asset)
- Members **submit**; the category's illustrators **approve**, **adjust and approve**, or **request changes** per ratio with comments and drawn annotation marks (EN and ID separately)
- **Small edits** to an approved asset (copy, small key visual nudges) publish straight away and show in the reviewer's Changes tab; **bigger edits** need a new approval. The server enforces the same rule
- Admins and illustrators skip approval; the switch is per category (off by default)

### 🔔 Notifications
- Realtime **bell** in the sidebar, and in the header of create screens
- **Status colours** are the same everywhere: approved green, waiting yellow, changes requested orange, deleted black

### 🤖 AI tools (whitelisted users)
- **Image Generation**, **Generative Resize** and **Banner Translate**, plus **Auto Translate** inside the banner form
- Runs on Replicate through the edge function; model choice in Settings > AI Models

### 📊 Analytics (admin)
- Projects created, assets delivered, estimated hours saved and time in tool
- Daily, weekly, monthly, semester or custom range; by category, vertical, ratio and creator

### ⚙️ Settings (admin)
- **Access Management**: whitelist accounts (admin or member), assign illustrators per category, turn approval on or off, access history
- **Menu Management**: show or hide each menu item, make it admin-only, add a "NEW" badge, turn features on or off
- **Dev Mode**: listed accounts create test data that Analytics ignores and other users never see
- **AI Models**: choose the models used by the AI tools

### 🛠️ Technical features
- **Type safety**: TypeScript across the app and the edge function
- **One data layer**: all reads and writes go through `src/services/*`
- **Server-side rules**: approval, AI access and test-data tagging are enforced in the edge function, not just the UI
- **Clean test data**: anything created from `localhost` or in Dev mode is tagged `is_test` and kept out of live lists, Analytics and live notifications
- **Component-based**: shared primitives and `Tiket*` brand wrappers in `src/app/components/ui/`

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20 or newer
- **pnpm** (the repo uses `pnpm-lock.yaml`; Vercel builds with pnpm 10)
- A `@tiket.com` account

### Installation

```bash
git clone https://github.com/PTGlobalTiketNetwork/TDSLab.git
cd TDSLab
pnpm install
```

### Running the application

```bash
# Development (Vite dev server)
pnpm dev

# Production build (also the main check: there is no test runner or linter)
pnpm build

# Check that every paid AI route is guarded on the server and called with a user token
pnpm check:ai-access
```

Sign in with your `@tiket.com` account. AI tools and Settings need an admin to add you in **Settings > Access Management**.

> Local and live use the **same** Supabase project. Everything you create on localhost is tagged as test data automatically, and a red bar at the top reminds you.

---

## 📂 Project Structure

```
/
├── planning/                       # Feature specs and handoff notes
├── guidelines/                     # Design and integration guidelines
├── public/                         # favicon.svg
├── scripts/
│   └── check-ai-access.mjs         # Guard check for AI routes
├── supabase/
│   └── functions/server/
│       ├── index.tsx               # 🔥 Edge function: the whole API (Deno + Hono)
│       └── kv_store.tsx            # KV store helpers
│
├── src/
│   ├── main.tsx                    # App bootstrap
│   ├── app/
│   │   ├── App.tsx                 # 🔥 Routing, layout and global state
│   │   ├── pages/                  # One page per route
│   │   │   ├── Home.tsx
│   │   │   ├── BannerListPage.tsx      # Promo Banner, Entry Point, DLP, TTD, Drafts, Review
│   │   │   ├── CreateBannerPage.tsx
│   │   │   ├── AssetLibraryPage.tsx    # Logo Assets
│   │   │   ├── AnalyticsPage.tsx
│   │   │   ├── AccessManagementPage.tsx
│   │   │   ├── MenuManagementPage.tsx
│   │   │   ├── DevModePage.tsx
│   │   │   └── ImageGenerationPage.tsx, GenerativeResizePage.tsx, BannerTranslatePage.tsx
│   │   └── components/
│   │       ├── Sidebar.tsx, Header.tsx, InspectorPanel.tsx
│   │       ├── BannerCard.tsx, BannerRow.tsx      # Grid / list items
│   │       ├── ApprovalPanel.tsx, NotificationBell.tsx, ComparisonViewer.tsx
│   │       ├── create-banner/      # Promo Banner / Entry Point editor and renderers
│   │       ├── dlp-assets/         # DLP Assets flow
│   │       ├── ttd-promo-asset/    # TTD Promo Asset flow
│   │       ├── assets/             # Logo Assets
│   │       ├── auth/               # Login, sign up, password reset
│   │       ├── tools/              # AI tools
│   │       └── ui/                 # Shared primitives + Tiket* brand wrappers
│   │
│   ├── services/                   # bannerService, assetService, accessService, notificationService
│   ├── context/                    # Access, menu visibility, navigation blocker, …
│   ├── hooks/                      # Auto-save, presence, sticky bar, …
│   ├── utils/                      # Approval policy, review notes, diff, status colours, timers
│   ├── config/                     # AI model presets, banner layouts, resize presets
│   ├── types/
│   │   └── banner.ts               # Shared TypeScript types
│   ├── styles/                     # fonts.css, theme.css, tailwind.css
│   └── imports/                    # Figma imports (reference only)
│
├── CLAUDE.md                       # 📋 Rules and conventions for working in this repo
├── CHANGES.md                      # 📝 What changed, PR by PR
└── README.md                       # 📖 This file
```

---

## 🎨 Design System

### Main colours

```css
Primary Blue:     #007BFF    /* Buttons, active borders, highlights */
Dark Blue:        #0064D2    /* Hover, logo text */
Yellow:           #FEDD00    /* Brand accent (logo dot) */
Background:       #f8f9fd    /* Main content area */
White:            #ffffff    /* Cards, sidebar, panels */
Text Primary:     #303135    /* Headings, body text */
Text Secondary:   #71747d    /* Labels, descriptions */
Border:           #d8dce8    /* Cards, dividers */
Border Light:     #e9ebef    /* Inner dividers */
```

### Status colours (`src/utils/statusColors.ts`)

| Status | Colour |
| --- | --- |
| Approved / Published | Green |
| Ready for approval | Yellow |
| Changes requested | Orange |
| Deleted | Black |
| Minor change (FYI) | Blue |

### Typography
- **Font family**: Tiket Odyssey Text (UI) and Tiket Odyssey Display, loaded from Supabase Storage (`src/styles/fonts.css`)
- **Weights**: Regular 400, SemiBold 600, Bold 700, ExtraBold 800
- **Common sizes**: 12, 14, 16, 18, 24, 30px

### Layout dimensions
- **Sidebar**: 268px (80px collapsed)
- **Header**: 100px on list pages, 80px compact in create flows
- **Inspector panel**: 432px
- **Main content**: flexible

---

## 💻 How to Use

### 1. Create a banner
- Pick a type in the sidebar (Promo Banner, Product Entry Point, DLP Assets or TTD Promo Asset)
- Click **Create New Banner** / **Create New Project**
- Follow the steps: choose options, fill in the content, then check the Summary
- Work is auto-saved as a draft; click **Publish** when done

### 2. Find a banner
- Type in the search bar in the header
- Use the filters (product, ratio, template) and sort
- Switch between **grid** and **list** view

### 3. Inspect and act
- Click a banner to open the **Inspector** on the right
- **Edit**, **Download** (single EN/ID or ZIP), **Rename**, **Duplicate**, **Delete**, or open **version history**
- Right-click a card for the same actions; select several cards for bulk actions

### 4. Submit for review (TTD Promo Asset, when approval is on)
- Members click **Submit**; illustrators get a notification
- Illustrators open **Review**, then approve, adjust and approve, or request changes with comments and marks
- Members see the outcome in **My submissions** and in notifications

### 5. Manage logos
- Open **Logo Assets**, pick a category, and **Add Asset** (upload, paste or drag; WebP supported)
- Remove a white background in the browser, crop, move between categories, or download

### 6. Use the AI tools
- Open **Tools** in the sidebar (whitelisted users only): Image Generation, Generative Resize, Banner Translate

### 7. Admin
- **Analytics** for output and time saved
- **Settings**: Access Management, Menu Management, Dev Mode, AI Models

---

## 🔧 Configuration & Deploy

### Supabase
- Project URL and the **anon key** live in `utils/supabase/info.tsx` (the anon key is publishable and safe to commit)
- `SUPABASE_SERVICE_ROLE_KEY` and `REPLICATE_API_TOKEN` are only read from env inside the edge function; they must **never** reach the frontend bundle

### Frontend
- Deploys to **Vercel** from `main`

### Edge function
- `make-server-67753e13` is deployed **by hand** in the Supabase dashboard: paste `supabase/functions/server/index.tsx` and deploy
- Redeploy whenever that file changes; frontend and server changes can ship separately

### Custom fonts
- Font files live in the Supabase Storage buckets `fonts` and `fonts_display`
- Each weight is declared separately in `src/styles/fonts.css`

### Dev mode and localhost
- Anything created from `localhost` is tagged `is_test`
- Admins can add accounts in **Settings > Dev Mode** to do the same on live
- Test data is hidden from everyone else, from Analytics and from live notifications

---

## 📊 Data Structure

### Banner

```typescript
interface Banner {
  id: string;
  name: string;
  product: ProductCategory;       // General, Accom, Flight, NFT, ToDos, …
  category: BannerCategory;       // Promo Banner, Product Entry Point, DLP Assets, TTD Promo Asset, …
  imageUrl: string;
  thumbnail: string;
  status: BannerStatus;           // draft | ready_for_approval | approved | published | archived
  createdAt: string;              // ISO date
  updatedAt: string;
  createdBy: string;              // user id
  creatorName?: string;
  form_data?: any;                // Everything the editor needs (DLP / TTD nest their banners here)
  version?: number;
  approval?: BannerApproval;      // Submitted / reviewed by, decision, note
  reviewed_version?: number;      // Server-owned: last version an illustrator reviewed
  unreviewed_changes?: { version: number; byName: string; at: string; changes: string[] }[];
  is_test?: boolean;              // Test data (localhost / Dev mode)
}
```

See `src/types/banner.ts` for all types.

### Storage (KV keys)
| Key | Holds |
| --- | --- |
| `banner:{id}` | Current banner record |
| `banner_history:{id}:{version}` | Snapshot of each earlier version |
| `asset:{id}` | Logo asset |
| `activity:{timestamp}:{id}` | Activity feed entry |
| `notif:{userId}:{timestamp}:{id}` | Notification |
| `access:member:{userId}` | Access (role, illustrator categories) |
| `settings:approval`, `settings:devmode` | Admin settings |

---

## 🔐 Access Model

Two flags from `useAccess()`: `isWhitelisted` (AI features and tools) and `isAdmin` (Settings and Analytics). Gating is done twice, and **both are required**:

1. **UI**: routes are wrapped in `<AccessGate>` / `<AccessGate adminOnly>`, and every AI entry point is hidden, not just redirected
2. **Server**: paid AI routes call `requireWhitelisted(c)` and must be called with the user's token (`getAuthToken()`), not the anon key

Run `pnpm check:ai-access` after adding an AI endpoint. Details in `CLAUDE.md`.

---

## 🎯 Next Steps

### High priority
- [ ] Run the open browser test plans (approval flow, Dev mode, localhost test data)
- [ ] Gate the remaining open routes (`/upload`, `/delete-files`, `/banners`, `/assets`, `/activities`) behind login
- [ ] Deploy the edge function from the repo instead of by hand

### Medium priority
- [ ] Approval for more categories beyond TTD Promo Asset
- [ ] Refresh DLP / TTD thumbnails on auto-save
- [ ] Set `creator_name` on Duplicate

### Low priority
- [ ] Separate Supabase project for development
- [ ] Automated tests

---

## 🐛 Troubleshooting

### My new banner doesn't show up for others
**Cause**: it was created on localhost or while you are in Dev mode, so it is test data.
**Fix**: create it on the live site with Dev mode off.

### An AI tool returns 401 or 403
**Cause**: you are not signed in, or not whitelisted.
**Fix**: ask an admin to add you in Settings > Access Management.

### A server change doesn't seem to work
**Cause**: the edge function was not redeployed.
**Fix**: paste `supabase/functions/server/index.tsx` into the Supabase dashboard and deploy.

### The favicon or logo still looks old
**Fix**: hard refresh (Cmd+Shift+R); browsers cache favicons.

### The font doesn't load
**Fix**: check the URLs in `src/styles/fonts.css` and that the `fonts` / `fonts_display` buckets are public.

---

## 📚 Documentation

- **Conventions and rules**: `CLAUDE.md`
- **Change log**: `CHANGES.md`
- **Architecture**: `planning/arsitektur.md`
- **Data structure**: `planning/struktur-data.md`
- **Auth and assets**: `planning/auth-dan-aset.md`
- **Review / approval handoff**: `planning/review-ttd-promo-handoff.md`
- **Older guides**: `IMPLEMENTATION.md`, `USAGE_GUIDE.md`

---

## 🤝 Contributing

### Code style
- TypeScript for all new code
- Import with the `@` alias (`@/…` = `src/…`)
- Tailwind classes, no inline styles
- Components `PascalCase`, services and hooks `camelCase`

### Guidelines
- Reuse `src/app/components/ui/` and the `Tiket*` wrappers instead of writing new ones
- All data access goes through `src/services/*`, never the Supabase client directly from a component
- New assets: normal imports or Supabase Storage, not the `figma:asset/` scheme
- Any rule enforced in the UI must also be enforced in the edge function
- Verify with `pnpm build` (and `pnpm check:ai-access` for AI routes) before opening a PR

---

## 📄 License

Internal project for tiket.com.

---

## 👨‍💻 Developer Notes

### State management
- `App.tsx` holds global state (active menu, search, selection, sidebar)
- Contexts for access, menu visibility, navigation blocking and asset preloading
- Editor state lives in each flow; drafts are persisted with `useAutoSaveDraft`

### Performance
- Filtered lists use `useMemo`
- Auto-save for DLP / TTD skips thumbnail rendering to save traffic; thumbnails are made on Save Draft / Publish
- Notifications refresh through a realtime ping instead of tight polling

### Accessibility
- Semantic HTML and labelled icon buttons
- Keyboard support in lists (Shift+click, Esc)
- ARIA labels on notification and menu controls

---

## 📞 Support

For questions or issues:
1. Check `CLAUDE.md` and the `planning/` folder
2. Read `CHANGES.md` for recent behaviour changes
3. Contact the TDS Lab team

---

**Built with ❤️ for the tiket.com team**

Version: 2.0.0  
Last updated: 2026-12-08
