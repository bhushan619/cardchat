# Project architecture
- Install previewNavigationGuard from main.tsx (dev, embedded preview only): the editor's page list navigates the preview frame from outside, and the dev client's connection-loss reload must not cancel that page load; do not patch history or add router-level syncing for it.
- Use browserStorage for notification and theme persistence with a current-tab fallback so storage quota or access failures cannot crash the preview.
- Render the maintenance banner only in AdminLayout, driven by the message-only maintenanceBanner store; the website no longer shows it and there is no per-page selector.
- Identify sign-in-help guests by explicit conversation origin in the shared session-scoped guestSupport store; customer support messages and App Messages consume the same threads so badges never rely on email guesses.

- Compare buyer quotes with the created order's CNY rate through cardRateWarning, snapshotting its points conversion rate so later form edits cannot change the warning.

- Use the shared dateTime display helpers for timestamps and exports, retaining machine-readable storage and existing schedule timezone rules so presentation never changes filtering or delivery.
- Keep customer date matching and CSV generation in customerFilters so independent Last Active/Joined ranges and filtered exports remain testable.

- Keep App Messages and WhatsApp conversation-list controls in the shared AdminMessages screen so channel behavior stays consistent.
- Reuse useHorizontalDragScroll for admin horizontal viewports, preserving native touch scrolling and clicks; store shared menu visibility in sessionStorage to retain it across page navigation.
- Use the shared resizable panels for Messages section dividers instead of whole-layout drag-to-scroll, so dragging a divider only resizes adjacent sections without intercepting conversation or chat gestures.
- Store prototype conversation read state and favorites in sessionStorage; read-state updates use the pure conversationReadState helper for testable channel scoping.
- Reuse the shared notification campaign store for admin authoring and the customer inbox; keep inbox reads/preferences session-scoped and interpret scheduled wall-clock times as UTC+4 to avoid browser-timezone drift.
- Keep notification audience tags as definition IDs distinct from legacy alias audiences; automatic activation is not delivery, and prototype analytics must not imply live event attribution.
- Reuse the notification tag selector for popup specified-user audiences, keeping tag IDs separate from alias lists so saved audiences retain their selection method.
- Reuse CustomerListUpload and customerListUpload for popup and notification alias audiences; enforce the alias template, validation, deduplication and file limits in one place.
- Put ledger filter matching in pure helpers under src/lib (e.g. accountNumberMatches) rather than inline in pages, so each rule has a unit test next to the existing tests.
- Withdrawal filters stage input separately from applied values and match linked orders by customer alias; this keeps Search/Clear consistent with Transfers without inventing unrelated order links.
- Keep gateway health and warmup policy on the dedicated WA Gateway Config page; general Settings uses session-scoped helpers for the staff-ID selector and customer introduction message so configuration survives navigation without changing live routing or delivery.
- Track prototype processing by order ID in a shared session store used by chat order cards and the Orders screen; buyer readiness and completion affect only that order and must not trigger payment or wallet effects.
- Derive conversation order alerts from all customers' per-order states before selection filtering; acknowledge status signatures per order in sessionStorage so viewing or marking a chat read never clears unhandled updates.- Keep notification audience filter matching (single N = [N,N+1), range A–B = [A,B+1)) in src/lib/audienceFilters so the rule stays unit-tested. Notification and popup forms show, validate and save these filters only for the filters audience option, preventing hidden criteria from affecting other selections.
- Keep authentication prototype rules in emailNormalization and passkeys; Cloudflare test keys and browser WebAuthn ceremonies are preview aids only, never substitutes for database uniqueness, siteverify or server-side signature checks.
- Keep the calculator-led sell flow (/customer/sell-v2) self-contained under components/customer/sell with its quote, submission and order rules in src/lib/sellFlow, so the existing chat-based selling stays untouched; its orders are session-scoped simulations that must not trigger wallet or sales-system effects.
- Keep the new-version Me page and leaderboard (/customer/me-v2, /customer/ranking-v2) beside the current pages, with tiers, ranking and records rules in src/lib/rankingV2 and the leaderboard's view and tab in the URL, so the current ranking, rewards and admin figures stay untouched.
- Use customerNavigation and useCustomerNavigation for version-aware customer links: explicit -v2 pages identify V2 (Rewards maps to the merged /customer/reward-v2), shared pages carry version=v2 in the URL, and V1 remains the unsuffixed experience; never persist the chosen version or intercept browser history.
- Scope the V2 look to the customer-v2 class that CustomerVersionTheme sets on the page root from the URL version, overriding only design tokens; this keeps V1 and admin untouched and covers dialogs rendered outside the page.
- Keep New User Reward rules (tiers, period, statuses, claims, review) and its session-scoped store in src/lib/newUserReward, shared by the V2 floating icon, reward screen and the admin Rewards tab, so customer and admin always agree; withdrawal limits live in src/lib/withdrawalRules.
- Keep V2 account, wallet, chats, agents and sign-in (/customer/auth-v2) screens as presentation in components/customer/account and components/customer/v2, fed by the V1 pages' state and src/lib rules, so both versions share one set of rules.

- Source V2 Home and Calculator quotes from customerRateCatalog using V1 cardRates and VIP eligibility; keep legacy sale indexes stable and snapshot cardId on new quotes so saved receipts do not change identity.
- Resolve every V2 gift card image and its trend/estimate shades through src/lib/cardRateImages (CardImage component), edited on the admin Card Rates Images page, so no screen keeps its own card artwork or palette.
- Keep V2 Alerts & Sales in one shared prototype sheet with pure validation in alertsSales; session-only plans must never trigger real notifications, agent delivery, trading, or wallet changes.
- Keep new-customer outreach rules (who is new, contact status, first-contact blocking, summary figures) and its session store in src/lib/newCustomerOutreach, shared by the App Messages outreach tabs and the customer chat list, so both sides agree; simulated races and failures never stand in for server-side duplicate protection.
- Keep order processing targets, delay-compensation levels, rule versions and their session store in src/lib/orderTiming, and first-reply rounds in src/lib/responseTimes, shared by the V2 order screens, Settings, Orders Processing Times and Messages Response Times so every screen agrees; compensation is simulated and must never credit a wallet.

- Keep card-only favorites and their session store in src/lib/cardFavorites across V2, Customers and App Messages; conversation panels snapshot on open, and export permissions are prototype-only until server authorization exists.

- Share order-linked buyer selections and acceptance results through orderBuyers across Orders and admin chat; never infer a buyer from the support agent or fabricate a buyer for unassigned orders.

- Share every session-scoped store that both customer and admin screens read through sharedSession (BroadcastChannel mirror of sessionStorage, hydrated in main.tsx before first render); publish real changes only, never sample-data seeding, and clear any in-memory copy in onAdopt. Data still ends with the browser session and never reaches other devices.
