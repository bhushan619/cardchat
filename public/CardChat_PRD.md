# CardChat — Product Requirements Document (PRD)

**Version:** 6.18
**Date:** December 17, 2026
**Status:** Interactive Prototype (Frontend Only — Mock Data)  
**Platform:** React 18 + Vite + Tailwind CSS + TypeScript  
**Live Preview:** https://cardchat.lovable.app

---

## Table of Contents

### v6.18 — Points currency, card-currency selectors and chart labels
- Replaced visible Naira (`₦`) amounts with the Figma CardChat points mark across customer and admin screens, including wallets, orders, chat, rewards, ranking and settlement displays. Plain-text messages and validation use "points" where an icon cannot be embedded.
- Calculator labels are **Estimated Points** and **Current Points**. Currency choices follow the selected card, and card face values retain their currency symbols: USD `$`, EUR `€`, GBP `£`, CAD `₵`, AUD `A$`, and HKD `HK$`. A CAD 100 card therefore shows `₵100` and `per ₵1`, while its estimate remains points. CAD rates are prototype sample data.
- V2 Home chart axes use the points mark and lowercase compact values such as `90k` and `120k`. Interactive transaction markers show tooltips such as "Sold for $200 at [points icon]176,800"; only the point amount changes symbol, not the card's face value.

### v6.17 — New User 7-Day Trading Reward and ₦8,000 minimum withdrawal
- V2 Bank accounts, Security, App settings and User guide follow the CardChat 2.0 Figma frames (grouped rows, security score, notification and language sub-screens, searchable guide topics); V1 unchanged.

- **Rules:** valid for 7 days after registration. First successful transaction (no minimum) ₦1,000; total successful ≥ ₦50,000 → ₦1,500; ≥ ₦150,000 → ₦2,000; ≥ ₦350,000 → ₦4,000; ≥ ₦700,000 → ₦7,000 (maximum ₦15,500). Only successful orders inside the period count; failed, cancelled and invalid orders are excluded. Each reward is claimed once.
- **Customer App V2 only:** a floating reward icon on every signed-in screen (with a count of rewards ready to claim) opens the **New User Reward** screen at `/customer/reward-v2`: total successful trades, order count, progress bar, countdown with the end date, and each reward with its status — **Not Qualified** (the first-visit status), **Ready to Claim**, **Claimed** — and a Claim button that becomes **Claimed** (greyed out) once used. Claimed amounts are added to the customer's rewards balance. V1 does not show the icon or screen.
- **Merged V2 Rewards screen:** in V2 the New User Reward and the Rewards page are one screen at `/customer/reward-v2` in the V2 design — total rewards earned (New user / Ranking / Referral), then **New user**, **Referrals** (referral code, how referrals work, invite code) and **History** tabs, with a "How it works" sheet. Home, Me and the floating icon all open it; `/customer/rewards` in V2 redirects to it. V1 keeps its existing Rewards page.
- **V2 account pages:** Bank accounts, Security, App settings, Wallet and User guide opened from the V2 Me page use the V2 header (chevron back, large title) and V2 sizing for cards, text, buttons and fields; content and behaviour are shared with V1, whose pages are unchanged.
- **Risk control:** rewards claimed by an account flagged as suspicious (e.g. shared device ID) show **Under Review** and are credited only when an admin approves; a rejected reward shows **Rejected**, does not block the later rewards, and its trade amount still counts toward the total.
- After the 7 days, rewards already earned stay claimable; rewards not earned show **Expired**, and the icon disappears once nothing is left to claim or review.
- **Admin → Rewards → New User Reward tab:** activity rule configuration (on/off, days, requirement and reward per tier; Super Admin only), user transaction progress, reward claim records with Approve / Reject for held rewards, and total reward cost.
- **Withdrawal rule:** minimum withdrawal raised from ₦2,000 to **₦8,000** (maximum ₦790,000 unchanged) in the wallet form, validation and User Guide.
- Prototype only: orders are simulated from the reward screen, state is session-scoped, and duplicate-registration detection, automatic order accumulation and crediting are backend work.

### v6.16 — Customer filter audiences, popup tag targeting and preview stability

- Notification and popup creation add a **Customer filters** option to **Target Audience** (Everyone / Specified Users / Customer filters). The filter section is shown, validated and saved only when that option is selected; tables label such records "Customer filters".
- Three filters are available, each switched on independently: **Registration time** (days), **Transaction amount** and **Last active time** (days). Each supports **Single value** or **Range**, with a live sentence describing who will be targeted.
- Single value N targets customers whose value is at least N but less than N+1 (e.g. 7 days = registered at least 7 days but less than 8 days). Range A–B targets values from A up to less than B+1 (e.g. 0–1 day includes customers who register after activation and those registered at least 1 but less than 2 days). Enabled filters combine (all must match). Negative or invalid values and From greater than To block saving. Rules live in `src/lib/audienceFilters.ts` with unit tests.
- Popup **Specified Users** now offers the same **Customer selection method** as notifications: **Customer tags** (shared multi-select tag selector, stored by tag ID) or **Customer list** (alias entry plus Upload customer list / Download template). Validation is per method, the unused selection is cleared on save, and the popup table shows Customer Tags / Customer List.
- Browser storage access is wrapped by `src/lib/browserStorage.ts`: if storage is full or blocked, notifications and the theme keep working for the current tab instead of crashing the page.
- Choosing a page from the preview's page list now opens that page: while the chosen page is loading, the preview no longer reloads the page being left (development preview only; the published site is unaffected).
- Prototype only: customer filters and popup tag audiences are stored with each record but do not yet change who actually receives a notification or sees a popup; audience resolution remains backend work.

### v6.15 — Email normalization, Turnstile and passkey prototype

- A shared provider-aware normalizer preserves the original email while producing a separate identity for matching. It applies Unicode NFC first, converts internationalized domains to Punycode, retains accents, and never applies Gmail dot removal to unknown domains. Gmail/Googlemail remove dots and plus suffixes; Outlook/Hotmail/Live remove plus suffixes only; Yahoo/Ymail retain both; known-provider local parts are case-folded while unknown-provider local parts retain their case.
- Customer email sign-in shows the normalized identity when an entered variation differs, while confirming that the OTP is sent to the original address. Admin prototype account lookup uses the same normalized identity.
- Customer email OTP and admin password login embed Cloudflare Turnstile and require a token before submission. The preview uses Cloudflare's always-pass test site key by default; `VITE_CUSTOMER_TURNSTILE_SITE_KEY` and `VITE_TURNSTILE_SITE_KEY` can supply separate public site keys. Failed challenges offer retry, and rejected admin attempts request a fresh token.
- Supported devices can offer passkey registration after email registration, biometric sign-in, and a Passkeys section under Security Settings with device name, created/last-used timestamps, add and remove controls. Unsupported devices hide passkey controls, and email + OTP remains available.
- These are explicitly frontend prototype ceremonies. Production still requires the uploaded PRD's Spring Boot normalized-email unique index/backfill conflict review, Cloudflare siteverify with single-use tokens and failure policy, and WebAuthn relying-party endpoints with server challenges, credential storage, origin/signature and sign-count verification. Client tokens or stored credential IDs are not production authentication proof.

### v6.14 — Maintenance banner limited to the admin panel

- Settings adds a **Maintenance banner** card with a **Banner message** box (200 characters) and **Save Banner**; the earlier **Show on** page selector was removed, so the banner is no longer configurable per page.
- The banner renders as a slim amber strip above every admin page, including Settings, with the message, a megaphone icon and a dismiss button; dismissing it is remembered for the current browser session only.
- The public website (Landing) no longer shows the banner. Leaving the message empty hides it everywhere; the copy is stored in `cardchat_maintenance_banner` in sessionStorage and applies immediately to open admin pages.

### v6.13 — Admin filters and customer-list targeting

- Orders adds an **All sources** filter with **In-App** and **WhatsApp** options. It combines with the existing search, status and card-type filters, and CSV export uses the filtered orders.
- Customers adds **All agents** (including **Unassigned**) and **All tags** dropdowns. Agent names appear in the customer table; tag matching uses the same customer-note tag assignments as App Messages and combines with all existing filters. Prototype agent assignments use the configured WhatsApp line for WhatsApp customers and deterministic sample assignments for in-app customers.
- Popup creation replaces its legacy importer with the shared **Upload customer list** control and **Download template** action. Notification creation supports either **Customer tags** or **Customer list** for Specified Users and uses the same upload/template control.
- The CSV template contains an `alias` header and one six-character alphanumeric customer alias per row. Imports are limited to 5,000 rows and 1 MB; aliases are trimmed, uppercased and deduplicated, invalid row numbers are reported, and the selected recipient count is shown before saving. These are prototype browser imports, not production audience resolution.
- Popup validity date inputs retain their required `YYYY-MM-DD` values and show readable validation messages; displayed popup dates continue to use the shared absolute timestamp formatter.

### v6.12 — Introduction message switch

- Settings adds a **Send introduction message to customers** switch above the message box. It is ON by default and is saved for the current prototype session.
- When switched off, the message box is read-only with a "Editing is paused…" note; the saved text is retained and restores when the switch is turned back on.
- The switch changes only the stored setting; no message is automatically sent to customers in this prototype.

### v6.11 — Gateway configuration separation


- New Super Admin menu **WA Gateway Config** at `/admin/wa-gateway-config` contains WhatsApp Gateway Health, Ping Gateway and the screenshot-matched warmup/anti-ban policy controls.
- Settings at `/admin/api-config` removes all previous configuration panels and contains only **Select Agent for unregistered users**. Selection is saved for the current prototype session using shared staff IDs; this does not implement live support routing.
- Gateway statistics and ping remain prototype simulations; existing policy values and session telemetry are retained.

### v6.10 — Withdrawal filter parity

- `/admin/withdrawals` matches Transfers: Request ID, Customer alias, LightChat ID (linked customer order), status/channel/bank, min/max Points, date range, Bank Account and Payment Reference.
- Search or Enter applies staged filters; Clear resets all fields and results. Totals and exports use applied results.

### v6.9 — Transfers screen filter layout

- `/admin/transfers` filters are reorganised into two rows: Transfer ID, Customer alias, LightChat ID (linked order), status, channel, bank and min/max Points on top; date range, Bank Account, Payment Reference, Search and Clear below.
- Filters apply on Search or Enter (not live), and Clear resets every field; summary cards and the totals row follow the applied filters.

### v6.8 — Bank account number filter on transfer ledgers

- `/admin/withdrawals` and `/admin/transfers` add a dedicated **Bank account no.** input to the filter row.
- Matching ignores spaces and dashes and compares digits only, so a partial account number narrows the list.
- The filter combines with status, channel, bank, reference and amount filters; totals stay filter-aware.

### v6.7 — Transfer records bank account details

- The Process Transfer modal's Transfer Records selector lists one option per bank account on file, showing bank, account number, holder name in full (unmasked in the dropdown), transfer count, total Points and last transfer date.
- Selecting an account filters the records and fills the transfer form (bank, account number, verified masked recipient). A "Selected account" strip repeats those details with a Show all action, and the selection resets when the modal reopens.
- Account holder names are shown in full inside the account dropdown and on its closed trigger; masking continues to apply to the recipient field, the selected-account strip, the records table and the transfer ledgers.

### v6.6 — Notification UI completion

- Customer Home (including Home V2) has a notification bell, unread count, centered scrollable inbox, campaign icon/content/relative time, blue unread dot, and tap-to-open image preview. Opening a notification marks it read; bulk Mark all read is supported.
- App Settings includes session-preserved Promotions & Campaigns, Order Updates, Chat Messages, and Security Alerts preferences. Promotions controls promotional inbox visibility independently of order alerts; chat/security preferences are stored for future delivery integration.
- Admin Notifications supports Manual/Automatic campaigns, conditional automatic triggers and day ranges, manual Send Now/Schedule with UTC+4 wall-clock scheduling, optional conversion goals, drafts, and automatic activation.
- Audience User Label uses multi-select colored Customer Tags stored by definition ID. Legacy alias audiences remain distinguishable and are retained until replaced by tag selection. Tag audience delivery counts are not fabricated from the number of selected labels.
- External notifications support PNG/JPG/WebP uploads (up to 1 MB), thumbnail/enlarged preview, replacement/removal, and customer image previews. Uploaded files remain prototype browser data, not production storage.
- Campaign tables retain filters, Add/Edit/Copy/End actions and pagination; include Draft/Active states and Conversion Count/Conversion Rate columns. Analytics shows recipients, delivery, clicks, conversions, goal, audience and a journey funnel; conversion rate is conversions divided by delivered notifications.
- Prototype only: automatic activation does not execute daily campaigns or deliver notifications. Metrics are sample record values, not Firebase attribution. Push dispatch, actual audience resolution, cross-device inbox state, production image storage and live conversion journeys require integration. Order and messaging flows are unchanged.

1. [Executive Summary](#1-executive-summary)
2. [Architecture Overview](#2-architecture-overview)
3. [Landing Page](#3-landing-page)
4. [Customer App](#4-customer-app)
5. [Admin Panel](#5-admin-panel)
6. [Order State Machine](#6-order-state-machine)
7. [Data Models](#7-data-models)
8. [Design System](#8-design-system)
9. [File Structure](#9-file-structure)
10. [Known Limitations](#10-known-limitations)
11. [Future Considerations](#11-future-considerations)
12. [Full Changelog](#12-full-changelog)

---

## 1. Executive Summary

CardChat is a real-time gift card trading platform comprising two interfaces:

- **Customer App** — A mobile-first, dark-themed interface where customers sell gift cards to agents, track order statuses, and receive bank payouts.
- **Admin Panel** — A desktop-first interface where agents, team leads, and super admins manage conversations, create/verify orders, process payments, and administer platform settings.

The current build is a **fully interactive frontend prototype** using mock data. No backend, database, or real API calls are connected. All state is ephemeral (component-level) or persisted via `localStorage`/`sessionStorage` for demo purposes.

### Core Business Flow
1. Customer signs up via splash → onboarding → email OTP → alias assignment
2. Customer initiates a chat with an agent to sell gift cards
3. Agent creates an order (via Order Wizard or Cardlight Sales Order tool)
4. Agent verifies cards against simulated API
5. Agent initiates bank transfer to customer's verified account
6. Customer receives real-time status updates and transfer proof

---

## 2. Architecture Overview

### 2.1 Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 with TypeScript |
| Build Tool | Vite 5 |
| Styling | Tailwind CSS 3 with semantic HSL design tokens |
| UI Components | shadcn/ui (Radix primitives + Tailwind) |
| Routing | React Router DOM v6 |
| State Management | React Context (`AdminRoleContext`, `ThemeContext`), component-level `useState` |
| Data | Static mock data (`src/data/mock.ts`) — no backend |
| Charts | Recharts (installed, used in customer dashboard) |
| Animations | CSS keyframes (`scale-in`, `fade-in`, `slide-up`, `rate-flash`) |
| Fonts | Space Grotesk (headings), Inter (body) |

### 2.2 Application Routes

```
/                          → Landing page (app selector)

# Customer App
/customer/auth             → Splash → Onboarding → Auth flow
/customer                  → Home screen
/customer/chat             → Chat list → Chat view
/customer/contacts         → Agent directory
/customer/me               → Profile, bank accounts, transactions, dashboard, settings
/customer/rewards          → Rewards overview, referral, history
/customer/ranking          → Trading volume ranking
/customer/guide            → User guide (accordion)

# Admin Panel
/admin/login               → Admin login
/admin                     → Messages (3-column + chat + sidebar)
/admin/chat/:id            → Dedicated chat view (fallback route)
/admin/customers           → Customer management table
/admin/card-rates          → Card rates table
/admin/orders              → Orders table
/admin/naira-rate          → Naira rate management
/admin/users               → User management
/admin/team                → Team dashboard
/admin/team-chat           → Internal team chat (DMs + channels)
/admin/ip-restrictions     → IP & country restrictions
/admin/sensitive-words     → Sensitive words filter
/admin/api-config          → API configuration
/admin/ranking             → Trading volume ranking (all roles)
/admin/rewards             → Rewards management (all roles)
/admin/wallets             → Platform wallet (deposits, disbursements)
/admin/withdrawals        → Consolidated customer withdrawals
/admin/transfers          → Consolidated customer transfers (chat pop-up)
/admin/broadcast           → SMS broadcast
/admin/customer-guide      → Customer guide reference (for agents)
/admin/guide               → Admin user guide
/admin/profile             → Admin profile settings
/admin/screens             → Admin screens gallery (interactive preview)
/admin/set-password        → Agent password setup (invite link)
```

### 2.3 Theming

The app supports **light and dark modes** via a `ThemeProvider` context. The theme preference is stored in `localStorage` under key `cardchat-theme`. Default theme is **dark**.

- **Customer App**: Defaults to dark luxury theme. Toggle available in the Me tab.
- **Admin Panel**: Toggle available in the top bar (sun/moon icon).
- Theme switch applies the `.dark` or `.light` class to `<html>` and updates all CSS custom properties defined in `index.css`.

---

## 3. Landing Page (`/`)

**Component:** `src/pages/Index.tsx`

A minimal centered selector serving as the entry point to both interfaces:

- CardChat "CC" logo on accent background (`rounded-2xl`, 80×80)
- App title "CardChat" with tagline "Gift card trading platform — interactive UI prototype"
- Two CTA buttons (stacked on mobile, side-by-side on desktop):
  - **Customer App** (accent fill, Smartphone icon) → `/customer/auth`
  - **Admin Panel** (outline, Monitor icon) → `/admin/login`
- Footer note: "All screens use mock data · No backend connected"

---

## 4. Customer App

**Layout Component:** `src/components/customer/CustomerLayout.tsx`

All customer pages (except Auth) are wrapped in `CustomerLayout`, which provides:
- A scrollable content area
- A **bottom tab bar** with 4 tabs: Home, Chat, Contacts, Me
- A **Beginner's Guide overlay** (shown on first visit, persisted via `localStorage`)

Mobile-first design: `max-w-md mx-auto`, centered with `border-x`.

### 4.1 Authentication Flow (`/customer/auth`)

**Component:** `src/pages/customer/CustomerAuth.tsx`

A 3-phase flow managed by component state:

#### Phase 1: Splash Screen
**Component:** `src/components/customer/SplashScreen.tsx`

- **5-second animated introduction** that auto-plays on app open
- Displays the CardChat business avatar ("LC" logo)
- Highlights four trust pillars with staggered fade-in animations:
  - **Safety** — End-to-end encryption
  - **Speed** — Average payout under 5 minutes
  - **Service** — 24/7 verified agent support
  - **Volume** — 200K+ orders, $50M+ traded
- Stats row: "200K+ Orders", "$50M+ Traded", "4.9★ Rating", "< 5 Min Payout"
- Auto-transitions to Phase 2 after animation completes

#### Phase 2: Onboarding Slides
**Component:** `src/components/customer/OnboardingSlides.tsx`

- **4 swipeable introduction pages** shown before registration
- Each slide has a distinctive icon, title, and description:
  1. **Bank-Grade Security** — end-to-end encryption, verified agents, audited transactions
  2. **Lightning-Fast Settlements** — average payout under 5 minutes, real-time tracking
  3. **Dedicated Support** — 24/7 live chat with verified agents, no bots
  4. **$50M+ Traded** — trusted since 2019, 200K+ successful transactions
- Progress dots indicate current slide position
- "Skip" button available on every slide
- "Next" to advance; "Get Started" on final slide
- Transitions to Phase 3 on completion

#### Phase 3: Authentication Steps
Five sequential steps managed by `step` state:

**Step 1 — Welcome Screen:**
- CardChat logo with app name and tagline
- "Get Started" button (new users)
- "I already have an account" button (returning users)
- Both navigate to Step 2

**Step 2 — Sign-In Method Selection:**
- Title: "Sign In" with subtitle "Choose your preferred method"
- Three options:
  - **Continue with Apple** (outline button with Apple icon)
  - **Continue with Google** (outline button with Chrome icon)
  - **Email Address** input with "Send OTP" button
- Divider "or" between social and email options
- All methods advance to Step 3 (OTP)

**Step 3 — OTP Verification:**
- Title: "Verify Your Email"
- Subtitle: "Enter the 4-digit code sent to [email]"
- **4 individual digit input fields** (each `w-12 h-12`, centered text, auto-focus next on input)
- "Verify" button (accent green)
- "Resend in 60s" countdown link
- Specification: 5-minute expiry, max 3 attempts (not enforced in prototype)
- Advances to Step 4

**Step 4 — Alias Confirmation (formerly Step 5):**
- Title: "You're all set!"
- System-generated **6-character alphanumeric alias** displayed prominently (e.g., "J4D9KP")
- Monospace font, accent-colored badge
- Usage explanation: "This is your unique trading identity. This alias is used across all support interactions."
- Shield icon for trust reinforcement
- "Continue to Home" button → navigates to `/customer`

> **Note:** The invite code step has been removed from the registration flow. Invite codes are now entered via the **Rewards** screen accessible from the Customer App.


### 4.2 Home Screen (`/customer`)

**Component:** `src/pages/customer/CustomerHome.tsx`

A minimalist, iOS-inspired layout:

#### Header
- CardChat logo avatar ("LC" in accent rounded square with shadow)
- App name "CardChat"
- Tagline: "Your trusted gift card trading platform"

#### Core Actions Grid
- **4-column modular grid** (iOS system app style)
- Each tile: icon in accent-colored container (`bg-accent/10`), label, short description
- Rounded-2xl borders with `border-border/50`, hover accent highlight
- Actions:
  - **Sell Cards** (Gift icon) → navigates to `/customer/contacts`
  - **Rewards** (Star icon) → navigates to `/customer/rewards`
  - **Ranking** (Trophy icon) → navigates to `/customer/ranking`
  - **Calculator** (Calculator icon) → opens rate calculator modal

#### Wallet Section
- Gradient card (`from-accent to-accent/80`) with wallet icon
- **Balance display:** masked by default, toggleable via Eye/EyeOff icon
- **Breakdown:** When visible, shows `(550,000 Trading + 6,200 Rewards)` beneath total
- "View Details" button → navigates to Me tab wallet view

#### Live Rates Section
- Section header: "Live Rates" with "Auto-refresh 60s" indicator
- Shows first 5 card rates from mock data (filtered by dual Card Type / Currency search)
- Each rate card shows:
  - Card type name (e.g., "iTunes US")
  - Format badge: "Physical" or "E-Code" (small accent pill)
  - Currency + last-updated timestamp on the same line as the card title
  - **Denomination variant** rendered according to the rate's `denominationSpec`:
    - **List** — comma-separated values (e.g., "10, 25, 50, 100, 200, 500")
    - **Range** — "10 – 500"
    - **Multiples** — "Multiples of 5 (10–500)" or "Multiples of 10+" when unbounded
    - **Any** — "Any denomination" pill
  - **Trend indicator** — percent change (+/-) with up/down arrow badge in success/destructive tones, replacing the previous "per $1" line
  - **Note / Remarks** — agent-facing instruction line shown below the rate; long remarks clamp to two lines with a "Read more / Show less" toggle
- "View all rates →" link when more than 5 rates exist (navigates to full list)

#### Quick Start CTA
- "Ready to trade?" section with accent-styled "Start Trading →" button
- Navigates to `/customer/chat`

### 4.3 Chat (`/customer/chat`)

**Component:** `src/pages/customer/CustomerChat.tsx`

#### Chat List View
- Header: "Chats" title with MessageCircle icon
- Search bar: "Search messages..." with magnifying glass icon
- Conversation list (mock data: 2 chats):
  - Each item shows: avatar circle (first letter), name, last message (truncated), timestamp, unread badge (accent green circle with count)
  - Active order indicator: "📌 Active Order" badge (warning-colored pill)
  - Tap to open chat view

#### Chat View
**Component:** `src/pages/customer/CustomerChatView.tsx`

**Header:**
- Back arrow button
- Agent avatar (accent circle with initial)
- Agent name ("CardChat Support")
- Online status indicator ("Online" in accent text)

**Pinned Order Card:**
- Displayed at top when an order exists
- Shows: Order ID (e.g. `#ORD-20260318-001`), card details (type, amount, card rate), current status badge with status-specific icon (Clock / Loader2 spinning / CheckCircle / XCircle)
- **3-step progress tracker** (customer-facing simplified flow) with connected dots:
  1. **Order Created** — agent statuses `pending_sale` and `pending` map here
  2. **Order Processing** — agent status `in_trade` maps here
  3. **Success** — agent status `success` maps here
- Failed state (`order_cancelled` agent status → `failed` customer status) is shown as a destructive-themed inline alert below the messages, not as a tracker step
- "View Details" button opens order details modal
- "Demo: Next Status →" button cycles through statuses for prototype demonstration

**Message Area:**
- Scrollable message list
- Customer messages: right-aligned, accent-tinted bubble (`chat-bubble-self`)
- Agent/system messages: left-aligned, neutral bubble (`chat-bubble-other`)
- Image messages: placeholder rectangle with ImageIcon and "Card Image" label
- Order system messages: centered, accent-bordered card with order details
- **Wallet credit confirmation** — when status reaches Success, a success-themed banner appears: "✅ ₦{amount} has been added to your wallet"
- **Failure banner** — when status is Failed, a destructive-themed banner appears with the message "❌ Order Failed — Please contact support"

**Order Details Modal:**
- Bottom sheet overlay (slides up from bottom, `animate-slide-up`, `max-h-[85vh]` scrollable)
- Sections:
  - **Order ID & Status** — centered card with Order ID and status pill (color-themed by current status)
  - **Card Details** — Card Type, Amount, Card Rate, Payout (₦)
  - **Timeline** — vertical timeline with 3 connected dots: Order created → Order processing → Success, each with a timestamp; completed steps render filled accent dots with check icons

**Chat Input:**
- Text input field ("Type a message...")
- **Camera icon** — inline beside input (for card photos)
- **Smile icon** — inline beside input (for emoji)
- **Send button** — accent green circle with Send icon

### 4.4 Contacts (`/customer/contacts`) — Traffic Shunting

**Component:** `src/pages/customer/CustomerContacts.tsx`

**Objective:** Leverage the user's desire for a "fast response" to achieve proactive traffic shunting via visual cues.

- Header: "Agents" title
- Search/filter input: "Filter by agent name..."
- **Status legend** — inline dot + label chips for all three tiers
- Agent list (4 agents), **auto-sorted by availability** (Online → Busy → Saturated):
  - Avatar circle with initial (primary-tinted for available/busy, muted for saturated)
  - **3-Tier Status System** (absolute-positioned dot on avatar + badge):
    - 🟢 **Available** (Green / `bg-success`) — Badge: "Instant Reply", description: "Available now". Encourages users to select these agents first.
    - 🟡 **Busy** (Yellow / `bg-warning`) — Badge: "Potential Delay", description: "May take a moment". Manages user expectations and reduces anxiety/follow-up pestering.
    - ⚫ **Saturated** (Grey / `bg-muted-foreground`) — Badge: "Heavily Occupied", description: "Long wait expected". Row rendered at 60% opacity.
  - Agent name and status description with contextual icon (Zap/Clock/AlertCircle)
  - Clicking an available or busy agent navigates to their **Agent Profile** page (`/customer/agent/:id`)
  - **Clicking a saturated agent triggers a pop-up notice** (without hard-locking the click):

#### Saturated Agent Pop-Up Notice
- **Dialog** with AlertCircle icon and "Agent Heavily Occupied" title
- Informs user that the agent is handling many conversations and response times may be significantly longer
- If available agents exist, suggests trying one of the N available agents marked "Instant Reply"
- **Two actions:**
  - "Try an Available Agent" (primary button, shown only if available agents exist) — closes dialog and scrolls to top
  - "Continue Anyway" (outline button) — proceeds to agent profile despite warning

#### Agent Profile Page
**Component:** `src/pages/customer/AgentProfile.tsx`

- **Gradient header** — `bg-gradient-to-b from-primary/20 to-background`, back button on top-left, large 24×24 avatar with initial, online/busy dot indicator on avatar (`bg-success` if online, `bg-warning` otherwise)
- Agent name, last-seen text underneath
- **"Message" button** (full-width primary, with MessageCircle icon) — navigates directly to the agent's chat window (passes `chatId` via router state to `/customer/chat`, which auto-opens the chat view instead of showing the chat list)
- **About** — short bio. Special copy for "CardChat Support" ("Official CardChat support channel. Available 24/7…"); generic intro for other agents
- **Details card** (3 rows, each with circular icon background):
  - Role (Shield icon) — "Official Support" for CardChat Support, "Support Agent" for others
  - Availability (Clock icon) — "Available now" if online, otherwise the last-seen string
  - Rating (Star icon) — fixed display "4.8 / 5.0"
- **Specialties** — chip row with `iTunes`, `Amazon`, `Steam`, `Google Play` (primary-tinted pills)
- Empty state on contacts list: "No agents match your search"

### 4.5 Profile / Me Tab (`/customer/me`)

**Component:** `src/pages/customer/CustomerMe.tsx`

A multi-section profile page with drill-down sub-views.

#### Main Profile View
- **Profile Card:** Avatar (initials "JD"), full name "John Doe", 6-character alias badge (`J4D9KP` in monospace, accent pill), email with Mail icon, optional **WhatsApp number** (with WhatsApp glyph) when set
- **Edit Profile** — pencil icon opens a 2-step modal:
  - **Step 1 — Info:** edit name, email, and optional WhatsApp number (with helper text explaining that agents can reach the customer via WhatsApp Business Cloud API in addition to in-app chat)
  - **Step 2 — Verify:** 4-digit OTP entry (auto-sent to the new email when email changed)
  - "Resend code" link, success toast on confirmation
- **Wallet Card** — gradient card showing:
  - Total balance (masked by default, toggleable)
  - **Breakdown:** `(550,000 Trading + 6,200 Rewards)` when visible
  - Withdraw button → opens withdrawal form
  - My Wallet button → navigates to wallet sub-view
- **Menu Items** (each with icon, label, description, chevron):
  - My Orders — order history with status filters
  - Bank Accounts — add/manage verified bank accounts
  - Data Dashboard — "View your stats"
  - Security Settings — "2FA, password"
  - App Settings — "Notifications, language"
  - User Guide — navigates to `/customer/guide`
- **Log Out** — destructive-colored button

#### Bank Accounts Sub-View
- Header with back button: "Verified Bank Accounts"
- List of verified accounts (3 mock):
  - Bank name, masked account number, holder name
  - Green checkmark (verified), trash icon (delete)
- Account limit indicator: "3/5 accounts verified"
- "Add Bank Account" button → expandable form:
  - Bank Name input
  - Account Number input (10-digit)
  - Auto-verification display: "✓ Verified: JOHN ADEBAYO"
  - Cancel / Confirm & Save buttons

#### Transaction Records Sub-View
- Header with back button: "Transaction Records"
- Filter tabs: All, Success, Failed
- Transaction list (4 mock):
  - Status dot (green/red), amount, bank + date, status badge, chevron
  - Tap to open transaction detail view

#### Transaction Detail View
- Status card (success/failed themed)
- Amount, status badge
- **Transaction Info:** ID, Order ID, Date, Amount (with copy icons for IDs)
- **Bank Details:** Bank Account, Transfer Type, Processing Time
- **Timeline:** 3-step vertical timeline (Order placed → Payment initiated → Completed/Failed)
- "Retry Transaction" button for failed transactions

#### Data Dashboard Sub-View
- Time range filter tabs: This Week, This Month, All Time
- Stats grid (2x2):
  - Total Trades: 24
  - Total Value: ₦1.2M
  - Success Rate: 96%
  - Avg. Turnaround: 12 min
- **Monthly Volume Chart:** Bar chart (7 days, Mon-Sun) with accent-colored bars and lighter background bars

#### Wallet Sub-View
- Header with back button: "My Wallet"
- **Balance card** (gradient) with eye-toggle to mask/unmask balance and a `Trading + Rewards` breakdown
- **Withdraw form:**
  - Destination bank account selector (only verified accounts from Bank Accounts list)
  - Amount input with validation: minimum **₦8,000**, maximum **₦790,000** per request
  - Inline error states for under/over-limit and unverified-account selection
  - Confirm button → success toast and pending transaction row
- **Transaction filter tabs:** All, Credits (rewards/payouts), Debits (withdrawals)
- Transaction list with status dot, amount, source, timestamp, chevron to detail
- Deep-link target from the Main Profile View "My Wallet" button

#### Security Settings Sub-View
- Header with back button: "Security Settings"
- **Two-Factor Authentication** — toggle switch (Off by default); when enabled, prompts for 6-digit code on next login
- **Change Password** — current/new/confirm fields with strength indicator; success toast on save
- **Active Sessions** — list of logged-in devices (device name, location, last-active time) with per-row "Sign out" and a global "Sign out of all other sessions" action
- **Login alerts** — toggle to receive email notification on new device sign-in

#### App Settings Sub-View
- Header with back button: "App Settings"
- **Notifications** — granular toggles (Order updates, Chat messages, Promotions)
- **Language selector** — English (default), Français, Español, Português, 中文
- **Theme** — Light / Dark / System (mirrors `useTheme` hook)
- **Build info** — app version, build number, "Check for updates" link

### 4.6 User Guide (`/customer/guide`)

**Component:** `src/pages/customer/CustomerGuide.tsx`

- **12 expandable accordion sections** with step-by-step instructions
- Topics:
  1. Getting Started — splash, onboarding, OTP, alias flow (invite code moved to Rewards)
  2. Exploring the Home Screen — modular grid, search, live rates
  3. How to Sell a Gift Card — step-by-step sell flow
  4. Using the Chat — inline image/emoji, message bubbles, order tracking
  5. Finding Available Agents — search, status indicators (green/yellow dots)
  6. Understanding Card Rates — format badges, currency, refresh
  7. Managing Your Profile — alias display, bank accounts, settings
   8. Beginner's Guide — 3-step first-login overlay documentation
   9. Receiving Payments — bank verification, transfer tracking, proof screenshots
   10. Wallet & Withdrawals — withdrawal limits (₦8,000–₦790,000)
   11. Safety & Security Tips — never share passwords, verify agent badges
   12. Staying Updated — rate changes, app notifications
- Each step has optional **Pro Tips** (accent-colored callouts)
- **Expand All / Collapse All** controls
- Accessible from Me tab menu and bottom tab bar

### 4.7 Beginner's Guide Overlay

**Component:** `src/components/customer/BeginnerGuide.tsx`

A **navigation-aware floating tooltip overlay** shown on first login:

- Implemented at **layout level** (in `CustomerLayout.tsx`) to persist across route changes
- **3 steps:**
  1. **Home Tab** — "This is your Home Screen. You can view live rates, start selling cards, and access quick actions."
  2. **Contacts Tab** — "This is the Contacts page. You can browse verified agents and start a conversation."
  3. **Chat Tab** — "This is the Chat page. You can send messages, share card images, and track your orders."
- Each step navigates the user to the corresponding tab automatically
- Progress bar with step indicators
- "Next" button to advance; "Skip" to dismiss
- "Finish" on final step
- Persistence: `localStorage` keys `beginner_guide_done` and `beginner_guide_step`
- Viewport-aware positioning to prevent overflow on mobile devices

### 4.8 Rewards (`/customer/rewards`)

**Component:** `src/pages/customer/CustomerRewards.tsx`

A single-page rewards overview combining earnings summary, referral tools, and history.

#### Total Rewards Card
- Gradient card (`from-accent to-accent/80`) centered
- Total rewards earned (₦6,200) in large 3xl font
- **Breakdown:** Ranking vs Referral earnings side-by-side with divider

#### Referral Code
- User's 6-char alias as referral code with copy button
- Compact card layout

#### Invite Code Input
- Inline input + submit button (hidden after successful submission)
- 7-day submission window note

#### Rewards History
- Chronological list of all earned rewards
- Each entry shows: icon (Trophy for ranking, Gift for referral), description, date, amount
- Color-coded: ranking = accent, referral = warning
- Amount shown in success green with ArrowDownLeft icon

#### How It Works (Info Modal)
- Triggered via Info icon in header bar
- Bottom sheet modal explaining Ranking Rewards, Referral Rewards, and Invite Code rules
- "Got it" dismiss button

### 4.9 Trading Volume Ranking (`/customer/ranking`)

**Component:** `src/pages/customer/CustomerRanking.tsx`

A motivation-first ranking page showing the user's trading volume standing within the **current bi-weekly period**. The system splits each month into two cycles (1st–15th and 16th–end) — see [Ranking Cycle Logic](mem://features/ranking-system/cycle-logic).

#### Header
- Back arrow to Home, page title "Trading Volume Ranking"
- Period label reflecting the active bi-weekly window (e.g., "Mar 16 – Mar 31, 2026")
- "Rules" button (Info icon) → opens Dialog with tier explanations and bi-weekly reset schedule

#### Personal Achievement Card
- Gradient card (`from-accent/10 via-card to-accent/5`) with decorative circle
- **My Rank** — large `#N` display (5xl font)
- **Current Reward** — accent-colored ₦ amount
- **2-column stats grid:**
  - Trading Volume (total volume number)
  - To Next Tier (remaining volume in warning color, or "Max ✓" if at highest tier)

#### Progress & CTA
- Progress bar to next reward tier with percentage
- Motivational text: "Trade X more to unlock ₦Y reward — almost there!" (with Flame icon)
- "Increase Trading Volume" CTA button → navigates to `/customer/contacts`

#### Leaderboard
- Smart display: Top 20 shown if user is within top 20; otherwise Top 10 + separator + 5 rows around user
- Grid columns: Rank, Nickname, Volume, Reward
- Medal icons for top 3 (gold, silver, bronze)
- Current user row highlighted with `bg-accent/10` and left accent border, "Me" badge
- Auto-scrolls to user's row on page load

#### Data Source
- **File:** `src/data/rankingMock.ts`
- **6 reward tiers** matching the admin-side specification (volume thresholds from 200K up to 2M+, payouts from ₦1,000 up to ₦10,000) — see [Reward Tiers](mem://features/ranking-system/reward-tiers)
- 25 mock users with pre-assigned ranks, volumes, and rewards
- Helper functions: `getCurrentTier()`, `getNextTier()`

### 4.10 Customer App Navigation

**Bottom Tab Bar** (4 tabs):
| Tab | Icon | Path | Description |
|-----|------|------|-------------|
| Home | Home | `/customer` | Main dashboard |
| Chat | MessageCircle | `/customer/chat` | Conversations |
| Contacts | Users | `/customer/contacts` | Agent directory |
| Me | User | `/customer/me` | Profile & settings |

- Active tab highlighted with accent color
- Tab bar sticks to bottom with `shrink-0`, `z-50`

---

## 5. Admin Panel

### 5.1 Login (`/admin/login`)

**Component:** `src/pages/admin/AdminLogin.tsx`

- Centered card layout on subtle primary-tinted background
- CardChat Admin logo (Shield icon on primary background)
- Email + password form with show/hide toggle
- **Mock credentials displayed** for demo:
  - `admin@cardchat.com` / `admin123` (Super Admin)
  - `lead@cardchat.com` / `lead123` (Team Lead)
  - `agent@cardchat.com` / `agent123` (Agent)
- Simulated 600ms login delay with loading spinner
- Error message: "Invalid email or password. Try the demo credentials below."
- On success: stores auth in `sessionStorage` under key `adminAuth`, navigates to `/admin`

### 5.2 Admin Layout

**Component:** `src/components/admin/AdminLayout.tsx`

A full-height flex layout with:

#### Sidebar (w-60, fixed)
- **Header:** CardChat logo, "Admin Panel" subtitle
- **Navigation:** 16 sidebar items with icons, role-filtered visibility
- **Unread Badges:** Messages and Team Chat nav items display unread count badges (destructive-colored circles), visible even when the item is active
- **Role Switcher:** "View as" section with 4 role buttons (Super Admin, Team Lead, Agent, Finance)
- **User Profile:** Avatar circle (initial), name, role label, logout button

#### Top Bar (h-14, fixed)
- **Global Search:** Input with real-time filtering across customers, orders, and card rates
  - Recent searches displayed when focused with empty query
  - Categorized results: Customers (navigate to chat), Orders (navigate to orders), Card Rates (navigate to card-rates)
  - Empty state with "No results found" message
- **Theme Toggle:** Sun/moon button
- **Notification Bell:** Badge with count (3)
- **Role Indicator:** Shield icon with current role label

#### Search Overlay
- Absolute-positioned overlay below top bar
- Shows recent searches when query is empty
- Categorized search results with item counts
- Each result clickable: customers → chat view, orders → orders page, rates → card rates

### 5.3 Role-Based Access Control (RBAC)

Four roles with hierarchical access:

| Feature | Super Admin | Team Lead | Agent | Finance |
|---------|:-----------:|:---------:|:-----:|:-------:|
| Messages | ✅ | ✅ | ✅ | ❌ |
| Team Chat | ✅ | ✅ | ✅ | ✅ |
| Customers | ✅ | ✅ | ✅ | ❌ |
| Card Rates | ✅ | ✅ | ✅ | ❌ |
| Orders | ✅ | ✅ | ✅ | ✅ |
| Volume Ranking | ✅ | ✅ | ✅ | ❌ |
| Rewards | ✅ | ✅ | ✅ | ❌ |
| Platform Wallet | ✅ | ❌ | ❌ | ✅ |
| Withdrawals | ✅ | ✅ | ❌ | ✅ |
| Transfers | ✅ | ✅ | ❌ | ✅ |
| Customer Guide | ✅ | ✅ | ✅ | ❌ |
| Admin Guide | ✅ | ✅ | ✅ | ❌ |
| Naira Rate | ✅ | ✅ | ❌ | ✅ |
| Team Dashboard | ✅ | ✅ | ❌ | ❌ |
| User Management | ✅ | ❌ | ❌ | ❌ |
| IP & Country | ✅ | ❌ | ❌ | ❌ |
| Sensitive Words | ✅ | ❌ | ❌ | ❌ |
| API Config | ✅ | ❌ | ❌ | ❌ |
| SMS Broadcast | ✅ | ❌ | ❌ | ❌ |

- Role stored in React Context (`AdminRoleContext`) — supports 4 roles: `super_admin`, `team_lead`, `agent`, `finance`
- Sidebar items filtered by role — items with `roles` array are only shown if current role is included; items without `roles` are visible to all
- Finance role is restricted: no access to Volume Ranking, Rewards, Messages, Customers, Card Rates, Customer Guide, or Admin Guide
- "View as" switcher is **demo-only** — in production, roles would come from server-side auth

### 5.4 Messages Page (`/admin`)

**Component:** `src/pages/admin/AdminMessages.tsx` (998 lines — the largest page)

A **3-panel layout** combining conversation list, chat, and order sidebar:

#### Left Panel — Conversation Tabs (25% width, 240–336px)
- **2 tab columns:** Consulting (amber gradient) and Trading (emerald gradient). Pending Payment is treated as a sub-status surfaced inline within the Trading column rather than as its own tab.
- Conversations are categorized by their order status via the state machine:
  - No order / `pending_sale` / `pending` / `order_cancelled` / `payment_completed` → Consulting
  - `in_trade` / `pending_payment` / `success` → Trading
- Each conversation card shows:
  - Avatar with a small **channel dot** on the bottom-right corner (emerald = WhatsApp, primary = TRTC in-app)
  - **Channel badge** (icon-only chip) next to the alias indicating the active messaging channel
  - Star toggle (favorites)
  - Alias (6-char code)
  - **WhatsApp nickname** (`~Nickname`, WhatsApp channel only) shown next to the alias
  - **Secondary alias ("Alias 2")** — a second 6-char alphanumeric identifier rendered as a small monospace chip next to the nickname (WhatsApp channel only). Replaces the earlier phone-number chip so no PII is exposed in the list or header.
  - **WhatsApp group conversations** use a violet accent (avatar, badges, active sidebar state) to distinguish them from 1:1 WhatsApp threads (emerald)
  - Last message (truncated)
  - Timestamp
  - Unread count badge
  - Tags: VIP (amber), Repeat (primary), New (accent), Priority (destructive)
  - **VIP badge** — when the customer is flagged VIP, a solid amber pill with a Crown icon and dark text is rendered directly next to the alias in both the conversation list and the chat header (driven by `src/lib/vipCustomers.ts`)
  - Good Rate percentage
  - Total Value
- Click to select → loads chat in center panel

#### Center Panel — Chat View
- **Chat Header (48px height, single row):**
  - Avatar with status dot (green = online)
  - Customer alias + **channel icon badge** (WhatsApp glyph or in-app chat bubble) — shows whether the customer is currently messaging via TRTC.io in-app chat or WhatsApp Business Cloud API
  - **TTV / TMTV** stacked in a single column (right-aligned) with info tooltips
  - Order status pills (Success / Order Cancelled / etc.) are **not** shown in the header — status is surfaced in the order sidebar and via system messages instead
  - **Identity toggle** (Eye/EyeOff) — reveals/hides full customer name (Super Admin only)
  - **Escalate button** (Agents icon) — opens popover to add Team Leads/Super Admins to the chat
  - **Reassign control** lives in the **Dedicated Chat View** (`/admin/chat/:id`) header, not in the Messages page header — opens a popover to transfer the chat to another agent (Team Lead/Super Admin only)

- **Escalation / Group Chat:**
  - Clicking escalate shows a popover with available Team Leads and Super Admins
  - Adding a user creates a system message: "{Name} ({Role}) has joined the chat"
  - **Members bar** appears above chat showing all participants with (X) remove buttons
  - Removing a user creates: "{Name} has left the chat"
  - Each participant's messages show their name with unique color coding:
    - Customer → primary color
    - Agent (You) → accent color
    - Group members → orange, emerald, violet (rotating)

- **Message Area:**
  - Customer messages: right-aligned accent bubbles
  - Agent messages: left-aligned neutral bubbles with sender name
  - System messages: centered, muted, smaller text
  - Image messages: placeholder thumbnails
  - **Order status system messages:** Only customer-facing statuses appear:
    - Order Created, Order Processing, Success, Pending Payment, Payment Completed
    - Internal transitions (pending_sale → pending → in_trade → negotiation) are **suppressed**

- **Chat Input:**
  - Text input field
  - Camera icon (inline)
  - Smile/emoji icon (inline)
  - Send button (accent circle)
   - "Create Order" button (opens Order Wizard)
   - **"Fund Deduction/Addition" button** (Super Admin and Team Lead only) — opens Fund Adjustment Modal to add/deduct money from customer wallet. Shows current wallet balance, transaction history, and records all operations.
   - **Related Order dropdown** in Fund Adjustment Modal — links the adjustment to a specific order. Dropdown filters orders by the selected customer's alias and displays order summary (Card Type, Amount, Naira Rate, Status) when selected.
   - **6-digit Transaction PIN gate** — Before any fund adjustment is committed, the modal switches to a `fundPinStep` view requiring the operator to enter their 6-digit Transaction PIN. Submission is blocked until PIN is verified. Adjustment records (`FundAdjustment`) are persisted to `sessionStorage` under key `cardchat_fund_adjustments`.

- **Order Status Controls:**
  - When an order exists for the conversation, status action buttons appear
  - Buttons show available transitions based on the state machine
  - Clicking a status button triggers the transition and adds a system message (if customer-facing)
  - Payment flow: selecting "Pending Payment" enables a payment mode with bank selection and amount input

#### WhatsApp Group Conversations (`/admin/whatsapp`)
Group threads live in the same WhatsApp inbox as 1:1 chats and behave identically, with the additions below.

- **Visual distinction:** Groups use a **violet** accent (avatar, badges, active sidebar state) versus emerald for 1:1 WhatsApp threads. The conversation card shows the group name, participant count, and per-message sender labels.
- **Participants:** Each group member is rendered with their WhatsApp nickname and **Alias 2** chip; message bubbles are color-coded per sender (`WhatsAppGroupView.tsx`).
- **Customer selection (required in groups):** Because a group contains several customers, the agent must pick which customer an action belongs to via `CustomerAliasSelector` (dropdown lists **aliases only** — no other details). The selector appears in exactly three places:
  1. **Sales Order tab** — shown after "Login Sales System" succeeds
  2. **Orders tab** — replaces the empty-state; selecting an alias loads that customer's orders
  3. **Process Transfer modal**
  Selection is shared between the Sales Order flow and the Orders tab (`panelConvo`), so the Orders tab always follows the currently selected customer.
- **Points +/- and Transfer:** Both actions are available in group chats; each opens with the alias selector and routes the resulting system message and record to the selected customer.
- **Drag image → Sales Order:** Card images in a group are draggable. Dropping one onto the Sales Order panel auto-selects the sending customer's alias. A hint line on the panel explains this.
- **Thread routing:** When an active order exists for any customer in a group, the group thread moves from Consulting to the **Processing / Trading** column.
- **Not applicable to groups:** Escalation and Reassign remain App-Messages-only features.

#### Transfer Pop-up (WhatsApp / In-App Payout)
- Opened from the chat action bar for the selected conversation
- **Linked Order selector:** Dropdown lists eligible orders for the customer; each item shows Order ID, card type, payout amount, and a **transfer status pill** (`Transferred` / `Pending`). Selecting an order auto-fills the transfer amount.
- **Transfer Now button** is disabled until an order, bank, verified account, amount, and rate are provided; it is also disabled when the selected order has already been transferred (`transferCompletedOrders` set).
- On submit, the transfer is recorded against the selected order ID, the order is marked as transferred, and a system message is posted to the chat.
- **WhatsApp-sourced orders:** No customer wallet is credited. The platform records the transfer against the order only and maintains the order details for reconciliation.

#### Transaction Receipt (sent after a successful transfer)
When a transfer completes successfully, the platform posts a **Transaction Details** receipt into the customer's chat thread (1:1 and group; in groups it is addressed to the selected customer alias). Rendered by `src/components/admin/TransferReceiptCard.tsx`.

- **Header:** "Transfer to bank" with the debited amount shown as a negative value in Points
- **Fields (in order):** Order amount · Fee · Status (`Success`) · Bank name · Account number · Account name · Balance · Transaction number
- **Excluded:** the "Paid with" field is intentionally omitted
- **Privacy:** the account name follows the global masking rule (`maskName`) until identity is revealed by an authorized role
- **Trigger:** emitted automatically on transfer success — the same event that records the transfer against the order and marks it `Transferred`. No manual send action is required.
- **Persistence:** the receipt is part of the chat transcript, so it remains visible to the agent and customer for reconciliation; the transaction number matches the Transfer ID on `/admin/transfers`
- **Delivered as an image (v6.3):** the receipt is posted as a real **image bubble**, not a DOM card. `src/components/admin/TransferReceiptImage.tsx` renders the card off-screen at a fixed 340px width, rasterizes it to PNG with `html-to-image` (`pixelRatio: 2`, page background, fonts skipped), and shows the result inline with a hover **Download** button and click-to-zoom dialog. A skeleton is shown while rasterizing and the DOM card is used as a fallback if rasterization fails. All receipt rows use `whitespace-nowrap` so no label truncates in the exported PNG.
- **Production note:** in production the receipt should be generated server-side and delivered as a WhatsApp media message; the client-side rasterization above is the prototype equivalent.


#### Right Panel — Order Sidebar (35% width, 320–504px, hidden below `xl`)
- **Tabbed interface:** "Orders" tab and "Sales Order" (Cardlight) tab

**Orders Tab:**
- Lists all orders for the selected conversation (completed wizard orders + mock orders)
- Each order card: ID, status badge (color-coded), payout, card count, timestamp
- **Alias as first column** identifier
- Click to expand order details inline
- Expanded details show: card breakdown, bank info, transfer amounts

**Sales Order (Cardlight) Tab:**
- See §5.5 below

### 5.5 Sales Order — Cardlight Integration

**Component:** `src/components/admin/OrderWizardModal.tsx` (also named `CardlightPanel`)

A multi-phase sales tool embedded in the right sidebar:

#### Phase 1: Login
- Account and password fields for Cardlight credentials
- "Login" button with simulated loading
- Transition to Phase 1b (MFA) on valid credentials

#### Phase 1b: Multi-Factor Authentication
**Component:** `src/components/admin/MfaChallenge.tsx`

- After valid account/password, the sales login requires a **6-digit authenticator code** before the sales tools unlock
- Shield icon header, "MFA Verification" title, and the account being signed in displayed for confirmation
- Six single-digit inputs with auto-advance, paste support (full code spreads across boxes), backspace-to-previous, and Enter to submit
- **Verify & Login** button with loading state; inline error when fewer than 6 digits are entered
- **Refresh verification** link clears the code and restarts the 30-second countdown ("Code refreshes in Ns")
- **Back to password login** returns to Phase 1
- Prototype note: any 6-digit code is accepted client-side. Production must verify the TOTP server-side.



#### Phase 2: Create Sale
- **Two-level cascading card selector:**
  - Level 1: Card Brand dropdown (AMEX, VISA, Sephora, Nordstrom, Nike, iTunes, Amazon, Steam, Google Play, eBay)
  - Level 2: Currency dropdown (filtered by selected brand's available currencies)
- **Card Source selector:** W / E / M buttons (toggle group)

- **Card Entry Form** (add up to 15 cards):
  - Each card entry has:
    - **Image Gallery:** Up to 10 image thumbnails per card entry
      - Click "+" to upload images
      - Hover any thumbnail to show remove (X) button
      - Gallery-style horizontal layout
    - **3-column input grid:**
      - Card Rate (text input)
      - Card Amount (text input with $ prefix)
      - Card No. (text input)
    - Remove card button (trash icon)
  - "Add Card" button (max 15)

- **Summary Bar:** Card count and total calculations
  - **Total Release formula:** `Points Rate × Card Rate (CNY) × Card Amount`
  - `Card Rate (CNY) = Points price ÷ Points rate` (derived, read-only)

- **"Create Now" button:** Creates the order and adds it to the session order list

#### Phase 3: Order Tracking
- Session-based order list
- **Alias column** as primary identifier (auto-inherited from selected customer)
- Each order shows: Card Code, Description, Denomination, Purchase Rate, Supplier, Status, Date
- **"Sale" button** on each order → triggers Buyer Selection flow

#### Buyer Selection Flow
- **Seller selection modal:** Displays available sellers with:
  - Seller name
  - Rate (per unit)
  - Information (pipe-separated details: card type, conditions, requirements)
  - Transaction count
- Click seller → **"Choose & Sell" confirmation dialog:**
  - AlertDialog with seller details
  - "Cancel" / "Choose & Sell" buttons
  - On confirm: triggers `onBuyerSelected` callback

### 5.6 Dedicated Chat View (`/admin/chat/:id`)

**Component:** `src/pages/admin/AdminChatView.tsx` (590 lines)

A fallback chat view accessible via direct URL or search results. Contains the same features as the Messages page chat panel but as a standalone page:

- Back button to return to messages
- Full chat with escalation, group chat, identity toggle, reassignment
- **Order Wizard Modal** (Dialog-based instead of embedded)
- Right sidebar with order list (expandable entries with inline details)
- Payment flow with bank selection and confirmation
- Status badges: Processing, Completed, Failed, Settled, Trading, Pending

### 5.7 Customer Management (`/admin/customers`)

**Component:** `src/pages/admin/AdminCustomers.tsx`

- Header: "Customers" with Users icon and total count badge
- Search by alias or tag
- **Full data table** with columns:
  - Alias (monospace font)
  - Status (Consulting/Trading/Pending) — color-coded badges:
    - Consulting = amber
    - Trading = emerald
    - Pending = blue
  - **Channel** — badge showing whether the customer is on **WhatsApp** (emerald) or **In-app / TRTC** (primary)
  - Tags (VIP, Repeat, New, Priority badges)
  - **VIP** — amber Crown badge with a toggle action allowing the administrator to **set or cancel** a customer's VIP status. Changes are confirmed via a dialog and persisted in `src/lib/vipCustomers.ts` (sessionStorage, prototype). A **VIP filter** narrows the table to VIP customers only. VIP status drives VIP pricing (see §5.8 / §5.12) and the VIP badge on the Messages page.
  - Good Rate (percentage)
  - Total Value (₦ amount)
  - Last Active (relative time)
  - Total Orders (random 1-20 for mock)
  - Joined Date
  - Actions: Eye icon → opens profile modal
- **Profile Modal (Dialog):**
  - Customer alias prominently displayed
  - **Active channel** row + **WhatsApp number** (when set) rendered as a click-to-chat `wa.me` link
  - Status badge
  - All metrics: Good Rate, Total Value, Total Orders, Joined Date, Last Active
  - Tags list
  - Last message preview
  - Wallet tab with balance, credits, withdrawals, transactions
  - Close button

### 5.8 Card Rates (`/admin/card-rates`)

**Component:** `src/pages/admin/AdminCardRates.tsx`

- Header: "Card Rates" with CreditCard icon, current Naira Rate and Price Control display
- **Two independent search boxes:** Card Type search and Currency search (filter independently)
- Refresh button
- "Auto-refresh every 60s" indicator
- **"Price Push" button** (Super Admin and Team Lead only) — broadcasts current popular card prices (Apple, Steam, Razer Gold) to all platform customers
- **Rate calculation formula:**
  - Sell Rate = Current Naira Rate × Buy Rate
  - Buy Rate = Sell Rate × Current Price Control
- **Format filter chips** — "All Formats", "Physical", "E-Code" with per-chip record counts
- **Data table** columns:
  - Card Type
  - Denomination — full `denominationSpec` rendered as list, range, multiples, or "Any denomination"
  - Format — badge: "E-Code" (primary pill) or "Physical" (muted pill)
  - Currency
  - Points Price (Coins icon) — derived from the **Normal Price Control**
  - **VIP Points Price** (Coins icon) — same formula using the **VIP Price Control**; shown for every rate row
  - Last Updated

### 5.9 Volume Ranking (`/admin/ranking`)

**Component:** `src/pages/admin/AdminRanking.tsx`  
**Access:** Super Admin, Team Lead, Agent (Finance excluded)

Admin view of the trading volume ranking system.

- Header: "Trading Volume Ranking" with active period date range
- **Bi-weekly period selector:** Select dropdown listing all H1 (1st–15th) and H2 (16th–end) periods for 2026 (24 entries) — defaults to current period
- **Date/Time range filters:** Optional From/To `DateTimePicker`s for additional ad-hoc filtering of leaderboard entries
- **CSV Export button** (Download icon) — exports the currently filtered leaderboard (Rank, Alias, Volume, Reward ₦) for the active period
- **Two-panel layout (1:2 grid on desktop):**

#### Reward Tiers Panel
- Lists all 6 reward tiers with threshold and reward amounts (sourced from `rankingMock.rankingTiers`)
- Format: "≥ 2,000,000" → "₦10,000"

#### Leaderboard Panel
- **Alias search:** Filter leaderboard by alias (case-insensitive)
- User count display: "Leaderboard (N users)"
- **Table columns:** Rank (with medal icons for top 3), Alias (monospace), Volume, Reward
- Scrollable with sticky header (max 500px height)
- Medal icons: Trophy (gold) for #1, Medal (silver) for #2, Award (bronze) for #3

### 5.10 Rewards Management (`/admin/rewards`)

**Component:** `src/pages/admin/AdminRewards.tsx`  
**Access:** Super Admin, Team Lead, Agent (Finance excluded)

Admin view of all rewards distributed to customers. Ranking rewards require **manual distribution by Super Admin only**; referral rewards are automated.

#### Summary Cards (3-column grid)
- **Total Rewards** — accent color, sum of all rewards
- **Ranking Rewards** — success color, sum of ranking-type rewards
- **Referral Rewards** — warning color, sum of referral-type rewards

#### Ranking Reward Distribution (Super Admin only)
- **"Distribute Ranking Rewards" button** — visible only to Super Admin
- Requires selecting a bi-weekly period (H1: 1st–15th, H2: 16th–end of month)
- **Pre-distribution checks:**
  - All orders in the selected period must be closed/settled
  - If open orders exist, distribution is blocked and pending orders are displayed in a table
  - Already-distributed periods cannot be re-distributed
- On successful distribution: ranking rewards are generated based on the leaderboard for that period and added to the rewards table

#### Filters
- **Alias search:** Filter by customer alias (case-insensitive)
- **Type filter:** Select dropdown — All Types, Ranking, Referral
- **Date/Time range:** From and To date-time pickers for filtering reward records by date

#### Rewards Table
- **Columns:** ID, Alias, Type (badge: ranking=success, referral=warning), Description, Amount (success green), Date, Time
- Mock reward records covering referral types (ranking records added via distribution)
- Empty state: "No rewards found"

### 5.11 Orders (`/admin/orders`)

**Component:** `src/pages/admin/AdminOrders.tsx`

- Header: "Orders" with FileText icon
- Search by order ID or customer alias
- **Data table** columns:
  - **Alias** (first column — customer identifier)
  - Card Number
  - **Source** — `In-App` (primary) or `WhatsApp` (emerald) badge
  - **Transfer** — transfer status badge: `Pending` (amber), `Processing` (blue), `Transferred` (emerald), `Failed` (rose), `Not Transferred` (muted)
  - Points price
  - Card Rate
  - Points rate
  - Amount ($)
  - Status — order status badges
  - Created (timestamp)
- **Expanded details** include Naira Rate alongside other order fields
- **CSV export** includes Source and Transfer Status columns

### 5.12 Naira Rate (`/admin/naira-rate`)

**Component:** `src/pages/admin/AdminNairaRate.tsx`  
**Access:** Super Admin, Team Lead

- **Current Rate Display:** ₦289 prominently shown with system denomination and price control percentage
- **Update Form (3 editable fields):**
  - New Rate input (NGN per CNY) — **validated between 99–299**
  - New Denomination input
  - **Normal Price Control (%)** — **validated between 1.00%–100.00%** (applies to standard customers)
  - **VIP Price Control (%)** — separate control applied to customers flagged as VIP; typically set higher than the normal control (e.g. Normal 97.00 / VIP 98.00)
  - Reason for change text input
- **Broadcasting:** On save, rate is broadcast to all active sessions with real-time status indicator (Broadcasting → All sessions updated)
- **Warning:** "These values will be broadcast to all active sessions and the Customer App immediately. All new orders will use these values."
- **Rate History Table:**
  - Timestamp
  - Old Rate → New Rate — the history now also records **Price Control** and **VIP Price Control** transitions, each as its own row with the changed field named
  - Changed By (admin name)
  - Reason

### 5.13 User Management (`/admin/users`)

**Component:** `src/pages/admin/AdminUsers.tsx`  
**Access:** Super Admin only

#### Header
- Title: "User Management" with subtitle "Manage roles and permissions"
- **Add User** button (accent, top-right) opens the create modal
- Search input (filters by name or email, case-insensitive)

#### Users Table
Columns: User (avatar + name) · Email · Role · PIN · Status · Last Login · Actions (kebab)

- **Role badge** — color-coded: Super Admin (accent), Team Lead (warning), Agent (primary), Finance (success)
- **PIN column** — shows "Set" (success pill with check) when a 6-digit Transaction PIN exists for the user's role, otherwise "Not set"
- **Status** — `active` (green dot), `offline` (muted dot), `suspended` (destructive pill)
- **Last Login** — relative time, or `"Pending password setup"` for newly-created users until they complete the email flow

#### Row Actions (kebab menu)
1. **Edit** — opens the edit modal pre-filled with the user's details
2. **Resend Password Email** (`Send` icon) — issues a fresh invite token, invalidates any prior pending invite for that user, and opens the simulated email preview
3. **Create / Update PIN** (`Lock` icon) — opens the 6-digit Transaction PIN modal
4. **Suspend / Reactivate** — toggles `suspended` ↔ `active`
5. **Delete** (destructive) — removes the user after confirmation

#### Add / Edit User Modal
- Fields: **Name**, **Email** (type=email), **Role** (Super Admin / Team Lead / Agent / Finance)
- **Permissions** checklist — auto-renders the permissions tied to the selected role (see matrix below); checkboxes default to enabled
- **Create User** triggers the **password setup email flow** (see below); editing an existing user does NOT re-issue an invite
- New users are inserted with `status: "active"` and `lastLogin: "Pending password setup"`

#### Password Setup Email Flow (v5.3)
On user creation (or "Resend Password Email"):
1. A unique token is generated: `inv_{base36-timestamp}_{random8}`
2. Any pre-existing pending invite for that user is invalidated
3. The new invite is appended to `sessionStorage["cc_password_invites"]` with `{ token, userId, name, email, role, createdAt, used? }`
4. A simulated email preview modal opens showing:
   - "Password Email Sent" / "Password Email Resent" header
   - The deep link `…/admin/set-password?token={token}` with **Copy** and **Open** actions
5. A toast confirms `Password setup email sent to {email}` (or "resent")

The link routes to **`/admin/set-password`** (`AdminSetPassword.tsx`), which:
- Validates the token against `cc_password_invites`; renders distinct error states for **invalid/expired** and **already used** tokens
- Displays the user's name, email, and role chip
- Requires a password ≥ 8 characters with confirm-match
- Renders a 4-segment **strength meter** (Too weak → Weak → Fair → Good → Strong) based on length, uppercase, digit, and symbol checks
- On submit: marks the invite `used: true`, persists the password to `sessionStorage["cc_password_{email}"]`, and shows a success state with a **Continue to Login** button routing to `/admin/login`

#### Transaction PIN Modal
- 6-digit numeric input with show/hide toggle for both fields
- Confirm-match validation; rejects non-digits and length ≠ 6
- PIN persisted to `localStorage["adminPin_{role}"]` (role-scoped, used by sensitive operations elsewhere in the admin panel)
- Toast confirms create vs. update based on prior existence

#### Suspend / Delete Confirmations
- Both render a confirmation dialog with destructive styling for delete
- Suspend toggles between `Suspend` and `Reactivate` based on current status

#### Permissions Matrix
| Role | Permissions |
|------|-------------|
| **Super Admin** | View All Chats, Manage Customers, Manage Card Rates, Process Orders, Platform Wallet, Set Naira Rate, Manage Users, Team Dashboard, IP & Country Restrictions, Sensitive Words, API Config, SMS Broadcast, Volume Ranking, Rewards, Customer Guide, Admin Guide, Team Chat, Manage Transaction PINs |
| **Team Lead** | View Team Chats, Manage Customers, Manage Card Rates, Process Orders, Set Naira Rate, Team Dashboard, Volume Ranking, Rewards, Customer Guide, Admin Guide, Team Chat |
| **Agent** | View Assigned Chats, View Customers, View Card Rates, Process Orders, Volume Ranking, Rewards, Customer Guide, Admin Guide, Team Chat |
| **Finance** | View Orders (Read-only), Platform Wallet, Set Naira Rate, Team Chat |

#### Persistence Keys
- `cc_password_invites` (sessionStorage) — list of pending/used password invites
- `cc_password_{email}` (sessionStorage) — simulated stored password from the setup flow
- `adminPin_{role}` (localStorage) — 6-digit Transaction PIN per role

### 5.14 Team Dashboard (`/admin/team`)

**Component:** `src/pages/admin/AdminTeam.tsx`  
**Access:** Super Admin, Team Lead

#### Stats Grid (4 cards)
- **Active Chats** — current open conversations (with delta vs prior period)
- **Online Agents** — fraction of online vs total agents (e.g. `3/4`)
- **Orders Today** — today's order count with delta
- **Avg Response** — average first-response time across agents (with delta)

#### Agent Performance Table
- Columns: **Agent**, Active Chats, Orders, Settled (success color), Pending (warning color), Avg Time
- Hover-highlighted rows; muted header band

#### Active Escalations Panel
- Lists chats currently escalated to the viewing user
- Each row shows requesting agent → recipient, customer alias, brief reason, and an "Active" status pill

### 5.14b Team Chat (`/admin/team-chat`)

**Component:** `src/pages/admin/AdminTeamChat.tsx`  
**Access:** All admin roles

Internal collaboration workspace for staff. See `mem://features/admin-panel/collaboration` for full role-color and unread-badge specifications. Provides direct messages, role-colored bubbles, automated system notifications, and persistent message history (mock).

### 5.15 IP & Country Restrictions (`/admin/ip-restrictions`)

**Component:** `src/pages/admin/AdminIpRestrictions.tsx`  
**Access:** Super Admin only

Two-section management page:

#### Country Rules
- Country name and code display
- Mode: Allow / Block (badge)
- Enabled toggle (Switch component)
- Add new country rule form
- Delete with confirmation

#### IP Address Rules
- CIDR notation input (e.g., `192.168.1.0/24`)
- Descriptive label
- Mode: Allow / Block
- Enabled toggle
- Add/delete with confirmation

#### Audit Log
- Tracks all rule changes with:
  - Timestamp
  - Admin identity
  - Action performed
- Toast notifications for all actions

### 5.16 Sensitive Words Filter (`/admin/sensitive-words`)

**Component:** `src/pages/admin/AdminSensitiveWords.tsx`  
**Access:** Super Admin only

#### Word Categories (color-coded)
- **Profanity** — destructive (red) color coding
- **Competitor** — warning (amber) color coding
- **PII Pattern** — primary (green) color coding

#### Detection Modes
- **Exact** — whole word match only
- **Partial** — substring match

#### Management Features
- Add new words: word input, category dropdown, detection mode selector
- **Inline editing** (pencil icon) — edit word text in place
- **Delete** (trash icon) — remove individual words
- **Search bar** — filter words by text
- **Category filter** — filter by profanity/competitor/PII
- **Bulk import** — Upload `.txt` file (one word per line) via Upload button
- Toast notifications for all CRUD operations

#### Masking Behavior (Specification)
- Agents and Team Leads see asterisks (e.g., "f***")
- Super Admins see original text
- (Not enforced in prototype — specification only)

### 5.17 API Config (`/admin/api-config`)

**Component:** `src/pages/admin/AdminApiConfig.tsx`  
**Access:** Super Admin only

- Merchant API endpoint configuration
- Webhook callback URL settings
- Connection testing functionality

#### Customer Introduction Message (v6.12)
- **Switch — "Send introduction message to customers"** (ON by default) enables or disables the customer introduction message; state persisted via `cc_customer_introduction_message_enabled` in sessionStorage.
- **Message textarea** (`cc_customer_introduction_message`) holds the copy and is saved with **Save Message**; it becomes read-only while the switch is off, with a note explaining editing is paused.
- The saved text is retained while disabled and restored when the switch is turned back on; the setting survives navigation within the session.
- Prototype only: toggling stores the preference and does not automatically send anything to customers.

#### Maintenance Banner (v6.14)
- **Banner message** textarea (max 200 characters, live character count) with **Save Banner**, enabled only when the text has changed.
- The saved message renders at the top of **every admin page** as a slim amber strip with a megaphone icon, the message and a dismiss button; dismissal is remembered for the current browser session (`cardchat_admin_announcement_dismissed`).
- **Show on** page selection no longer exists — the banner is admin-panel only, and the public website no longer displays it.
- An empty message hides the banner. Copy is stored in `cardchat_maintenance_banner` (sessionStorage) and applies immediately to open admin pages.

#### Withdrawal Kill Switch (v5.2)

A dedicated card at the top of the page lets Super Admins globally disable all customer withdrawal requests:
- **Toggle switch** — flips `cc_withdrawals_disabled` flag (sessionStorage in prototype; backend config in production)
- **Destructive alert banner** appears when the switch is ON
- **User-facing message** — editable textarea (`cc_withdrawals_reason`) shown to customers when they attempt to withdraw while disabled. Default copy: *"Withdrawals are temporarily paused for system maintenance. Please try again later."*
- **Save Message** button persists the copy without toggling the switch
- Existing balances remain intact; only new withdrawal requests are blocked
- Toast confirms each state change

### 5.18 Platform Wallet (`/admin/wallets`)

**Component:** `src/pages/admin/AdminWallets.tsx`  
**Access:** Super Admin, Finance

A ledger-style view of all platform wallet transactions used to auto-credit customer wallets on successful orders.

#### Summary Row (5-column grid, v5.2)
A single row combines internal balances with third-party provider balances:
- **Platform Balance** — accent color, deposits minus disbursements
- **Total Deposits** — success color, sum of all deposits
- **Total Disbursements** — warning color, sum of all disbursements
- **PalmPay 1** widget — masked account (****8821), available balance, ● Connected status, last sync timestamp, refresh icon button
- **PalmPay 2** widget — masked account (****4477), available balance, ● Connected status, last sync timestamp, refresh icon button

The PalmPay widgets represent live balances pulled from the third-party payment provider used to fund customer disbursements. Refresh button triggers a re-sync (mocked toast in prototype).

#### Payment Channel Selector (v6.1)
A **Payment Channel** widget sits alongside the summary cards and defines the *single active payout rail* for the whole platform:
- Dropdown: **PalmPay 1 / PalmPay 2 / PalmPay 3 / PalmPay 4** with an inline **Save** button (dropdown and button on one row)
- Selection is persisted by `src/lib/paymentChannel.ts` (sessionStorage key `cardchat_payment_channel`, default `PalmPay 1`) and broadcast app-wide via a custom event, so every open admin screen updates without a reload
- Saving confirms with a toast stating that all withdrawals and transfers will be routed through the chosen channel
- **Global effect:** the active channel is the channel used by **every withdrawal disbursement and every transfer** across the admin panel — see 5.18b, 5.18c and the in-chat Transfer pop-up

#### Filters
- **Search:** Free-text search across Transfer ID, Order ID, description, remark
- **Type filter:** All Types / Deposits / Disbursements
- **Customer filter:** Dropdown of unique customer aliases
- **Date range:** From/To date-time pickers
- **Clear All:** Resets all filters
- **Record count:** Displays filtered count

#### Transaction Table
- **Columns:** Transfer ID, Order ID, Customer (avatar + alias), Type (deposit with green ArrowDownLeft / disbursement with amber ArrowUpRight), Description, Naira Rate (₦), Amount (₦, color-coded +/-), Date · Time, Remark
- Each record includes: unique PW ID, transfer ID, optional order ID, optional customer alias, naira rate at time of transaction

#### Add Money Modal
- Amount input (₦) with comma-stripped validation
- Description (optional)
- Remark (optional)
- Creates a new deposit record with current timestamp and system naira rate

#### CSV Export
- Exports filtered records with all columns including Naira Rate
- Filename: `platform-wallet-YYYY-MM-DD.csv`

### 5.18b Customer Withdrawals (`/admin/withdrawals`)

**Component:** `src/pages/admin/AdminWithdrawals.tsx`  
**Access:** Super Admin, Team Lead, Finance

A consolidated ledger of all customer withdrawal requests across the platform, derived from customer wallet data.

#### Summary Widgets (4-column grid)
- **Total Requests** — count of records in the current filtered view
- **Total Volume** — sum of all filtered amounts
- **Pending** — sum of pending withdrawal amounts (warning tone)
- **Approved** — sum of approved withdrawal amounts (success tone)

#### Filters
- **Request ID search:** dedicated input matching `id` and `reference`
- **Customer search:** dedicated input matching `alias` and `accountName`
- **Status filter:** All / Pending / Processing / Approved / Rejected
- **Channel filter:** All / PalmPay 1 / PalmPay 2 / PalmPay 3 / PalmPay 4 / Manual
- **Points range:** Min/Max numeric inputs

#### Withdrawals Table
- **Columns:** Request ID (monospace), Customer (avatar + alias), Amount (Points with Coins icon, right-aligned), Bank (name + masked account number), Channel (outline badge), Status (colored pill: Pending=amber, Processing=blue, Approved=emerald, Rejected=rose), Requested (timestamp), Actions (View button)
- **Empty state:** "No withdrawal requests match your filters"

#### Details Dialog
- Triggered by the "View" row action
- Shows: Customer, Amount, Bank, Account Number, Account Name, Channel, Reference, Requested time, Status
- **Approve / Reject actions** (Super Admin and Finance only) — shown only when the selected withdrawal status is `pending`
- **Active channel routing (v6.1):** the page header shows an **"Active channel: {PalmPay N}"** badge. Any status change away from `pending` stamps the record's Channel with the active payment channel selected on `/admin/wallets`, and the confirmation toast names the channel used.

#### CSV Export
- Exports filtered records with all columns
- Filename: `withdrawals-{timestamp}.csv`

### 5.18c Customer Transfers (`/admin/transfers`)

**Component:** `src/pages/admin/AdminTransfers.tsx`  
**Access:** Super Admin, Team Lead, Finance

A consolidated ledger of all transfers initiated from the in-chat **Transfer pop-up** on the Messages page. Structurally mirrors the Withdrawals page but scoped to chat-initiated disbursements to customers.

#### Summary Widgets
- Total Transfers (count), Total Volume (Points), Pending (warning tone), Successful (success tone)

#### Filters
- Free-text search (alias, transfer ID, **order ID**, bank, account, reference)
- Status: All / Pending / Processing / Successful / Failed
- Channel: All / PalmPay 1 / PalmPay 2 / PalmPay 3 / PalmPay 4 / Manual
- Bank filter + Min/Max Points range

#### Table
- Columns: Transfer ID, **Order ID**, Customer, Amount (Points/Coins icon), **Current Balance (Points)**, Bank + masked account, Channel, Status, Requested, Actions
- **Totals row (v6.3):** a sticky footer row totals **Amount** and **Current Balance**, recomputed whenever filters/search change. Current Balance is summed once per unique customer in the filtered set to avoid double counting.
- Status pills: Pending=amber, Processing=blue, Successful=emerald, Failed=rose
- Row "View" opens a Transfer Details dialog
- **Active channel routing (v6.1):** the page header shows an **"Active channel: {PalmPay N}"** badge; new transfers are executed on that channel and the Channel filter lists all four PalmPay rails plus Manual.

#### Details Dialog
- Shows: Customer, **Order ID**, Amount (Points), **Current Balance (Points)**, Bank, Account Number, Account Name, Channel, Reference, Requested, Status

#### CSV Export
- Exports filtered records; filename `transfers-{timestamp}.csv`
- Includes Order ID and Current Balance columns

#### Related Changes
- **WhatsApp channel customers:** In `/admin/customers`, the transaction ledger relabels "Withdrawal" as "Transfer" when the selected customer's channel is `whatsapp`. Native TRTC customers continue to use "Withdrawal".
- **Points currency:** All admin monetary values across Withdrawals, Transfers, Wallets and the chat Transfer pop-up display as **Points** (Coins icon + integer), replacing the Naira (`₦`) symbol previously used in admin surfaces.

### 5.19 SMS Broadcast (`/admin/broadcast`)

**Component:** `src/pages/admin/AdminBroadcast.tsx`  
**Access:** Super Admin only

- Message composer
- Audience selection
- Send functionality

### 5.19 Admin User Guide (`/admin/guide`)

**Component:** `src/pages/admin/AdminGuide.tsx`

- **15 expandable accordion sections** with numbered step-by-step instructions
- Sections cover every admin feature:
  1. Navigating the Dashboard
  2. Messages & Conversation Management
  3. Escalation & Group Chat
  4. Creating a Trade Order (full wizard walkthrough)
  5. Sales Order (Cardlight) Tab — login, sale creation, seller selection, Choose & Sell
  6. Managing Orders
  7. Customer Management — browsing, search, profile modal, tag prioritization
  8. Card Rates
  9. Naira Rate Management
  10. User Management
  11. Team Dashboard
  12. IP & Country Restrictions — rules, modes, audit log
  13. Sensitive Words Filter — categories, modes, bulk import, CRUD
  14. Role-Based Access Control — full access matrix
  15. Global Search — categorized results
- **Updated content reflects:**
  - Multi-image support (up to 10 per card entry, hover-to-remove)
  - Customer-facing status filtering in chat
  - Responsive fluid panel widths (25% / 35% with min/max)
  - 3-column compact input grid (Rate, Amount, No.)
- Each section tagged with applicable roles (All Roles / Super Admin / Team Lead)
- Pro tips with accent-colored callouts
- Quick-nav buttons for jumping to sections
- Expand All / Collapse All controls

### 5.20 Customer Guide Reference (`/admin/customer-guide`)

**Component:** `src/pages/admin/AdminCustomerGuide.tsx`

- **10 expandable guide sections** written from the agent's perspective
- Helps agents understand and assist customers with:
  1. Getting Started — splash, onboarding, OTP, invite code, alias
  2. Customer Home Screen — modular grid, search, live rates
  3. How Customers Sell Gift Cards — agent tips
  4. Customer Chat Interface — inline image/emoji, visual feedback
  5. Finding Agents — status indicators, search
  6. Beginner's Guide (First Login) — 3-step overlay
  7. Customer Profile (Me Tab) — alias-centric, bank accounts
  8. Customer Payments — payout flow
  9. Customer Safety Tips — agent guidance
  10. App Design & Dark Theme — dark luxury theme, iOS layout, visual feedback

---

## 6. Order State Machine

**File:** `src/lib/orderStateMachine.ts`

A finite state machine governing order lifecycle:

### 6.1 Agent-Side Statuses

```
pending_sale → pending → in_trade → success → pending_payment → payment_completed
                                  ↘ order_cancelled
```

> **WhatsApp-sourced orders:** When a customer is reached via WhatsApp, the order lifecycle is the same, but the platform does **not** maintain a customer wallet. Payouts are recorded as direct transfers against the order instead of wallet credits.

| Status | Label | Next Statuses |
|--------|-------|---------------|
| `pending_sale` | Pending Sale | `pending` |
| `pending` | Pending | `in_trade` |
| `in_trade` | In Trade | `success`, `order_cancelled` |
| `order_cancelled` | Order Cancelled | (terminal) |
| `success` | Success | `pending_payment` |
| `pending_payment` | Pending Payment | `payment_completed` |
| `payment_completed` | Payment Completed | (terminal) |

### 6.2 Customer-Facing Status Mapping

| Agent Status | Customer Sees |
|-------------|---------------|
| `pending_sale`, `pending` | Order Created |
| `in_trade` | Order Processing |
| `order_cancelled` | Failed |
| `success` | Success |
| `pending_payment` | Pending Payment |
| `payment_completed` | Payment Completed |

### 6.3 Conversation Tab Mapping

| Agent Status | Tab |
|-------------|-----|
| No order / `pending_sale` / `pending` / `order_cancelled` / `payment_completed` | Consulting |
| `in_trade` / `pending_payment` / `success` | Trading |

> Pending Payment is no longer a separate tab column — it surfaces as an in-row status indicator within the Trading tab.

### 6.4 Status Persistence

**File:** `src/hooks/useOrderStatus.ts`

- Order statuses are stored per conversation in `localStorage` under key `cardchat_order_statuses`
- Each entry: `{ conversationId, orderId, status, updatedAt }`
- Functions: `createOrder`, `transitionStatus`, `getStatus`, `getOrderId`, `getConversationTab`, `resetAll`
- Transition validation via `canTransition()` — invalid transitions are silently ignored

### 6.5 Status Styling

| Status | Text Color | Background |
|--------|-----------|------------|
| Pending Sale | `text-warning` | `bg-warning/10` |
| Pending | `text-primary` | `bg-primary/10` |
| In Trade | `text-accent` | `bg-accent/10` |
| Order Cancelled | `text-destructive` | `bg-destructive/10` |
| Success | `text-success` | `bg-success/10` |
| Pending Payment | `text-primary` | `bg-primary/10` |
| Payment Completed | `text-success` | `bg-success/10` |

---

## 7. Data Models

**File:** `src/data/mock.ts`

### 7.1 Card Rates
```typescript
{
  id: number;
  cardType: string;                    // "iTunes US", "Amazon UK", etc.
  currency: string;                    // "USD", "GBP"
  cardFormat: "Physical" | "E-Code";
  buyRate: number;                     // Points per $1
  sellRate: number;                    // Points per $1
  lastUpdated: string;                 // "2 min ago"
  denominationSpec: DenominationSpec;  // see below
  remarks: string;                     // Agent-facing note/instruction
}

export type DenominationSpec =
  | { kind: "list"; values: number[] }               // e.g. [10, 25, 50, 100]
  | { kind: "range"; min: number; max: number }      // e.g. 10 – 500
  | { kind: "multiples"; of: number; min?: number; max?: number }  // e.g. multiples of 5
  | { kind: "any" };                                 // unrestricted
```
15 mock entries covering iTunes, Amazon, Steam, Google Play, Vanilla Visa, eBay, Razer Gold, Sephora, Walmart, Nordstrom in USD/GBP. Each card/currency/format combination is a single record with one `denominationSpec`; `expandDenominations(spec)` expands any variant into a concrete picker list, and `formatDenominations(spec, symbol)` renders it for tables and cards.

### 7.2 Conversations
```typescript
{
  id: string;                          // "c1" through "c7"
  alias: string;                       // 6-char alphanumeric (e.g., "A7X3KP")
  lastMessage: string;
  time: string;                        // Relative ("2m", "5m", etc.)
  unread: number;
  status: "consulting" | "trading" | "pending";
  goodRate: number;                    // Customer rating percentage
  totalValue: string;                  // "₦450,000"
  tags: string[];                      // ["VIP", "Repeat", "New", "Priority"]
}
```
7 mock conversations.

### 7.3 Chat Messages
```typescript
{
  id: number;
  sender: "customer" | "agent" | "system";
  senderName?: string;                 // For group chat display
  text: string;
  time: string;
  image?: boolean;                     // Placeholder image message
  isOrder?: boolean;                   // System order message
}
```
6 mock messages in a typical sell-verify-order flow.

### 7.4 Orders

```typescript
{
  id: string;                          // "ORD-20260318-001"
  customer: string;                    // Alias
  cardType: string;
  denomination: string;                // "$100 x2"
  amount: number;
  nairaRate: number;
  unitPrice: number;
  status: "settled" | "trading" | "pending_payment";
  source: "in-app" | "whatsapp";       // Origin channel for the order
  transferStatus: "pending" | "processing" | "successful" | "failed" | "not_transferred";
  created: string;
}
```
3 mock orders.

### 7.5 Completed Orders (from Wizard)
```typescript
{
  orderId: string;
  cards: { cardType: string; denomination: string; unitPrice: string; status: string }[];
  totalPayout: number;
  totalFaceValue: number;
  bank: string;
  bankAccount: string;
  holderName: string;
  transferAmount: string;
  timestamp: string;
  status: "processing" | "completed" | "failed";
}
```

### 7.6 Cardlight Card Entry
```typescript
{
  id: number;
  cardImages: string[];                // Up to 10 image URLs per entry
  cardNo: string;
  cardRate: string;
  cardAmount: string;
}
```

### 7.7 Cardlight Seller Entry
```typescript
{
  id: string;
  seller: string;                      // e.g., "GRTEAM"
  rate: number;                        // e.g., 5.88
  information: string;                 // Pipe-separated details
  transactions: number;                // Historical count
}
```

### 7.8 Other Models

| Model | Fields |
|-------|--------|
| **Bank Accounts** | id, bankName, accountNumber (masked), holderName, verified |
| **Transactions** | id, orderId, amount, status (success/failed), date, bank |
| **Admin Users** | id, name, email, role (super_admin/team_lead/agent), status (active/offline), lastLogin |
| **Naira Rate History** | timestamp, oldRate, newRate, changedBy, reason |
| **Customer Contacts** | id, name, status (online/away/saturated), isAgent, lastSeen — mapped to 3-tier system: online→Available, away/busy→Busy, saturated→Saturated |
| **Card Brands** | name, currencies[] (used in Cardlight cascading selector) |

### 7.9 Wallet Balance
```typescript
// Wallet balance is split into two components:
tradingBalance: number;   // 550,000 — earnings from card trades
rewardsBalance: number;   // 6,200 — earnings from ranking + referral rewards
walletBalance: number;    // tradingBalance + rewardsBalance (computed)
```

### 7.10 System Constants
- `systemNairaRate`: 289 (₦ per CNY)
- `systemDenomination`: 100
- `systemPriceControl`: 85.00 (%)
- Naira rate valid range: 99–299
- Price control valid range: 1.00%–100.00%
- Customer wallet withdrawal minimum: ₦8,000
- Customer wallet withdrawal maximum: ₦790,000
- Cardlight card sources: `["W", "E", "M"]`
- Max cards per order: 15
- Max images per card entry: 10
- Max bank accounts per customer: 5

### 7.11 Persistence Keys

The prototype uses browser storage to simulate backend persistence. All keys are documented here for parity with future backend implementation.

| Key | Storage | Purpose |
|-----|---------|---------|
| `cardchat-theme` | localStorage | Active UI theme (`light` / `dark`) |
| `cardchat_order_statuses` | localStorage | Per-conversation order id + status + updatedAt (state machine) |
| `adminAuth` | sessionStorage | Mock admin login session (role + email) |
| `cardchat_completed_orders` | sessionStorage | Orders created via the Order Wizard / Cardlight panel |
| `cardchat_transfer_completed` | sessionStorage | Set of order IDs whose payment transfer has been confirmed |
| `cardchat_fund_adjustments` | sessionStorage | `FundAdjustment[]` log of customer wallet additions/deductions |

---

## 8. Design System

### 8.1 Color Tokens (HSL)

All colors are defined as HSL values in CSS custom properties (`index.css`) and consumed via Tailwind classes.

#### Light Mode (`:root`)
| Token | HSL Value | Usage |
|-------|----------|-------|
| `--background` | `0 0% 98%` | Page background |
| `--foreground` | `225 20% 12%` | Primary text |
| `--card` | `0 0% 100%` | Card surfaces |
| `--primary` | `160 65% 38%` | Brand green |
| `--accent` | `160 65% 38%` | CTA green (same as primary) |
| `--muted` | `220 14% 95%` | Subdued backgrounds |
| `--destructive` | `0 62% 50%` | Error/danger |
| `--warning` | `38 92% 50%` | Pending/processing |
| `--success` | `160 65% 38%` | Completion states |

#### Dark Mode (`.dark`)
| Token | HSL Value | Usage |
|-------|----------|-------|
| `--background` | `225 20% 7%` | Deep navy/charcoal |
| `--foreground` | `210 20% 92%` | Light text |
| `--card` | `225 20% 10%` | Elevated dark surfaces |
| `--primary` | `160 65% 45%` | Brighter green |
| `--accent` | `160 65% 42%` | CTA green |
| `--muted` | `225 15% 13%` | Dark subdued |
| `--destructive` | `0 62% 45%` | Muted red |

#### Chat-Specific Tokens
| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| `--chat-bubble-self` | `160 40% 92%` | `160 40% 15%` | Customer messages |
| `--chat-bubble-other` | `220 14% 96%` | `225 20% 12%` | Agent messages |
| `--chat-pinned` | `38 60% 95%` | `38 60% 12%` | Pinned order card |

#### Sidebar Tokens (Admin)
| Token | Light | Dark |
|-------|-------|------|
| `--sidebar-background` | `220 14% 96%` | `225 20% 5%` |
| `--sidebar-foreground` | `225 20% 18%` | `210 20% 90%` |
| `--sidebar-primary` | `160 65% 38%` | `160 65% 50%` |

### 8.2 Typography

| Property | Value |
|----------|-------|
| Heading font | `Space Grotesk` (via CSS custom property `--font-heading`) |
| Body font | `Inter` (via CSS custom property `--font-body`) |
| Font class | `.font-heading` for headings, system body for text |
| Sizes used | `text-[9px]`, `text-[10px]`, `text-[11px]`, `text-xs`, `text-sm`, `text-base`, `text-lg`, `text-xl`, `text-2xl`, `text-3xl`, `text-4xl` |

### 8.3 Component Classes (CSS Layer)

Defined in `index.css` `@layer components`:

| Class | Usage |
|-------|-------|
| `.tab-bar-item` | Customer bottom tab items |
| `.tab-bar-item.active` | Active tab (accent color) |
| `.column-header` | Admin column headers |
| `.chat-bubble` | Base chat message bubble |
| `.chat-bubble-self` | Customer's own messages (right-aligned) |
| `.chat-bubble-other` | Incoming messages (left-aligned, bordered) |
| `.pinned-order` | Pinned order notification card |
| `.status-badge` | Inline status pill |
| `.admin-sidebar-item` | Admin sidebar navigation item |
| `.rate-value` | Flash animation for rate updates |

### 8.4 Interactive Feedback

- **Global button feedback:** All `<button>` and `[role="button"]` elements have:
  - `transition-all duration-150` on base state
  - `:active` → `transform: scale(0.96); opacity: 0.85`
- Provides immediate tactile response on tap/click across all interactive elements

### 8.5 Animations

| Animation | Keyframes | Usage |
|-----------|----------|-------|
| `scale-in` | 0→1 scale, 0→1 opacity | Icons, avatars |
| `rate-flash` | accent/15% → transparent bg | Rate value updates |
| `slide-up` | Translate Y + opacity | Bottom sheets, beginner guide |
| `fade-in` | 0→1 opacity | Text content, staggered reveals |

### 8.6 UI Component Library (shadcn/ui)

Components used from shadcn/ui: Accordion, AlertDialog, Avatar, Badge, Button, Card, Checkbox, Collapsible, Command, ContextMenu, Dialog, Drawer, DropdownMenu, Form, HoverCard, Input, InputOTP, Label, Menubar, NavigationMenu, Pagination, Popover, Progress, RadioGroup, ResizablePanels, ScrollArea, Select, Separator, Sheet, Sidebar, Skeleton, Slider, Sonner (toast), Switch, Table, Tabs, Textarea, Toast, Toggle, ToggleGroup, Tooltip.

### 8.7 Border Radius
- Default: `0.75rem` (`--radius`)
- Used variants: `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-full`

---

## 9. File Structure

```
src/
├── App.tsx                           # Root router with all routes
├── main.tsx                          # Entry point
├── index.css                         # Design tokens, theme, custom classes
├── components/
│   ├── admin/
│   │   ├── AdminLayout.tsx           # Admin shell (sidebar + topbar)
│   │   └── OrderWizardModal.tsx      # Cardlight panel + order wizard (642 lines)
│   ├── customer/
│   │   ├── CustomerLayout.tsx        # Customer shell (content + tab bar + guide)
│   │   ├── BeginnerGuide.tsx         # First-login tooltip overlay
│   │   ├── OnboardingSlides.tsx      # Swipeable intro slides
│   │   └── SplashScreen.tsx          # 5-second animated splash
│   ├── ui/                           # shadcn/ui components (40+ files)
│   └── NavLink.tsx                   # Shared navigation link
├── contexts/
│   └── AdminRoleContext.tsx          # RBAC role state (super_admin/team_lead/agent)
├── data/
│   ├── mock.ts                      # All mock data
│   └── rankingMock.ts               # Ranking tiers, users, helpers
├── hooks/
│   ├── use-mobile.tsx                # Mobile viewport detection
│   ├── use-theme.tsx                 # Theme provider + toggle
│   ├── use-toast.ts                  # Toast hook
│   └── useOrderStatus.ts            # Order state machine persistence
├── lib/
│   ├── orderStateMachine.ts          # Order FSM types, transitions, labels, styling
│   └── utils.ts                      # Utility functions (cn, etc.)
├── pages/
│   ├── Index.tsx                     # Landing page (app selector)
│   ├── NotFound.tsx                  # 404 page
│   ├── admin/
│   │   ├── AdminLogin.tsx            # Login page
│   │   ├── AdminMessages.tsx         # Messages (998 lines — main admin page)
│   │   ├── AdminChatView.tsx         # Standalone chat view (590 lines)
│   │   ├── AdminCustomers.tsx        # Customer management
│   │   ├── AdminCardRates.tsx        # Card rates table
│   │   ├── AdminOrders.tsx           # Orders table
│   │   ├── AdminNairaRate.tsx        # Naira rate management
│   │   ├── AdminUsers.tsx            # User management
│   │   ├── AdminTeam.tsx             # Team dashboard
│   │   ├── AdminIpRestrictions.tsx   # IP & country restrictions
│   │   ├── AdminSensitiveWords.tsx   # Sensitive words filter
│   │   ├── AdminApiConfig.tsx        # API configuration
│   │   ├── AdminBroadcast.tsx        # SMS broadcast
│   │   ├── AdminRanking.tsx           # Trading volume ranking (admin)
│   │   ├── AdminRewards.tsx          # Rewards management (admin)
│   │   ├── AdminGuide.tsx            # Admin user guide
│   │   ├── AdminWallets.tsx          # Platform wallet ledger
│   │   ├── AdminWithdrawals.tsx      # Consolidated customer withdrawals
│   │   ├── AdminTransfers.tsx        # Consolidated customer transfers (chat pop-up)
│   │   ├── AdminProfile.tsx          # Admin profile settings
│   │   ├── AdminScreensGallery.tsx   # Interactive screens gallery
│   │   ├── AdminSetPassword.tsx      # Invite link password setup
│   │   └── AdminCustomerGuide.tsx    # Customer guide reference
│   └── customer/
│       ├── CustomerAuth.tsx          # Auth flow (splash → onboarding → auth)
│       ├── CustomerHome.tsx          # Home screen
│       ├── CustomerChat.tsx          # Chat list
│       ├── CustomerChatView.tsx      # Chat view with order tracking
│       ├── CustomerContacts.tsx      # Agent directory
│       ├── CustomerMe.tsx            # Profile (multi-section)
│       ├── CustomerRewards.tsx      # Rewards overview + referral + history
│       ├── CustomerRanking.tsx       # Trading volume ranking (customer)
│       └── CustomerGuide.tsx         # User guide
```

---

## 10. Known Limitations

| Limitation | Detail |
|-----------|--------|
| No backend | All data is mock — no database, no persistence beyond localStorage/sessionStorage |
| No real auth | Login is simulated with hardcoded credentials; session stored in sessionStorage |
| No real-time messaging | No WebSocket or real-time subscriptions |
| No push notifications | Not implemented |
| Simulated verification | Card verification uses random outcomes and delays |
| Simulated transfers | No payment gateway — bank transfers are UI-only |
| Client-side search | Search filters local arrays, not a database |
| Demo role switching | RBAC role switcher is for prototyping — no server-side enforcement |
| No real Cardlight API | Cardlight integration is UI-only |
| No file uploads | Image attachments use placeholders, not real uploads |
| Large page files | `AdminMessages.tsx` (998 lines) and `OrderWizardModal.tsx` (642 lines) should be refactored |
| No real wallet ledger | Platform Wallet uses mock data — no real bank integration or double-entry bookkeeping |
| No order-wallet linking | Fund adjustments reference orders by ID but no backend enforces the relationship |
| No naira rate history per order | Orders store a snapshot naira rate but rate changes are not audited per-order |
| No real CSV export | CSV exports are generated client-side from filtered mock data |
| No audit trail | Fund adjustments, rate changes, and role switches have no server-side audit log |

---

## 11. Future Considerations

1. **Backend Integration:** Lovable Cloud (Supabase) for database, auth, edge functions, storage
2. **Real-time Chat:** WebSocket or Supabase Realtime for live messaging
3. **Card Verification API:** Integration with actual merchant verification services
4. **Cardlight API:** Real integration with Cardlight card selling marketplace
5. **Payment Gateway:** Bank transfer APIs (Paystack, Flutterwave) for automated payouts
6. **Push Notifications:** Real-time trade and transfer notifications
7. **Analytics Dashboard:** Admin dashboards with real metrics (Recharts already installed)
8. **File Upload/Storage:** Real image upload for card photos with cloud storage
9. **Audit Logging:** Server-side audit trail for all admin actions
10. **Customer KYC:** Identity verification for regulatory compliance
11. **Multi-language (i18n):** Internationalization support
12. **Beginner Guide Persistence:** Store guide state in database per user
13. **IP Geolocation:** Real GeoIP integration for country-based access control
14. **Content Moderation:** Server-side sensitive word filtering in real-time
15. **Component Refactoring:** Break down large files (AdminMessages, OrderWizardModal, CustomerMe) into smaller components

---

## 12. Full Changelog

### v6.9 → v6.10 — October 28, 2026

| Change | Description |
|--------|-------------|
| **Withdrawal Filter Parity** | Withdrawals uses the same two-row filters as Transfers, retaining Request ID terminology. LightChat ID matches an order linked to the customer alias. Search/Enter applies staged filters; Clear restores all results. Date range, account, reference, dropdown and Points filters combine, with summaries, totals and CSV following applied results. |

### v6.8 → v6.9 — October 28, 2026

Transfers screen filters reorganised into a two-row, search-on-demand layout:

| Change | Description |
|--------|-------------|
| **Two-Row Filter Layout** | `/admin/transfers` replaces the single search box with dedicated inputs. Row 1: **Transfer ID**, **Customer alias**, **LightChat ID** (matches the linked order ID), status, channel and bank dropdowns, **Min pts** / **Max pts**. Row 2: **From date & time** → **To date & time** range pickers, **Bank Account**, **Payment Reference**, a green **Search** button (Enter also applies) and a **Clear** button that resets every field. |
| **Search-on-Demand** | Filters no longer apply live — typing stages the values and the table updates only on Search/Enter; Clear restores the full list. Summary cards and the totals row follow the applied filters. |
| **Date Range Filter** | The from/to pickers compare against each transfer's Requested timestamp (`dd/mm/yyyy · hh:mm AM/PM`) via the pure `withinDateRange` helper; unparseable timestamps are kept so records never vanish. Unit tests cover the parser and range matching. |

### v6.7 → v6.8 — October 28, 2026

Bank account number filter added to both transfer ledgers:

| Change | Description |
|--------|-------------|
| **Bank Account Number Filter** | `/admin/withdrawals` and `/admin/transfers` add a **Bank account no.** input to the filter row (font-mono, numeric keyboard on mobile). Matching strips spaces and dashes and compares **digits only** against the stored account number, so any part of the number works. It stacks with status, channel, bank, reference and amount filters; an unmatched number shows the existing "no match" empty state, and the summary cards and totals row stay filter-aware. |

### v6.6 → v6.7 — October 23, 2026

Transfer Records bank account selector shows full account details and populates the form:

| Change | Description |
|--------|-------------|
| **Transaction Reference Filter** | `/admin/withdrawals` and `/admin/transfers` add a dedicated **Reference no.** input to the filter row plus a **Reference** column in the table (font-mono). The filter matches by substring, case-insensitive; reference stays in search, details dialog and CSV export. |
| **Bank Account Options** | The Transfer Records dropdown in the Process Transfer modal now lists one option per **bank account** (not per bank) found in the customer's records. Each option shows bank, 10-digit account number, **holder name in full (unmasked)**, transfer count, total Points and last transfer date; the closed selector shows the chosen bank plus `account · holder name`, or `All bank accounts (n)` with an "n accounts on file" hint. Masking still applies everywhere else (recipient field, selected-account strip, records table, ledgers). |
| **Populate Form on Select** | Choosing an account loads it straight into the transfer form — Bank Name, Bank Account Number and a verified (masked) Recipient Name — with a "Bank details loaded into the transfer form" toast. Saved Beneficiary chips keep the same behavior. |
| **Selected Account Strip** | While an account is selected, a strip under the header repeats bank · account, masked holder, WhatsApp nickname, transfer count, total Points and last transfer, plus **Show all** to clear the filter. The records table is scoped to the selected account and its empty state names it. |
| **Bank Name Normalisation** | Bank strings coming from transfer records are canonicalised (`normalizeBankName`) onto the standard bank list so a loaded bank always appears in the Bank Name dropdown; a record whose bank is missing from the list is added to it for the session. `Moniepoint Microfinance Bank` joins the list and the `moniepoint` alias now resolves to itself instead of OPay. |


Proactive agent tooling from the CardChat Proactive Features PRD — four feature groups:

| Change | Description |
|--------|-------------|
| **Quick Reply Templates** | New `/admin/quick-replies` page (`AdminQuickReplies.tsx`, super_admin only) backed by `src/lib/quickReplies.ts`: template CRUD with name, shortcut, category (Greeting, Card Request, Verification, Rate Quote, Payout, Follow-Up, Custom), language, and message body with variable support (`{alias}`, `{agent_name}`, `{card_type}`, `{rate}`, `{amount}`, `{total_release}`, `{bank_name}`). Includes a usage analytics tab (per-template, per-agent, per-category, 14-day trend). In both App Messages and WhatsApp chats, agents can open a quick-reply sidebar panel (⚡ button in the composer, grouped accordion by category) or type `/` in the composer to get a slash-command dropdown filtered by shortcut/name; inserting a template resolves variables against the current conversation context and records a usage event. |
| **Auto Rate Quotation** | New `src/lib/rateQuote.ts`: customer messages are scanned for an active card type (including abbreviations like "itunes" → "iTunes US", and base names without country suffixes) plus a USD amount. A "Rate Quote detected" card renders above the composer with an editable amount, Physical/E-Code format selector, live rate (Pts/$), and computed Total Release. "Send Quote to Customer" sends a formatted quote message and **locks the rate for 15 minutes** (per conversation, localStorage-persisted). When the customer replies with an acceptance ("ok", "deal", "accept", …) while the lock is active, a "Quote accepted → Pre-fill Sales Order" chip appears; clicking it opens the Cardlight Sales Order wizard with card type, amount, and locked rate pre-filled and marked with a "Locked from quote" badge. Expired locks are ignored. |
| **Inactivity Follow-Up** | New `/admin/settings` page (`AdminSettings.tsx`) with an Inactivity Follow-Up card: enable toggle, warning threshold (min), auto-reminder threshold (min), editable reminder message, max reminders per conversation, active-hours-only flag, and recovery stats. In the messages screens (`src/lib/inactivity.ts` store): conversations silent past the warning threshold show an amber "X min silent" indicator in the list and an "inactive" badge in the header; past the reminder threshold an auto-reminder bubble is simulated (recorded once per conversation); the header three-dot "Conversation actions" menu offers Pause/Resume inactivity timer per conversation. |
| **Trading Analytics** | New `/admin/analytics/trading` page (`AdminTradingAnalytics.tsx`, data from `src/data/tradingAnalyticsMock.ts`, super_admin only) with period (Today / 7d / 30d / Quarter), channel, and agent filters across four tabs: Overview (volume stat cards, daily/weekly volume-over-time chart vs previous period, volume by card type bars), Peak Hours (day × hour heatmap), Customers (growing/declining cohorts, new vs returning), and Card Types (rank shifts between periods). |
| **New Menu Entries** | Sidebar gains **Quick Replies** (after Card Rates), **Trading Analytics** (after Event Tracking), and **Settings** (after Trading Analytics) — all super_admin only. Routes: `/admin/quick-replies`, `/admin/analytics/trading`, `/admin/settings`. |

### v6.3 → v6.4 — September 2, 2026

| Change | Description |
|--------|-------------|
| **Unranked & Empty-Period Ranking** | Ranking logic in `src/data/rankingMock.ts` now filters out users with TTV = 0 — they are **unranked** and excluded from the leaderboard entirely. Ties are broken by a `reachedAt` timestamp (earlier volume wins). The customer ranking page shows an "Unranked · complete your first order to enter the ranking" state when TTV = 0, and an empty-state card ("No trades yet this period — be the first to claim rank #1") when the whole leaderboard is empty. Applied to both `/customer/ranking` and `/admin/rewards`. |
| **Ranking Scenario Simulator** | New `src/data/rankingScenarios.ts` with a shared scenario dropdown (Live, Empty period, Unranked user, Single first order, Top 3, Outside top 20, Tie-break) added to both the customer ranking page and `/admin/rewards` so all ranking edge cases can be previewed in the prototype. |
| **Agent Performance Table Redesign** | The "Agent Performance" section on `/admin/team` was rebuilt per the reference CSV: metrics for average/first response time, delayed replies, missing replies (with drill-down), and total users handled, plus period filters and CSV export. |
| **Team Dashboard Role Restriction** | `/admin/team` is now guarded to **Super Admin** and **Team Lead** roles only; other roles no longer see the dashboard. |
| **MAC Address Field (User Management)** | `/admin/users` profiles include a validated **MAC Address** field, displayed as a table column and included in search. Registrations persist to `localStorage` keyed by email so they survive reloads. |
| **MAC Address Login Verification** | The admin login screen verifies the device's (simulated) MAC against the account's registered MAC. On mismatch a clear **"Device not registered"** error is shown, with a demo box listing registered MACs for testing. |
| **MAC Format** | The MAC format is lowercase hyphen-separated: `aa-bb-cc-dd-ee-ff`. Applied to validation, sanitization, mock data, the simulated MAC generator, and all placeholders/hints. |
| **Device Self-Registration Recovery** | To break the lockout loop (can't log in to register a MAC), the "Device not registered" error panel includes a **"Register this device for the account (prototype recovery)"** link that binds the current device's MAC to the account — only after a valid email + correct password, so it cannot bypass credential checks. |

### v6.2 → v6.3 — August 24, 2026

| Change | Description |
|--------|-------------|
| **Receipt as an Image** | The transaction receipt is now sent as a genuine PNG **image bubble** via the new `src/components/admin/TransferReceiptImage.tsx` (off-screen render + `html-to-image` rasterization, 2× pixel ratio, download button, click-to-zoom dialog, skeleton while generating, DOM-card fallback). Applies to 1:1 WhatsApp threads and groups (`WhatsAppGroupView.tsx`). |
| **Receipt Layout Fixes** | `TransferReceiptCard.tsx` uses `whitespace-nowrap` on every label/value and a fixed 340px capture width, fixing the collapsed-blob output and the truncated "Transfer to ba…" header. |
| **Table Totals Rows** | `/admin/orders`, `/admin/wallets`, `/admin/withdrawals` and `/admin/transfers` render a totals row at the bottom of their tables summing amount-related columns only. Totals are filter-aware and recompute with search/status/date filters. |
| **Orders Amount Total Removed** | The USD **Amount** total was removed from the `/admin/orders` footer; remaining Points-based totals stay. |
| **Transfers Current Balance** | `/admin/transfers` adds a **Current Balance** column (from `customerWallets`), included in the details dialog, CSV export, and the totals row (summed per unique customer in the filtered set). |
| **Searchable Customer Filter** | The "All Customers" dropdown on `/admin/wallets` is now a searchable combobox (shadcn `Popover` + `Command`) so an agent can type an alias; restyled to the standard Command surface after an initial transparent/misaligned variant. |
| **Group Wallet Lookup Fix** | In WhatsApp groups the Process Transfer modal read the wallet from the group conversation object and showed a 0 balance. Wallet lookups now fall back to the alias-selected customer. |
| **Rounding Consistency** | Wallet credits and balance comparisons are wrapped in `Math.round()`, removing the false "Transfer amount exceeds available wallet balance" error caused by decimal drift. |
| **Order List Scroll** | The Cardlight Order List table in `OrderWizardModal.tsx` gained `overflow-x-auto` with a minimum width so columns are no longer clipped inside the modal. |

### v6.1 → v6.2 — August 14, 2026

| Change | Description |
|--------|-------------|
| **Transfer Receipt in Chat** | On a successful transfer, a **Transaction Details** receipt card (`src/components/admin/TransferReceiptCard.tsx`) is posted into the customer's chat thread: transfer-to-bank header, amount, fee, Success status, bank name, account number, account name, balance, and transaction number. The "Paid with" field is intentionally excluded. Specced in §5.4 "Transaction Receipt". |
| **WhatsApp Group Colour Coding** | WhatsApp **group** conversations use a violet accent (avatar, badges, active sidebar state) so they are visually distinct from emerald 1:1 WhatsApp threads. |
| **WhatsApp Nickname Display** | The customer's WhatsApp nickname (`waNickname`) is displayed as `~Nickname` next to the system alias in the conversation list and chat header. |
| **Secondary Alias (Alias 2)** | A second 6-char alphanumeric identifier (`alias2`) is shown as a monospace chip next to the nickname for WhatsApp customers. This replaces the previously proposed masked phone-number chip — no phone digits are exposed in the UI. |
| **Drag Image → Sales Order** | Card images in group chats are draggable; dropping one onto the Sales Order panel auto-selects the sending customer's alias in the alias selector. A hint line explains the interaction. |
| **WhatsApp Groups Spec** | New §5.4 subsection "WhatsApp Group Conversations" documents group behaviour: violet accent, participant nicknames + Alias 2 chips, mandatory `CustomerAliasSelector` in the Sales Order tab (post-login), Orders tab, and Process Transfer modal, shared selection via `panelConvo`, Points +/- and Transfer routing, drag-to-Sales-Order, group threads moving to Processing when an active order exists, and Escalate/Reassign remaining App-Messages-only. |

### v6.0 → v6.1 — August 7, 2026

| Change | Description |
|--------|-------------|
| **Global Payment Channel** | The Payment Channel selected on `/admin/wallets` is now the single active payout rail for the entire platform. Introduced `src/lib/paymentChannel.ts` (channel list, get/set, label helper, and a reactive `usePaymentChannel` hook backed by sessionStorage plus a broadcast event). |
| **Withdrawals Use Active Channel** | `/admin/withdrawals` shows an "Active channel: {PalmPay N}" badge; approving/processing/failing a request stamps the record's Channel with the active channel and the toast names it. Channel filter now lists PalmPay 1–4 plus Manual. |
| **Transfers Use Active Channel** | `/admin/transfers` shows the same "Active channel" badge and its Channel filter lists PalmPay 1–4 plus Manual. |
| **In-Chat Transfer Pop-up** | The Process Transfer modal's **Transfer Method** dropdown is replaced by a read-only field bound to the active payment channel, with the hint "Set in Wallets › Payment Channel". Transfer records and chat confirmations quote that channel. |

### v5.9 → v6.0 — August 3, 2026

| Change | Description |
|--------|-------------|
| **VIP Customer Status** | Administrators can **set or cancel** a customer's VIP status from `/admin/customers` via a VIP column toggle with confirmation dialog, plus a VIP-only filter. State is managed by the new `src/lib/vipCustomers.ts` store (sessionStorage, prototype). |
| **VIP Price Control** | `/admin/naira-rate` splits price control into **Normal price control** and **VIP price control** inputs (e.g. 97.00 / 98.00), each validated 1.00%–100.00% and broadcast on save. |
| **VIP Points Price Column** | `/admin/card-rates` adds a **VIP Points Price** column alongside Points Price, computed with the VIP price control. |
| **Rate Change History Expansion** | The Rate Change History table on `/admin/naira-rate` now logs Price Control and VIP Price Control transitions in addition to points-rate changes, naming the changed field per row. |
| **VIP Badge on Messages** | `/admin` conversation list and chat header render a prominent solid-amber **VIP** pill with a Crown icon directly next to the customer alias. |
| **Cardlight Sales Login MFA** | The Cardlight Sales Order login gains a **multi-factor authentication step** (`src/components/admin/MfaChallenge.tsx`) after account/password: 6-digit authenticator code with auto-advancing inputs, paste support, 30-second refresh countdown, "Refresh verification", and "Back to password login". Prototype accepts any 6-digit code; production must verify server-side. |

### v5.8 → v5.9 — July 27, 2026

| Change | Description |
|--------|-------------|
| **Customer Live Rates — Denomination Variants** | `/customer` live-rate cards now render denominations according to the underlying `DenominationSpec`: discrete **lists** as comma-separated values, **ranges** as "min – max", **multiples** as "Multiples of N (bounds)" or "Multiples of N+", and **any** as an "Any denomination" pill. |
| **Customer Live Rates — Trend Indicator** | Replaced the "per $1" secondary line with a deterministic percent-change badge (e.g., +0.5% / -0.1%) paired with up/down arrow icons in success/destructive tones. |
| **Customer Live Rates — Remarks & Read More** | Each rate card displays an agent-facing **Note** line. Remarks longer than 90 characters clamp to two lines and expose a **Read more / Show less** toggle. |
| **Customer Live Rates — Layout Swap** | Currency indicator and last-updated timestamp moved onto the same line as the card type/format badge; the denomination variant now sits directly below the card title. |
| **Card Rates Data Model** | `src/data/mock.ts` migrated from one record per denomination to a grouped model where each card/currency/format row carries a `denominationSpec` (`list`, `range`, `multiples`, or `any`) plus a `remarks` string. Added `expandDenominations()` and `formatDenominations()` helpers. |
| **Admin Card Rates — Denomination Column** | `/admin/card-rates` table now shows the full rendered `denominationSpec` in a dedicated **Denomination** column (list, range, multiples, or any). Added Format filter chips with per-format record counts. |
| **Rate Calculator Denomination Awareness** | The customer rate calculator expands the selected rate's `denominationSpec` into its denomination picker, supporting all four variants. |

### v5.7 → v5.8 — July 27, 2026

| Change | Description |
|--------|-------------|
| **WhatsApp Channel Separation** | Split "In-App Messages" and WhatsApp conversations into two dedicated modules. `/admin` (renamed **App Messages** in the sidebar) now handles TRTC in-app chat only; new `/admin/whatsapp` page (`AdminWhatsApp.tsx`, sidebar label **WhatsApp**) hosts all WhatsApp conversations, order processes, and the Process Transfer flow tailored to WhatsApp customers. Reassign / Escalate actions removed from the WhatsApp view. |
| **Agent ↔ WhatsApp Session Assignment** | `/admin/whatsapp-sessions` now supports assigning a single owning agent per WhatsApp number. One agent can hold multiple numbers, but each number is owned by exactly one agent. Assignments drive routing of inbound WhatsApp conversations to the owning agent's queue. |
| **Total Release Formula Update** | Standardized formula across all admin surfaces: `Total Release (Points) = Points Rate × Card Rate (CNY) × Card Amount`, rounded to the nearest integer for display with the exact decimal value shown in parentheses. Applied in `OrderWizardModal`, `AdminMessages`, `AdminWhatsApp`, `AdminOrders`, and all order detail modals. The submitted sales-order field is labeled **Card Rate (CNY)** (formerly "Points rate") end-to-end. |
| **Total Release Everywhere** | "Total Release" is now surfaced on every Order Details modal and as a column on `/admin/orders`. |
| **Rate Calculator — Card Format** | Customer Home rate calculator adds a required **Card Format** radio (Physical / E-Code). The "Rate: ₦X/$1 · $Y face value" secondary line was removed from the Estimated Payout section. |
| **Card Rates Page Rewrite** | `/admin/card-rates` redesigned around a **Format** tab switch (Physical / E-Code) with per-format record counts, matching the customer-side format selector. |
| **WhatsApp Customer Wallets Restored** | WhatsApp customers now receive wallet credit on order completion, mirroring in-app flow. **Fund +/-** button restored for WhatsApp chats. PalmPay Transfer path retained for direct payouts. |
| **Bank Account Beneficiaries** | New **Bank Accounts** tab on `/admin/customers` customer detail drawer listing saved beneficiaries (bank, masked account, holder name). Also surfaced inside the Process Transfer modal as "Saved Beneficiaries" for one-click prefill. |
| **Points Rate Column in Transfers** | `/admin/transfers` table adds a **Pts Rate** column recorded at time of transfer, included in details dialog and CSV export. |
| **Chinese Translation Toggle** | Global EN / 中文 language toggle added to the admin top bar via `AdminLangContext`. Persists selection and translates sidebar, top-bar, and key module labels. |
| **Withdrawals Search Reverted** | `/admin/withdrawals` reverted from split "Request ID" + "Customer" boxes to a single unified search input. Request IDs standardized to numeric-only strings; Transfer IDs on `/admin/transfers` likewise numeric-only. |
| **Transfer Button State** | Transfer button in chat is enabled only when the linked order is in **Success** or **Confirmed Negotiation** state; otherwise disabled. Wallet-balance guard added — Transfer Now validates against available wallet balance rather than a linked order. |
| **Process Transfer Modal — Wallet Context** | The prior "Linked Order" dropdown in the Process Transfer modal was replaced by a **Wallet Balance** card reflecting the customer's live points balance (recomputes when orders flip to Success). Transfer amount validates against balance. |
| **Process Transfer Modal — Layout** | Modal recomposed into a two-column grid `grid-cols-[minmax(0,0.88fr)_504px]` so all fields fit without scrolling. Right column is an edge-to-edge **Transfer Records** table (`grid-cols-[140px_1fr_120px_90px]`) filling the full panel width with row borders. |
| **Transfer Records — Bank Account Filter** | A **bank account dropdown** sits in the sticky Transfer Records header, right of the title/subtitle. Options are one per bank account actually present in the customer's records (saved transfers + history); each option shows the bank, 10-digit account number, **full holder name (unmasked — names are never masked inside this dropdown)**, transfer count, total Points and last transfer date, plus `All bank accounts (n)` as default. Selecting an account filters the table to that account **and loads its details into the form** (Bank Name, Bank Account Number, verified masked Recipient Name). A "Selected account" strip under the header repeats bank · account, masked holder, nickname, count, total and last transfer, with a **Show all** link to clear the filter. The filter resets to `All bank accounts` whenever the modal is reopened. |
| **Customer Name Masking** | New `maskName` utility in `src/lib/utils.ts`. Applied to Bank Accounts (`AdminCustomers`), Process Transfer modal recipient field (masked + disabled; populated only via verification / auto-fill), Saved Beneficiaries, Transfer Records inside the modal, and `/admin/transfers` ledger + detail modals. |
| **WhatsApp Bank Detail Detection** | Inbound WhatsApp messages containing a 10-digit account number plus a recognized bank alias render a **→ Use in Transfer** chip that prefills the Process Transfer modal (bank, account, holder). |
| **Currency Standardization (Points)** | All Naira references in relevant admin surfaces (including WhatsApp customer transaction ledger and `/admin/transfers`) standardized to **Points** with the `Coins` icon. |
| **Auto Bank Transfer System Message Removed** | Suppressed the "Record a bank transfer of ₦… against this order" system message previously injected into WhatsApp chats on order completion. |
| **Admin Login Guard Removed (Prototype)** | Authentication guard lifted in `AdminLayout` for unrestricted prototype browsing. Mock-login screen retained but not enforced. |
| **Sidebar Rename** | "In-App Messages" → **App Messages**; "WhatsApp Messages" → **WhatsApp**. |
| **Nickname Removed from Chat Header** | Customer nickname removed from the `AdminMessages` conversation header. |
| **PRD Updated** | PRD bumped to v5.8 to document channel separation, WhatsApp session ownership, formula standardization, wallet restoration for WhatsApp, beneficiaries, translation toggle, and name masking. |

### v5.6 → v5.7 — July 14, 2026

| Change | Description |
|--------|-------------|
| **Order Source & Transfer Status Columns** | `/admin/orders` table now shows **Source** (`In-App` / `WhatsApp`) and **Transfer** status (`Pending` / `Processing` / `Transferred` / `Failed` / `Not Transferred`) for every order. CSV export updated to include both columns. Mock `orders` data carries `source` and `transferStatus` fields. |
| **Transfer Modal Order Linking** | The in-chat **Process Transfer** pop-up on `/admin` now requires selecting a linked order. The dropdown shows order ID, card type, payout amount, and a `Transferred` / `Pending` status pill. Selecting an order auto-fills the transfer amount. |
| **Transfer Button Guard** | **Transfer Now** is disabled when the selected order has already been transferred, even if all amount fields are filled. Completed transfers are tracked in `transferCompletedOrders` and persisted to `sessionStorage` under `cardchat_transfer_completed`. |
| **WhatsApp Order Wallet Behavior** | Orders originating from WhatsApp do **not** credit a customer wallet. The platform records the transfer against the order only and preserves order details for reconciliation. In-app orders continue to use the wallet model. |
| **Customer Transfers Order ID** | `/admin/transfers` now stores and displays a mapped `orderId` on every transfer record. Search, table, details dialog, and CSV export all include Order ID. |
| **PRD Updated** | PRD bumped to v5.7 to document order source/transfer status, linked transfer workflow, WhatsApp wallet exception, and transfer order ID mapping. |

### v5.5 → v5.6 — July 9, 2026

| Change | Description |
|--------|-------------|
| **WhatsApp Gateway Migration (Meta → wwebjs)** | Replaced the Meta WhatsApp Business Cloud API integration with a self-hosted **whatsapp-web.js (wwebjs)** gateway to avoid Meta's template, rate-limit, and account-review restrictions. Session ownership follows a **shared pool** model: Super Admin links WhatsApp numbers via QR and inbound conversations are auto-routed to available agents. Channel label remains "WhatsApp" everywhere. |
| **WhatsApp Sessions Page** | New `/admin/whatsapp-sessions` page (`AdminWhatsAppSessions.tsx`, Super Admin only). Session table shows label, phone, status (connected / linking / initializing / paused / disconnected / banned), warmup day (1–14), daily conv/msg counters, reply ratio, RAM usage, proxy region, and last-seen. Per-session actions: **Link (QR modal)**, **Pause / Resume**, **Re-link**, **Advance Warmup**, **Remove**, and an **Audit Log** drawer capturing created / linked / paused / resumed / disconnected / relinked / warmup_advanced events. |
| **Gateway Health Widget** | `WhatsAppGatewayCard` added to `/admin/api-config`, showing gateway uptime, active vs. total sessions, aggregate Puppeteer RAM, disconnect alerts, and last restart. |
| **Warmup / Anti-Ban Settings** | `WarmupAntiBanCard` added to `/admin/api-config`. Configurable per-phase daily caps (Day 1–3 / 4–7 / 8–14 / 15+) for conversations and outbound messages, minimum reply-ratio threshold, proxy region, number rotation toggle, and daily restart time. Persisted to `cc_wa_warmup_policy_v1`. |
| **Removed Meta Cloud Card** | `WhatsAppBusinessNumbersCard` (Meta Business Numbers UI) deleted from `/admin/api-config`. Meta-specific fields (`phoneNumberId`, `wabaId`) retained as optional on the session type for backward compatibility with existing consumers but are ignored by wwebjs. |
| **Session Registry Refactor** | `src/lib/waBusinessNumbers.ts` rewritten as a wwebjs session registry: `WaSessionStatus`, `WaAuditEvent`, warmup/telemetry fields, `setStatus`, `completeLink`, `appendAudit`, `gatewayHealth`, and `getWarmupPolicy`/`saveWarmupPolicy`. Persisted to `sessionStorage` under `cc_wa_sessions_v2`; `pickBusinessNumberFor(customerId)` now prefers `connected + active` sessions from the shared pool. |
| **Navigation / Routes / File Structure** | Added "WhatsApp Sessions" link to the admin sidebar (Super Admin only) and registered `/admin/whatsapp-sessions` in `App.tsx`. Added `AdminWhatsAppSessions.tsx`, `WhatsAppGatewayCard.tsx`, and `WarmupAntiBanCard.tsx` to the file structure. |
| **PRD Updated** | PRD bumped to v5.6 to document the wwebjs migration, shared-pool session model, new WhatsApp Sessions page, gateway health widget, and warmup/anti-ban policy. |

### v5.4 → v5.5 — July 8, 2026

| Change | Description |
|--------|-------------|
| **Customer Transfers Page** | New `/admin/transfers` page (`AdminTransfersx`) consolidating all transfers initiated from the in-chat Transfer pop-up. Includes 4 summary widgets, search + status/channel/bank filters, Points-range inputs, table with Coins-icon amounts, and CSV export (`transfers-{timestamp}.csv`). Access: Super Admin, Team Lead, Finance. |
| **WhatsApp Customer Ledger Relabel** | In `/admin/customers`, "Withdrawal" transactions are relabeled to "Transfer" when the selected customer's channel is `whatsapp` (native TRTC customers unchanged). |
| **Points Currency Across Admin** | Replaced Naira (`₦` / `NGN`) with **Points** (Coins icon + integer) across Admin Withdrawals, Admin Transfers, Admin Wallets summary/values, and the in-chat Transfer pop-up on Messages (max amount hint and displayed values). |
| **Withdrawals Search Split** | `/admin/withdrawals` split its single search field into two dedicated inputs: Request ID (matches `id` + `reference`) and Customer (matches `alias` + `accountName`). Dropdown filters and Points min/max range preserved. |
| **RBAC / Routes / File Structure** | Added `/admin/transfers` to §2.2, a "Transfers" row to the RBAC matrix in §5.3, section 5.18c for the Transfers page, and `AdminTransfers.tsx` to §9. |
| **PRD Updated** | PRD bumped to v5.5 to document the Transfers page, Points currency migration, WhatsApp ledger relabel, and Withdrawals search split. |

### v5.3 → v5.4 — May 28, 2026

| Change | Description |
|--------|-------------|
| **Customer Withdrawals** | New `/admin/withdrawals` page (`AdminWithdrawals.tsx`) providing a consolidated view of all customer withdrawal requests. Features 4 summary widgets (Total Requests, Total Volume, Pending, Approved), search + status + channel filters, an 8-column table with status badges, a detail dialog with Approve/Reject actions (Super Admin / Finance only), and CSV export. Access: Super Admin, Team Lead, Finance. |
| **Route Table Updated** | Added `/admin/withdrawals` and `/admin/set-password` to §2.2. |
| **RBAC Updated** | Added "Withdrawals" row to the access matrix in §5.3. |
| **File Structure Updated** | Added `AdminWithdrawals.tsx` and `AdminSetPassword.tsx` to §9. |
| **PRD Updated** | PRD bumped to v5.4 to document the Customer Withdrawals page and capture all recent changes. |

### v5.2 → v5.3 — May 14, 2026

| Change | Description |
|--------|-------------|
| **User Management — Full Spec** | Expanded §5.13 from a stub to a complete specification covering header actions, table columns (incl. PIN status), row actions, add/edit modal, permissions matrix for all four roles (Super Admin / Team Lead / Agent / Finance), suspend/delete flows, and persistence keys. |
| **Password Setup Email Flow** | Documented the new email-driven password setup: token issuance on user creation, "Resend Password Email" action, simulated email preview modal with copy/open link, and the dedicated `/admin/set-password` page (`AdminSetPassword.tsx`) with token validation, strength meter, and error states for invalid / already-used links. |
| **Transaction PIN Modal** | Documented the 6-digit numeric PIN modal scoped per role, persisted to `localStorage["adminPin_{role}"]`, with show/hide toggles and confirm-match validation. |
| **Persistence Keys** | Added `cc_password_invites` and `cc_password_{email}` (sessionStorage) and clarified `adminPin_{role}` (localStorage) usage. |
| **PRD Updated** | PRD bumped to v5.3 to address the User Management gap and document the password setup flow shipped alongside it. |

### v5.1 → v5.2

| Change | Description |
|--------|-------------|
| **Withdrawal Kill Switch** | Added a global "Disable User Withdrawals" toggle to `/admin/api-config` (Super Admin only). When enabled, all customer withdrawal requests are blocked and an admin-editable message is displayed to users. State persisted via `cc_withdrawals_disabled` and `cc_withdrawals_reason`. |
| **Platform Wallet — PalmPay Widgets** | Added third-party provider balance widgets (PalmPay 1, PalmPay 2) to `/admin/wallets`. Shows masked account, available balance, Connected status, last-sync timestamp, and a manual refresh button. |
| **Platform Wallet Summary Layout** | Consolidated the three platform summary cards and the two PalmPay widgets into a single 5-column row for at-a-glance monitoring. |
| **PRD Updated** | PRD bumped to v5.2 to capture the withdrawal kill-switch and PalmPay provider integration. |

### v5.0 → v5.1

| Change | Description |
|--------|-------------|
| **Customer Chat Tracker Corrected** | Reduced from a 5-step (Order Created → Settled → Billing Sent → Transfer Processing → Transfer Complete) to the actual **3-step** customer flow (Order Created → Order Processing → Success). Failed state rendered as a destructive inline alert, not a tracker step. |
| **Order Details Modal Realigned** | Modal now documents Card Details (Type, Amount, Card Rate, Payout) and a 3-step Timeline matching the implementation; removed the obsolete Payout Summary and Bank Transfer sections. |
| **Me Tab — New Sub-Views** | Added Wallet (balance toggle, withdrawal form with ₦2,000–₦790,000 limits, Credits/Debits filters), Security Settings (2FA toggle, Change Password, Active Sessions, Login alerts), and App Settings (Notifications toggles, Language selector, Theme, Build info) sub-views. |
| **Edit Profile 2-Step Flow** | Documented the 2-step modal (Info → 4-digit OTP) with WhatsApp helper text. |
| **Agent Profile Expanded** | Added documentation for the gradient header, About copy variants, Details card (Role/Availability/Rating 4.8 ⁄ 5.0), and Specialties chips (iTunes, Amazon, Steam, Google Play). |
| **Ranking Reconciled to Bi-Weekly** | Customer Trading Volume Ranking corrected from "monthly / 9 tiers" to **bi-weekly / 6 tiers**, aligned with admin-side cycle logic and reward tier specification. |
| **PRD Updated** | PRD bumped to v5.1 to address customer-section gaps surfaced in the v5.0 audit. |

### v4.5 → v4.6

| Change | Description |
|--------|-------------|
| **Ranking Rewards Manual Distribution** | Ranking rewards are no longer auto-distributed. Super Admin must manually trigger distribution per bi-weekly period via a "Distribute Ranking Rewards" button. System validates all orders are closed before allowing distribution. |
| **Referral Rewards Automated** | Referral rewards remain automated — triggered when an invited user completes their first trade. |
| **Finance Role Restricted** | Finance role removed from Volume Ranking and Rewards access. Updated RBAC table and sidebar visibility. |
| **Rewards Date/Time Filter** | Added From/To date-time pickers to the Rewards Management page for granular filtering of reward records. |
| **Platform Wallet Filters & Export** | Added date/time range filters, search, type filter (deposit/disbursement), and CSV export to the Platform Wallet page. |
| **PRD Updated** | PRD bumped to v4.6 with rewards distribution workflow, RBAC changes, and filter/export features. |

### v4.4 → v4.5

| Change | Description |
|--------|-------------|
| **Wallet Balance Split** | `walletBalance` decomposed into `tradingBalance` (₦550,000) + `rewardsBalance` (₦6,200); breakdown shown on Home, Me profile card, and My Wallet sub-view when balance is visible |
| **Customer Rewards Page** | Redesigned `/customer/rewards` as a single-page layout with total rewards card (ranking vs referral breakdown), referral code, invite code input, rewards history list, and "How it works" info modal via header icon |
| **Admin Rewards Page** | New `/admin/rewards` page with summary cards (total/ranking/referral), alias search, type filter, and detailed rewards table — accessible to all roles |
| **RBAC Updated** | Rewards added to RBAC table — accessible to all 4 roles |
| **Sidebar Updated** | 16 nav items (added Rewards with Gift icon) |
| **Home Actions Updated** | 4-action grid now: Sell Cards, Rewards, Ranking, Calculator (replaces Live Rates, Chat, Guide) |
| **PRD Updated** | PRD bumped to v4.5 with wallet split, rewards pages, updated routes, RBAC, and file structure |

### v4.3 → v4.4

| Change | Description |
|--------|-------------|
| **Customer Ranking Page** | New `/customer/ranking` page with personal achievement card, progress bar, motivational CTA, and smart leaderboard (top 20 or top 10 + context around user) |
| **Admin Ranking Page** | New `/admin/ranking` page with reward tiers panel, searchable leaderboard with alias filter, and month selector |
| **Ranking Mock Data** | New `src/data/rankingMock.ts` with 9 reward tiers, 25 mock users, and tier helper functions |
| **Re-negotiation Removed** | Removed `negotiation` status from the order state machine — `in_trade` now transitions directly to `success` or `order_cancelled` |
| **RBAC Updated** | Volume Ranking added to RBAC table — accessible to all roles |
| **PRD Updated** | PRD bumped to v4.4 with ranking pages, order flow simplification, renumbered admin sections |

### v4.2 → v4.3

| Change | Description |
|--------|-------------|
| **Finance Role Added** | New `finance` role with access to Platform Wallet, Naira Rate, Orders, and Team Chat |
| **4-Role RBAC** | Role switcher now includes Finance; all nav items and RBAC table updated for 4 roles |
| **Sidebar Unread Badges** | Messages (5) and Team Chat (3) nav items display destructive-colored unread count badges, visible even when active |
| **Order Card Alignment** | Order number row amount removed; Card No. and Order No. right-aligned in the card name/icon row |
| **Order ID Right-Aligned** | Order ID display right-aligned in order cards for cleaner layout |
| **PRD Updated** | PRD bumped to v4.3 reflecting all sidebar, RBAC, and order card changes |

### v4.1 → v4.2

| Change | Description |
|--------|-------------|
| **System Naira Rate → 289** | Changed global rate from ₦1,580 to ₦289 across all mock data, orders, and chat references |
| **Price Control Management** | Added editable Price Control field (1.00%–100.00%) to Naira Rate page with validation and broadcast |
| **Naira Rate Validation** | Rate input validated between 99–299 with error toast on invalid values |
| **Denomination Editable** | Sales Order panel denomination field is now editable (was read-only), pre-filled with system default |
| **Card Rates Dual Search** | Replaced single search box with independent Card Type and Currency search filters |
| **Price Push Button** | Super Admin/Team Lead can broadcast popular card prices (Apple, Steam, Razer) to all customers |
| **Fund Deduction/Addition** | New button in chat interface (Super Admin/Team Lead) to add/deduct from customer wallet with full transaction recording |
| **Fund Adjustment Modal** | Shows current wallet balance, transaction history, and records all fund operations |
| **Wallet Withdrawal Limits** | Customer withdrawals capped at ₦2,000 minimum and ₦790,000 maximum per transaction |
| **Invite Code Moved** | Removed from registration flow; now accessible on the Rewards screen |
| **Admin Header Stats** | Displays current Naira rate and Price Control for agents (view-only); editable by Super Admin/Team Lead |
| **Guides Updated** | Admin Guide, Customer Guide, and PRD updated to reflect all v4.2 changes |

### v4 → v4.1

| Change | Description |
|--------|-------------|
| **Alias Privacy Text Updated** | Removed "Only system administrators can see your real identity" — alias screen now says "This alias is used across all support interactions" |
| **Agent Profile → Direct Chat** | Clicking "Message" on an agent's profile navigates directly to that agent's chat window (via router state `chatId`), bypassing the chat list |
| **Tab Mapping Fix** | Corrected `getTabForStatus`: `pending_sale`, `pending`, and `order_cancelled` now route to Consulting tab; `in_trade`, `negotiation`, and `success` route to Trading tab |
| **Agent Profile Documented** | Added Agent Profile page section under Contacts |

### v3 → v4

| Change | Description |
|--------|-------------|
| **PRD Consolidation** | Merged v2 and v3 into single comprehensive document covering every feature |
| **Complete Feature Documentation** | Every page, component, interaction, and data model fully documented |
| **File Structure Map** | Added complete file tree with descriptions |
| **State Machine Documentation** | Full FSM specification with transitions, mappings, and persistence details |

### v2 → v3

| Change | Description |
|--------|-------------|
| Splash Screen | 5-second animated intro with trust pillars |
| Onboarding Slides | 4 swipeable pre-registration pages |
| Email OTP Auth | Apple/Google/Email OTP sign-in, invite codes, alias confirmation |
| Dark Luxury Theme | Customer app dark color scheme |
| Modular Home Grid | iOS-inspired 4-tile core actions |
| Beginner's Guide | 3-step first-login overlay |
| Interactive Feedback | Global button scale-down animation |
| Customer Management | Admin customer table with profile modal |
| IP & Country Restrictions | Country/IP allow/block rules with audit logging |
| Sensitive Words Filter | Profanity/competitor/PII filtering with bulk import |
| Sales Order (Cardlight) | Cardlight login, sale creation, seller selection |
| Multi-Image Card Entries | Up to 10 images per card entry with hover-to-remove |
| Customer-Facing Status Only | Chat suppresses internal agent transitions |
| Responsive Admin Panels | Fluid percentage widths (25%/35%) with min/max constraints |
| Naira Rate Access | Team Lead now has access |
| Updated User Guides | All 3 guides updated |

### v1 → v2

| Change | Description |
|--------|-------------|
| Card Format | Physical/E-Code format support |
| Currency & Rate in Wizard | Auto-calculated rate display |
| Escalation / Group Chat | Add Team Leads/Super Admins to chats |
| Sender Names | Color-coded sender labels in group chat |
| Failed Card Deletion | Remove failed cards in verification step |
| Transfer Confirmation | Post-transfer confirmation screen |
| Orders Sidebar | Chat view right panel with order history |
| Chat Image Drag & Drop | Draggable chat images for card entries |
| Admin User Guide | 12-section guide |
| Customer User Guide | 10-section guide |

### v4.6 → v4.7

| Change | Description |
|--------|-------------|
| **Traffic Shunting** | 3-tier agent status system (Available/Busy/Saturated) with proactive visual cues on Contacts page |
| **Saturated Agent Pop-Up** | Warning dialog when clicking heavily-occupied agents, suggesting available alternatives |
| **Auto-Sort by Availability** | Agent list sorted Online → Busy → Saturated to guide user selection |
| **Admin Screens Gallery** | Interactive gallery page (`/admin/screens`) showing all admin panel pages as scaled iframe previews |

### v4.7 → v4.8 — April 16, 2026

| Change | Description |
|--------|-------------|
| **Platform Wallet Enhanced** | Full ledger page with Transfer ID, Order ID, Customer, Type, Description, Naira Rate, Amount, Date/Time, Remark columns. Includes search, type/customer/date filters, and CSV export. |
| **Platform Wallet Add Money** | Deposit modal with amount, description, and remark fields |
| **Orders Naira Rate Column** | Added per-order Naira Rate column to Orders table, expanded details, and CSV export |
| **Fund Adjustment Order Linking** | Related Order dropdown in Fund Adjustment modal filters by customer alias, shows order summary (Card Type, Amount, Naira Rate, Status) |
| **Cleaned Wallet Descriptions** | Removed redundant customer/order details from wallet description field — now uses clean labels |
| **Known Limitations Expanded** | Added limitations for wallet ledger, order-wallet linking, naira rate auditing, CSV exports, and audit trail |
| **PRD Updated** | PRD bumped to v4.8 with Platform Wallet section (5.18), updated Orders section, enhanced Fund Adjustment docs |

### v4.8 → v4.9 — April 21, 2026

| Change | Description |
|--------|-------------|
| **WhatsApp Channel Integration** | WhatsApp Business Cloud API (Meta) added as a parallel messaging channel alongside TRTC.io. Unified-inbox model: one conversation thread per customer regardless of channel. |
| **Channel Indicators** | New `ChannelBadge` component (`src/components/admin/ChannelBadge.tsx`). Shown in `/admin` conversation list (icon-only chip + colored avatar dot), in the chat header (icon-only chip), and in `/admin/customers` (full pill in dedicated **Channel** column). |
| **Customer WhatsApp Number** | Optional WhatsApp number on the Customer profile (`/customer/me`). Editable via the Edit Profile modal. Surfaced to admins as a click-to-chat `wa.me` link in the Customer details modal. |
| **Mock Data** | `conversations` mock now carries `channel: "trtc" \| "whatsapp"` and `whatsappNumber` per customer. |
| **Chat Header Cleanup** | Removed order status pill (Success / Order Cancelled / etc.) from the 48px chat header. TTV and TMTV are now stacked in a single right-aligned column. Status remains visible in the order sidebar and via in-thread system messages. |
| **PRD Updated** | PRD bumped to v4.9 documenting WhatsApp channel, profile WhatsApp field, and chat-header re-arrangement. |

### v4.9 → v5.0 (Current) — April 24, 2026

| Change | Description |
|--------|-------------|
| **Conversation Tabs Reduced to 2** | The Messages page (`/admin`) now ships with **two** conversation tabs (Consulting, Trading) rather than three. Pending Payment is treated as an in-row sub-status within Trading. PRD §5.4 and §6.3 updated. |
| **Reassign Location Clarified** | Reassign control documented in the **Dedicated Chat View** (`/admin/chat/:id`) header rather than the Messages page header. |
| **6-digit Transaction PIN Gate** | Documented the `fundPinStep` PIN-confirmation step required before any Fund Adjustment is committed. |
| **Persistence Keys Catalog** | New §7.11 enumerates all `localStorage` and `sessionStorage` keys (`adminAuth`, `cardchat_order_statuses`, `cardchat_completed_orders`, `cardchat_transfer_completed`, `cardchat_fund_adjustments`, `cardchat-theme`). |
| **Team Dashboard Spec** | §5.14 expanded with full stats grid (Active Chats, Online Agents, Orders Today, Avg Response), agent performance table columns, and Active Escalations panel. |
| **Team Chat Route** | Added `/admin/team-chat` to §2.2 route table and a §5.14b summary section pointing to the collaboration memory. |
| **Admin Ranking Refinements** | §5.9 now documents the **bi-weekly period selector** (24 H1/H2 entries), optional **DateTimePicker** From/To filters, and **CSV Export** button. Tier count corrected from 9 to 6. |
| **Landing Page Spec Aligned** | §3 rewritten to match the current minimal 2-button selector (Smartphone / Monitor icons) instead of the legacy splash description. |
| **PRD Updated** | PRD bumped to v5.0 covering tab-count fix, PIN gate, persistence catalog, Team Dashboard spec, Team Chat route, ranking filters, and landing-page alignment. |
