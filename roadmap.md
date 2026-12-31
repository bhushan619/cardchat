# Roadmap — Conversion & Engagement Updates

## V2 calculator amount entry and default
- [x] Remove preset amount buttons, retain custom entry and estimates, and verify.
- [x] Start on an available Physical card and show unavailable formats without inventing rates; test and verify.

## V2 chat orders and navigation
- [x] Match pinned chat orders and their detail view to Figma while retaining the existing order values and statuses.
- [x] Match the V2 floating bottom navigation and verify links and V1 isolation.

## Settings page redesign
- [x] Match the supplied welcome-message and registration-support layout, with working settings and live preview.

## Website announcement
- [x] Add a themed notification banner above the website navigation; verify display and dismissal.
- [x] Show the shared banner above admin pages, including Settings, without inheriting website dismissal; verify visibility and dismissal.
- [x] Keep the maintenance banner admin-panel only, remove the Settings "Show on" selector, and verify the website no longer shows it.

## Admin filters and customer-list targeting
- [x] Add order source, customer agent and customer tag filters with tests.
- [x] Add validated customer-list CSV uploads and templates to Popup and Notification creation; verify both flows.

## Sign-in support guests
- [x] Show Guest badges in App Messages for users messaging through Having trouble; verify the customer-to-admin flow.

## Card rate warning
- [x] Warn when the created order's Card Rate exceeds the selected buyer quote; verify cancel and proceed paths.

## Customer date filters and system dates
- [x] Add Last Active and Joined from/to filters and filtered customer CSV export.
- [x] Standardize displayed timestamps across admin and customer screens to dd-MMM-yyyy HH:mm; test and verify.

- [x] Add shared conversation search and channel-scoped Mark all read; enable App Messages Favorites grouping and verify both screens.

- [x] Registration welcome screen — "Trade & Earn 1% Rewards 🎁" banner at top, "Register now and start earning" button, layout shifted slightly downward
- [x] New ranking-focused homepage at /customer/home-v2 — ranking hero (rank, reward, volume, next-tier progress bar + %, volume needed) swapped above compact wallet; current home untouched
- [x] Referral section on /customer/rewards — always-visible 3-step "How Referrals Work" + benefits (no amounts), "!" icon replaced with "View Details" button
- [x] Browser verification of all three screens

## Notification UI updates
- [x] Mobile inbox, read state, preferences and images
- [x] Admin tag audience, campaign types, scheduling, drafts and images
- [x] Conversion analytics, tests, browser verification and PRD

## Withdrawal filter parity
- [x] Match Transfers filter fields, two-row layout and Search/Enter/Clear behavior; verify filtering and totals.

## Gateway configuration separation
- [x] Add WA Gateway Config navigation and screenshot-matched gateway health/policy page.
- [x] Replace Settings configurations with the unregistered-user agent dropdown; verify session saving and page separation.

## Menu and kanban navigation
- [x] Add a shared admin menu hide/show toggle.
- [x] Enable horizontal drag-to-scroll on Messages panels and the Orders list without rearranging records; verify dragging and card clicks.
- [x] Replace Messages whole-layout dragging with draggable section dividers as marked in the reference; verify both dividers and chat selection.

## Independent order simulation
- [x] Replace the standalone simulation with independently tracked orders and actions in the actual chat order list.
- [x] Demonstrate multiple orders for one customer, reflect each completion on Orders, and verify unfinished siblings remain unchanged without payments.
- [x] Replace misleading single-order summary with aggregate counts and separate active/completed sections; verify after completing one order.
- [x] Show persistent successful-order alerts for every customer's conversation, clear only on staff action, and verify cross-customer updates.

## Audience selection visibility
- [x] Add Customer filters as a Target Audience option in Notifications and Popups; show and validate filters only when selected and verify both forms.
- [x] Match popup Specified Users to notification Customer tags / Customer list choices and verify saved selections.

## Authentication security prototype
- [x] Add provider-aware email normalization and tests across customer/admin sign-in.
- [x] Add Turnstile-ready verification to customer OTP and admin login with preview-safe configuration.
- [x] Add conditional passkey registration, login and management UI; verify supported fallbacks and document backend-only checks.

## Calculator-led sell flow (separate version)
- [x] Add the uploaded demo's rate calculator, agent-chat sale, self-service sale with photos and codes, changed-quote confirmation, orders and receipt as a separate customer flow at its own address, with an entry on Home; verify in the preview.

## New Me page and leaderboard (separate version)
- [x] Add the uploaded Me, Trading leaderboard, Leaderboard (Top 10 / All traders), My records (Volume / Top 10) and Ranking rules screens as new versions at their own addresses, with an entry on Home; verify in the preview.
- [x] Confirm 100,000 for the new version's 10M tier only; leave current ranking and admin unchanged.
- [x] Use 01-Dec-2026 – 15-Dec-2026 round dates throughout the new screens and verify.

## Version separation
- [x] Add V1, V2 and supplied Figma prototype links on the start page.
- [x] Keep home, selling, Me, leaderboard and shared-screen return links in the selected version.
- [x] Verify both entrances and cross-screen navigation in the preview.

## Additional V2 screen exports
- [x] Match the new rate-led Home, card/currency/type selection sheets and live-rate cards.
- [x] Add the five-step Home tour and rate-to-agent chat handoff.
- [x] Verify V2 flows, mobile layout and V1 isolation.

## New User 7-Day Trading Reward
- [x] Reward rules, statuses and claim logic with tests.
- [x] Customer floating reward icon on every screen and the reward screen in V2 only (user answer); V1 unchanged.
- [x] Admin: rule configuration, progress tracking, claim records with review, total cost.
- [x] Raise minimum withdrawal to ₦8,000 in the app, guide and PRD.
- [x] Confirmed: button reads Claimed; a rejected claim leaves later rewards claimable.
- [x] Merge the Rewards and New User Reward pages into one V2-design Rewards screen; V1 Rewards unchanged.
- [x] Give the V2 Bank accounts, Security, App settings, Wallet and User guide pages the new look; V1 unchanged.

## Points currency and card-currency labels
- [x] Replace visible Naira symbols with the Figma points mark across customer and admin screens.
- [x] Rename calculator estimates to Estimated Points / Current Points and keep face values in the selected card currency, including CAD ₵.
- [x] Add compact points chart axes and transaction tooltips; test and verify the affected screens.

## V2 sign-in and missing pages (Figma)
- [x] V2 onboarding, sign-up, sign-in, password recovery and signed-out support chat from the Figma screens; 6-digit PIN kept (user answer).
- [x] V2 wallet with filters and the withdraw flow (amount, PIN, receipt), chats list, agents list and agent profile; V1 unchanged.
- [ ] Still on the old layout in V2 (waiting on the user's go-ahead): the open conversation screen, order list/detail, quick unlock, active devices, change password.

## V2 notifications and profile editing
- [x] Add the Home notification bell and verify inbox reads and announcements.
- [x] Add name, email and WhatsApp editing with current-email code confirmation; verify session-saved profile and V1 isolation (prototype only, no real email delivery).
- [x] Use six separate digit boxes for profile confirmation and verify incomplete/wrong-code blocking.
- [x] Move the V2 inbox to a dedicated notification page and verify reads, navigation and V1 isolation.

## V2 Confirm Sale agent handoff
- [x] Open the shared agent picker after sale confirmation, including changed quotes.
- [x] Carry prepared details into the selected agent chat without creating an order; verify close/back, offline blocking and Home isolation.

## V2 rate parity
- [x] Match V1 rate details and catalog in V2 Home.
- [x] Align calculator availability and agent quotes while preserving saved orders.
- [x] Verify rate parity, selections, notes and V1 isolation.

## V2 selected-card presentation
- [x] Match the section shade, graph line and square markers to the selected card palette.
- [x] Refine rate rows and verify desktop, phone and both themes.

## Card Rates Images
- [x] Admin page for card images with trend and estimate shade colours.
- [x] One shared card image across V2 Home, Calculator, sale screens and orders.
- [x] Verify admin edits reach V2 on desktop and phone.

## Admin New User Reward parity
- [x] Include approved New User Reward claims in overall reward totals, records and exports.
- [x] Make per-customer tier progress and qualifying orders visible using the V2 statuses.
- [x] Test the reward rules and verify the admin workflows on desktop and phone.

## Admin New User Reward reference layout
- [x] Match the supplied rules table, review/progress tabs, summaries, filters and pagination without changing reward eligibility.
- [x] Verify rule editing, claim review, filtered exports and the compact layout.

## V2 Home all cards and rate filters
- [x] Default to All Cards and support card-specific selection.
- [x] Add reference-style price sort and face-value sheets; test and verify desktop/mobile.

## V2 independent and linked rates
- [x] Restore the upper selectors and add lower-list currency filtering and Pin linking.
- [x] Test mode isolation, linked updates, sorting and mobile layout.

## Price alerts and scheduled sales entry points
- [x] Connect Home, Calculator and agent picker to shared, pre-filled prototype forms.
- [x] Support prototype creation, editing and cancellation without real alerts, trading or wallet effects.
- [x] Test quote/agent carryover and validation; verify desktop and phone.

## New customer outreach (prototype)
- [x] Contact status rules, filters and summary figures with tests.
- [x] New Customers tab in App Messages with Start/Open/View chat, outreach side panel and the two notices.
- [x] Contact History for Super Admin and Team Lead with Review.
- [x] Agent's first message in the customer's Chats (both versions); guides updated.

## Order and agent response times (prototype)
- [x] Timing, compensation-level, rule-version and response-round rules with boundary tests.
- [x] Settings section with change history.
- [x] V2 order timers, overdue view, compensation lines and agent-profile average.
- [x] Processing Times tab in Orders and Response Times tab in App and WhatsApp Messages; guides updated.

## Card Favorites (V2 prototype)
- [x] Shared card-only favorites, limit, matching and export rules with tests.
- [x] Home card star and Favorite Cards page with add, remove, Undo and editing.
- [x] Conversation favorites snapshot, Customers filter/list/export and guide updates.
- [x] Verify customer/admin flows, exports, role restrictions and phone layout.

## Admin direct customer transfers (prototype)
- [x] Build a Super Admin-only page for sending money to a customer's verified bank account without opening chat.
- [x] Reuse withdrawal/transfer validation, support an optional order link or reason, and add tests plus desktop/mobile checks.

## Correct card shade preview and restore Home
- [x] Match the admin preview to the Home card, without preview numbers or filters and with both subtle shades.
- [x] Restore Home graph labels, percentage badge and period controls; verify both screens.

## Direct V2 sale flow
- [x] Restore Confirm Sale → order creation → Order Details.
- [x] Add Home modal Sell now with the selected quote and unchanged agent chat.
- [x] Verify submission checks, quote carryover and order list on desktop and phone.

## Assigned sales in agent chat
- [x] Add customer identity and agent-scoped plan matching to the shared prototype store.
- [x] Add an assigned-sales chat panel and conversation filter, then test and verify the customer-to-admin flow.

## Orders reference and buyer follow-up
- [x] Match the Orders row and three-panel expanded details to the reference, retaining transfer and simulation controls.
- [x] Show order-linked buyer acceptance details in agent chat and preserve them for the session.
- [x] Test shared totals/date filtering and buyer records; verify both admin views.
