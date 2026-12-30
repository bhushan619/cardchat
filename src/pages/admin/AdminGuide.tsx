import AdminLayout from "@/components/admin/AdminLayout";
import { useState } from "react";
import { ChevronDown, ChevronRight, Bell, Image, Tags, MessageSquare, CreditCard, FileText, DollarSign, Users, BarChart3, Globe, Send, Shield, Search, BookOpen, CheckCircle2, KeyRound, Star, MessagesSquare } from "lucide-react";

interface GuideStep {
  text: string;
  tip?: string;
}

interface GuideSection {
  id: string;
  title: string;
  icon: typeof MessageSquare;
  description: string;
  roles: string[];
  steps: GuideStep[];
}

const guides: GuideSection[] = [
  { id: "favorite-cards", title: "Customer Favorite Cards", icon: Star, description: "Review card interests and export matching favorites.", roles: ["Super Admin", "Team Lead", "Agent"], steps: [
    { text: "Open an App conversation. Favorite Cards under Customer Info shows that customer's complete list and count, or 'No favorite cards yet'. WhatsApp and sign-in-help guests do not show this block." },
    { text: "Reopen the conversation after a customer changes favorites; the list does not update while the conversation stays open." },
    { text: "Customers save up to 10 card and currency combinations, without card type or value. These are not Customer Tags or starred conversation Favorites." },
    { text: "On Customers, use the Favorite card filter. Each row keeps the full list; Date added is the newest matching favorite." },
    { text: "Super Admin and Team Lead can click Export favorites: one row per matching App favorite with Customer ID, Favorite card, Currency and Date added. Existing filters also apply; the Favorite card filter matches every saved currency for that card." },
    { text: "The J4D9KP conversation is the V2 account demo. All favorites are session-only sample data; export permissions are prototype UI rules, not production security." },
  ] },
  {
    id: "messages",
    title: "Managing Customer Conversations",
    icon: MessageSquare,
    description: "Handle incoming customer messages, manage chat statuses, and communicate effectively.",
    roles: ["All Roles"],
    steps: [
      { text: "Navigate to 'App Messages' from the sidebar — this is the main dashboard. 'WhatsApp' works the same way for WhatsApp conversations." },
      { text: "Each channel has one conversation list. Use 'Search conversations' to find a chat and 'Mark all read' beside it to clear that channel's unread badges. Star a conversation to keep it under 'Favorites', above 'All Messages'.", tip: "A Guest badge marks people writing through 'Having trouble signing in' — they have no account yet." },
      { text: "Click on any conversation to open the chat with its Orders and Sales Order panels. Drag the dividers between the sections to resize them." },
      { text: "Type your response in the message input at the bottom and press Send or hit Enter." },
      { text: "An order alert stays on a conversation until that order's update is handled — opening the chat or marking it read does not clear it.", tip: "Each order is processed on its own: completing one order never waits for the customer's other orders." },
      { text: "Customer tags appear as coloured chips in the chat header. Use the tag control to add or remove tags; the list of tags is managed on the Customer Tags page." },
      { text: "Only customer-facing status changes appear as system messages in chat (e.g., Order Created, Order Processing, Success, Payment Completed). Internal agent transitions are silent.", tip: "This keeps the customer's chat clean — they only see statuses relevant to them." },
      { text: "Look for unread count badges on each conversation card to prioritize responses. VIP and Repeat customer tags are shown — prioritize these customers." },
      { text: "Super Admin and Team Lead: Use the 'Fund Deduction/Addition' button next to 'Create Order' to add or deduct funds from the customer's wallet. The modal shows current wallet balance and transaction history.", tip: "All fund adjustments require a 6-digit Transaction PIN before commit, and are recorded for audit." },
    ],
  },
  {
    id: "new-customer-outreach",
    title: "New Customer Outreach",
    icon: MessageSquare,
    description: "Welcome newly registered App customers by starting the first chat.",
    roles: ["Super Admin", "Team Lead", "Agent"],
    steps: [
      { text: "Open 'App Messages' and choose the 'New Customers' tab. It lists App customers who registered in the last 7 days and have no completed trade; WhatsApp customers are not included." },
      { text: "Narrow the list with the customer ID search, the Registered date range, the contact status and the 'Never chatted' switch.", tip: "The automatic introduction message and sign-in help chats do not count as a chat." },
      { text: "Click 'Start chat' — the customer's chat opens in the 'Conversations' tab — and send your first message — type freely or pick a greeting quick reply. The first agent to write becomes that customer's agent." },
      { text: "The status moves from 'Not contacted' to 'Contacted', and to 'Customer replied' once the customer answers in that conversation. The chat's side panel shows the outreach details." },
      { text: "'Already contacted' means another agent wrote first, so your message is not sent and 'View chat' opens the conversation read only: only the first agent can message that customer. 'Message not sent' means delivery failed — click 'Retry'.", tip: "'Start chat' is not offered when the customer has blocked you or is assigned to another agent." },
      { text: "Super Admin and Team Lead: the 'Contact History' tab shows coverage, reply rate and first trades within 7 days, with 'Review' to read any conversation." },
    ],
  },
  {
    id: "order-response-times",
    title: "Order & Response Times",
    icon: MessageSquare,
    description: "Processing targets, delay compensation and first-reply times.",
    roles: ["Super Admin", "Team Lead", "Agent", "Finance"],
    steps: [
      { text: "Super Admin: open 'Settings' and find 'Order & response times'. Set the processing target (10 minutes by default), the delay compensation levels and the first human reply targets for App and WhatsApp, then click 'Save changes'.", tip: "Each save creates a new rule version, listed under 'Change history'. Orders keep the version they were created under." },
      { text: "The order clock starts when the trade order is created — agent-assisted or self-service — and stops when the order succeeds, fails or is cancelled. Reassigning an order never restarts it." },
      { text: "Delay compensation pays only the highest level reached, once, and only for successful orders. By default 5, 10, 15 and 20 minutes overdue pay 200, 400, 600 and 1,000 points; under 5 minutes pays nothing." },
      { text: "Open 'Orders' and choose the 'Processing Times' tab to see each order's duration, overdue time, rule, final status and compensation. Filter by agent, method, status, created date or 'Overdue only', and click 'Review' for the full breakdown.", tip: "Agents see their own orders. Finance uses this tab to reconcile compensation." },
      { text: "Open 'App Messages' or 'WhatsApp Messages' and choose the 'Response Times' tab. A round starts with the customer's first unanswered message and ends with the first human reply; automatic greetings do not count." },
      { text: "The cards show the target, the average reply for answered rounds, breaches and rounds that are past target and still unanswered. Click 'Review' to read the conversation for a round.", tip: "Unanswered rounds are never counted in the average. Agents see their own conversations; Finance does not see this tab." },
    ],
  },
  {
    id: "escalate",
    title: "Escalating a Chat to a Group",
    icon: Shield,
    description: "Add team leads or super admins to a conversation for assistance.",
    roles: ["All Roles"],
    steps: [
      { text: "Open the chat you want to escalate by clicking on a conversation." },
      { text: "Click the 'Escalate' button in the chat header toolbar." },
      { text: "A dropdown will appear showing available Team Leads and Super Admins." },
      { text: "Click on a team member to add them to the chat — the conversation becomes a group chat." },
      { text: "A system message will appear confirming the new member has joined." },
      { text: "The 'Members' bar above the chat shows all participants — you can remove members by clicking the X next to their name.", tip: "Escalation is useful when a customer's trade needs supervisor approval." },
      { text: "Each participant's messages will show their name in a colored label above the message bubble." },
    ],
  },
  {
    id: "create-order",
    title: "Creating a Trade Order",
    icon: FileText,
    description: "Process a gift card trade using the tabbed sidebar workflow.",
    roles: ["All Roles"],
    steps: [
      { text: "Open a customer's chat — the 504px tabbed sidebar on the right has 'Orders' and 'Sales Order' (Cardlight) tabs." },
      { text: "Click 'Create Order' to start. New orders automatically inherit the alias of the currently selected customer." },
      { text: "Step 1 — Create Order: The panel uses a 35/65 split — chat images on the left, card entry form on the right." },
      { text: "Drag chat images and drop them onto card entries to attach them (used images are dimmed with a checkmark). Each card entry supports multiple images (up to 10) — hover any thumbnail to remove it." },
      { text: "For each card, select Card Type, Format (Physical/E-Code), enter Denomination (editable, pre-filled with system default). Currency and rate auto-populate." },
      { text: "Below the images, Card Rate, Card Amount, and Card No. are arranged in a compact 3-column grid for quick entry." },
      { text: "Enter card codes/PINs. Click 'Add Card' for more cards (up to 15 per order)." },
      { text: "Step 2 — Verify: Click 'Verify All Cards' or verify individually. Failed/Expired cards can be removed." },
      { text: "Step 3 — Initiate Transfer: Select the customer's bank account, review payout amount, and click 'Initiate Transfer'.", tip: "All remaining cards must be verified before proceeding to transfer." },
      { text: "A confirmation screen shows Order ID, payout summary, bank details, and card breakdown. Click 'Done'." },
    ],
  },
  {
    id: "sales-order",
    title: "Sales Order (Cardlight) Tab",
    icon: FileText,
    description: "Manage Cardlight integration for selling verified cards.",
    roles: ["All Roles"],
    steps: [
      { text: "In the chat sidebar, switch to the 'Sales Order' tab to access the Cardlight workflow." },
      { text: "Step 1 — Login: Authenticate with Cardlight credentials to access the selling marketplace." },
      { text: "Step 2 — Create Sale: Enter card details with multi-card support using the 35/65 image-to-input split layout." },
      { text: "The order list displays 'Alias' as the first column, followed by card details, status, and amounts." },
      { text: "Click 'Sale' on any order to open the seller selection modal — displaying available rates and transaction history." },
      { text: "Select a seller and click 'Choose & Sell' to confirm the sale. This is a mandatory confirmation step.", tip: "Always compare seller rates before confirming — different sellers may offer different prices." },
      { text: "If the order's Card Rate is higher than the selected buyer's advertised rate, a prominent warning appears above that rate. Choose to cancel, or to proceed to the next confirmation.", tip: "The warning uses the rates saved when the order was created, so later form edits don't change it." },
      { text: "Final fund transfers are agent-managed using pre-verified bank accounts. Customers receive automated read-only status updates and proof screenshots." },
    ],
  },
  {
    id: "customers",
    title: "Customer Management",
    icon: Users,
    description: "View and manage all customer accounts, profiles, and activity.",
    roles: ["All Roles"],
    steps: [
      { text: "Navigate to 'Customers' from the sidebar." },
      { text: "Browse all customers in a table showing Alias, Status, Tags (VIP/Repeat), Good Rate, Total Value, Last Active, and Total Orders." },
      { text: "Use the search bar to filter by alias, and the separate Last Active and Joined date ranges to narrow the list. 'Export CSV' downloads exactly the customers currently shown." },
      { text: "Click the eye icon on any customer row to view their detailed profile in a modal." },
      { text: "Customer profiles show alias, join date, order count, tags, and recent activity.", tip: "Use tags (VIP, Repeat) to prioritize high-value customers." },
    ],
  },
  {
    id: "card-rates",
    title: "Viewing & Searching Card Rates",
    icon: CreditCard,
    description: "Monitor live gift card buy and sell rates with granular filtering.",
    roles: ["All Roles"],
    steps: [
      { text: "Navigate to 'Card Rates' from the sidebar." },
      { text: "The header displays the current system Points Rate and Price Control percentage." },
      { text: "The table shows all supported cards with Card Type, Format (Physical/E-Code), Currency, Buy Rate, Sell Rate, and Last Updated." },
      { text: "Use the two independent search boxes to filter: one for Card Type (e.g., 'iTunes') and one for Currency (e.g., 'GBP'). Both filters work simultaneously.", tip: "The dual search lets you quickly find specific combinations like 'Steam' cards in 'USD'." },
      { text: "Rate formulas: Sell Rate = Points Rate × Buy Rate. Buy Rate = Sell Rate × Price Control." },
      { text: "Click 'Refresh' to manually refresh rates — rates also auto-refresh every 60 seconds.", tip: "E-Code rates are typically higher than Physical card rates." },
      { text: "Super Admin and Team Lead: Use the 'Price Push' button to broadcast current popular card prices (Apple, Steam, Razer Gold) to all platform customers." },
    ],
  },
  {
    id: "orders",
    title: "Managing Orders",
    icon: FileText,
    description: "View, search, and track all trade orders and their statuses.",
    roles: ["All Roles"],
    steps: [
      { text: "Navigate to 'Orders' from the sidebar." },
      { text: "The order list shows Alias as the first column, followed by Order ID, Card Type, Denomination, Amount, Rate, Unit Price, Status, and Created time." },
      { text: "Use the search bar to find orders by ID or customer alias." },
      { text: "Filter by order source, the customer's agent and customer tag. Dates everywhere in the panel and in exports are shown as dd-MMM-yyyy HH:mm." },
      { text: "Order statuses include: Settled (complete), Trading (in progress), and Pending Payment (awaiting transfer)." },
      { text: "Orders created from the chat wizard also appear in the chat view's right sidebar for quick reference." },
    ],
  },
  {
    id: "naira-rate",
    title: "Setting the System Points Rate & Price Control",
    icon: DollarSign,
    description: "Update the global NGN/CNY rate and price control used for all order calculations.",
    roles: ["Super Admin", "Team Lead"],
    steps: [
      { text: "Navigate to 'Points Rate' from the sidebar (Super Admin and Team Lead only)." },
      { text: "View the current system rate, denomination, and price control percentage displayed at the top." },
      { text: "Click 'Update' to enter editing mode. Three editable fields appear: New Rate (NGN per CNY), New Denomination, and New Price Control (%)." },
      { text: "Enter a new rate — must be between 99 and 299. Values outside this range will be rejected.", tip: "The rate is validated strictly: below 99 or above 299 triggers an error toast." },
      { text: "Enter a new Price Control percentage — must be between 1.00% and 100.00%." },
      { text: "Provide a reason for the change (e.g., 'Market adjustment', 'Daily update') for audit purposes." },
      { text: "Click 'Save & Broadcast' — the change is immediately broadcast to all active sessions and the Customer App." },
      { text: "A broadcasting indicator shows progress: 'Broadcasting...' then 'All sessions updated'." },
      { text: "Scroll down to see the rate change history with timestamps, old/new values, who made the change, and the reason.", tip: "All new orders will use the updated values. Existing orders retain their locked-in rate." },
    ],
  },
  {
    id: "users",
    title: "Managing Users",
    icon: Users,
    description: "View and manage admin team members, their roles, and statuses.",
    roles: ["Super Admin"],
    steps: [
      { text: "Navigate to 'User Management' from the sidebar (Super Admin only)." },
      { text: "View all admin users with their Name, Email, Role, Status, and Last Login." },
      { text: "Roles include: Super Admin (full access), Team Lead (team oversight), Agent (chat & orders), and Finance (wallet & rates)." },
      { text: "User statuses are shown as Active (online) or Offline." },
      { text: "Use this page to monitor team activity and identify who is currently available." },
    ],
  },
  {
    id: "team",
    title: "Team Dashboard",
    icon: BarChart3,
    description: "Monitor team performance metrics and agent activity in real time.",
    roles: ["Team Lead", "Super Admin"],
    steps: [
      { text: "Navigate to 'Team Dashboard' from the sidebar (Team Lead and Super Admin only)." },
      { text: "The top stats grid shows four KPIs: Active Chats, Online Agents, Orders Today, and Avg Response time." },
      { text: "The Agent Performance table lists each agent with their TTV (Total Trade Volume), TMTV (Total Merchant Trade Volume), active chats, and resolution rate." },
      { text: "TTV and TMTV are now grouped in a single column for compact comparison — the badge color indicates relative performance.", tip: "Use this single-column view to quickly spot agents whose TMTV diverges from TTV." },
      { text: "The Active Escalations panel shows ongoing escalated chats requiring supervisor attention, with the originating agent and the customer alias." },
      { text: "Click any agent row to drill into their full chat history and order log.", tip: "Check the dashboard at the start and end of each shift for best oversight." },
    ],
  },
  {
    id: "volume-ranking",
    title: "Volume Ranking (Bi-Weekly Leaderboard)",
    icon: BarChart3,
    description: "View customer trading rankings by bi-weekly cycle.",
    roles: ["Super Admin", "Team Lead", "Agent"],
    steps: [
      { text: "Navigate to 'Ranking & Rewards' from the sidebar and open the Leaderboard tab." },
      { text: "Use the bi-weekly period selector (24 entries covering the past year) to choose H1 (1st–15th) or H2 (16th–end of month) for any month." },
      { text: "Combine the period filter with From/To DateTimePicker filters for granular slicing within the selected cycle." },
      { text: "The leaderboard ranks customers by trading volume for the period, with achievement icons for the top 3 (gold, silver, bronze)." },
      { text: "Six reward tiers are applied based on volume thresholds — see the Rewards Management section for the exact payout amounts." },
      { text: "Click 'Export CSV' to download the current filtered leaderboard for external reporting.", tip: "Bi-weekly cycles align with the Rewards distribution flow — distribute rewards only after all orders for that period are settled." },
    ],
  },
  {
    id: "team-chat",
    title: "Team Chat & Direct Messages",
    icon: MessagesSquare,
    description: "Internal collaboration channels and 1:1 DMs between admins.",
    roles: ["All Roles"],
    steps: [
      { text: "Navigate to 'Team Chat' from the sidebar to access internal collaboration channels." },
      { text: "Use the channel list on the left to switch between team channels and 1:1 direct messages with other admins." },
      { text: "Message bubbles are color-coded by sender role (Super Admin, Team Lead, Agent, Finance) for at-a-glance attribution." },
      { text: "System notifications appear automatically for key events: escalations and reward distributions." },
      { text: "Unread badges on the channel list and sidebar item indicate new messages.", tip: "Use Team Chat for sensitive coordination — it is not visible to customers." },
    ],
  },
  {
    id: "transaction-pin",
    title: "Transaction PIN (Sensitive Operations)",
    icon: KeyRound,
    description: "Configure and use the 6-digit PIN required for sensitive actions.",
    roles: ["All Roles"],
    steps: [
      { text: "Sensitive operations — fund adjustments, ranking reward distribution, and other financial actions — require a 6-digit Transaction PIN." },
      { text: "Set or change your PIN from your Admin Profile page under the Transaction PIN section." },
      { text: "Super Admin: You can configure the platform-wide PIN policy and reset other admins' PINs from the Profile page." },
      { text: "When prompted, enter your 6-digit PIN. The action is only committed after a successful PIN match.", tip: "PIN entry is gated by a fundPinStep modal — never share your PIN with anyone." },
      { text: "All PIN-protected actions are logged with the admin alias, action type, and timestamp for audit." },
    ],
  },
  {
    id: "ip-restrictions",
    title: "IP & Country Restrictions",
    icon: Globe,
    description: "Control access by IP address and geographic location.",
    roles: ["Super Admin"],
    steps: [
      { text: "Navigate to 'IP & Country' from the sidebar (Super Admin only)." },
      { text: "The page has two sections: Country Rules and IP Address Rules, each with Allow/Block mode." },
      { text: "Add country rules by selecting a country and choosing whether to allow or block access." },
      { text: "Add IP rules using CIDR notation (e.g., 192.168.1.0/24) with a descriptive label." },
      { text: "Toggle individual rules on/off using the switch without deleting them." },
      { text: "An audit log at the bottom tracks all changes with timestamps and the admin who made them.", tip: "Test new IP restrictions carefully — blocking the wrong range can lock out legitimate users." },
    ],
  },
  {
    id: "sensitive-words",
    title: "Sensitive Words Filter",
    icon: Shield,
    description: "Manage word filters for chat content moderation.",
    roles: ["Super Admin"],
    steps: [
      { text: "Navigate to 'Sensitive Words' from the sidebar (Super Admin only)." },
      { text: "Words are categorized into three types: Profanity, Competitor, and PII Pattern." },
      { text: "Each word has a detection mode: 'Exact' (whole word match) or 'Partial' (substring match)." },
      { text: "Add new words by entering the word, selecting a category and detection mode, then clicking 'Add'." },
      { text: "Edit or delete existing words using the pencil and trash icons on each row." },
      { text: "Use the search bar and category filter to find specific words quickly.", tip: "Use 'Partial' mode for PII patterns (e.g., 'credit card number') and 'Exact' mode for specific competitor names." },
      { text: "Bulk import words from a .txt file (one word per line) using the Upload button." },
    ],
  },
  {
    id: "api-config",
    title: "Settings & WA Gateway Config",
    icon: Globe,
    description: "Welcome message, registration support and WhatsApp gateway policy.",
    roles: ["Super Admin"],
    steps: [
      { text: "Navigate to 'Settings' from the sidebar (Super Admin only)." },
      { text: "Choose the agent who receives customers that are not registered yet, and write the introduction message customers see. A live preview shows the result." },
      { text: "Save your changes — they stay in place as you move between pages." },
      { text: "WhatsApp gateway health and warm-up policy are on the separate 'WA Gateway Config' page; linked numbers are under 'WhatsApp Sessions'.", tip: "The maintenance banner you set appears above admin pages only — the website no longer shows it." },
    ],
  },
  {
    id: "broadcast",
    title: "Notifications & Popups",
    icon: Bell,
    description: "Send announcements to the customer app's inbox and pop-ups.",
    roles: ["Super Admin"],
    steps: [
      { text: "Navigate to 'Notifications' (inbox messages) or 'Popups' (announcements shown when a screen opens) from the sidebar." },
      { text: "Create a campaign with its title, message and optional image." },
      { text: "Choose the audience: all customers, customer tags, filters, or a customer list uploaded as a CSV of aliases.", tip: "Download the template first — the upload checks every alias, removes duplicates and enforces the file limits." },
      { text: "With the filters option, a single number N matches from N up to but not including N+1; a range A–B matches from A up to but not including B+1." },
      { text: "Send now or schedule it. Scheduled times are read as UTC+4." },
      { text: "Customers see notifications on the Notifications page behind the bell on Home, in both app versions. In the new app they are grouped under Today and Earlier with category filters." },
    ],
  },
  {
    id: "roles",
    title: "Understanding Role-Based Access",
    icon: Shield,
    description: "Learn what each admin role can see and do.",
    roles: ["All Roles"],
    steps: [
      { text: "Super Admin: Full access to every page, including Quick Replies, User Management, IP & Country, Sensitive Words, Content Reports, Settings, WhatsApp Sessions, WA Gateway Config, App Versions, Popups, Notifications, Event Tracking, Trading Analytics and ranking reward distribution." },
      { text: "Team Lead: App Messages, WhatsApp, Team Chat, Customers, Customer Tags, Card Rates, Card Rates Images, Orders, Withdrawals, Transfers, Points Rate, Team Dashboard, Ranking & Rewards and both guides." },
      { text: "Agent: App Messages, WhatsApp, Team Chat, Customers, Card Rates, Orders and Ranking & Rewards — focused on customer interaction and order processing." },
      { text: "Finance: Team Chat, Orders, Platform Wallet, Withdrawals, Transfers and Points Rate. No access to Ranking & Rewards." },
      { text: "Use the 'View as' switcher at the bottom of the sidebar to preview the experience for each role.", tip: "The 'View as' switcher is for demo purposes — in production, roles are assigned by a Super Admin." },
      { text: "Navigation items are hidden based on your role. You can also hide or show the whole menu, and drag wide tables sideways to scroll them." },
    ],
  },
  {
    id: "wallets",
    title: "Platform Wallet, Withdrawals & Transfers",
    icon: DollarSign,
    description: "View balances, review withdrawals and transfers, and export data.",
    roles: ["Super Admin", "Team Lead", "Finance"],
    steps: [
      { text: "'Platform Wallet' (Super Admin and Finance) shows balances and transactions. Each customer's balance is split into Trading Balance and Rewards Balance." },
      { text: "Filter transactions by type and by From/To date and time, then click 'Export CSV' to download what is shown." },
      { text: "'Withdrawals' and 'Transfers' (Super Admin, Team Lead and Finance) list customer withdrawals and bank transfers." },
      { text: "Enter your filters, then click 'Search' to apply them or 'Clear' to reset — nothing changes until you search." },
      { text: "Customer withdrawals must be between 8,000 and 790,000 points each.", tip: "Total Balance = Trading Balance + Rewards Balance. Both are maintained independently." },
    ],
  },
  {
    id: "rewards",
    title: "Ranking & Rewards",
    icon: BarChart3,
    description: "Distribute ranking rewards, review New User rewards and monitor all reward activity.",
    roles: ["Super Admin", "Team Lead", "Agent"],
    steps: [
      { text: "Navigate to 'Ranking & Rewards' from the sidebar (not available to Finance)." },
      { text: "Summary cards show Total Rewards Paid, New User Rewards, Ranking Rewards and Referral Rewards." },
      { text: "The page has three tabs: Leaderboard, Reward Records and New User." },
      { text: "Reward Records lists every paid reward. Filter by alias, date range and type — Ranking, Referral or New User — and export the result.", tip: "Only approved New User claims count as paid. Claims that are pending review or rejected are left out of the totals and records." },
      { text: "Ranking rewards are distributed manually by a Super Admin: click 'Distribute Ranking Rewards', pick the bi-weekly period (1st–15th or 16th–month end) and confirm with your Transaction PIN." },
      { text: "Distribution is blocked while any order in that period is still open; the pending orders are listed so you can follow up." },
      { text: "Referral rewards are automatic. The referral settings let you pause the auto-credit bonus." },
    ],
  },
  {
    id: "new-user-reward",
    title: "New User 7-Day Trading Reward",
    icon: BarChart3,
    description: "Set the App-only welcome-bonus rules, follow customer progress and review claims.",
    roles: ["Super Admin", "Team Lead", "Agent"],
    steps: [
      { text: "Open 'Ranking & Rewards' and choose the New User tab." },
      { text: "This reward is for App users only — WhatsApp users and WhatsApp orders are excluded from eligibility, progress and claims." },
      { text: "'Activity rules' switches the activity on or off and sets the days after registration and the reward for each milestone. Click 'Save rules', or 'Discard' to undo.", tip: "Default milestones: first successful transaction 1,000; totals of 50,000 → 1,500; 150,000 → 2,000; 350,000 → 4,000; 700,000 → 7,000 — up to 15,500 per new user. Rule changes apply to rewards not yet claimed." },
      { text: "'User transaction progress' lists each participant with their registration date, activity end, successful total, orders and credited amount. Search by customer alias." },
      { text: "Open a customer to see 'Reward progress': each milestone's status as the customer sees it, and their qualifying orders." },
      { text: "Only successful App orders count, and they are picked up automatically from App orders created by agents — no extra step is needed." },
      { text: "'Reward claim records' lists every claim. Review pending claims and approve or reject them; an approved claim is credited to the customer and added to the main totals." },
      { text: "After the 7 days, milestones a customer reached but did not claim show as Expired, and unreached ones as Not Qualified.", tip: "A rejected first-trade claim does not block later milestones, and its trade amount still counts." },
    ],
  },
  {
    id: "card-rate-images",
    title: "Card Rates Images",
    icon: Image,
    description: "Card images and section colours used in the new customer app.",
    roles: ["Super Admin", "Team Lead"],
    steps: [
      { text: "Navigate to 'Card Rates Images' from the sidebar." },
      { text: "Each row is a card type with its image, status and last update. A row covers every card whose name starts with it — 'iTunes' covers iTunes US and iTunes UK." },
      { text: "Filter by Card Type Name and Status, then 'Search' or 'Reset'. Use the page controls below the table to move between pages or change rows per page." },
      { text: "Click 'Add Card Image' or 'Edit' to upload an image, set the 'Trend section shade' and 'Estimate section shade', and switch the record Active or off. A preview shows both sections." },
      { text: "The trend shade colours the Home rate section, graph line and markers; the estimate shade colours the Rate Calculator's Estimated Points section.", tip: "The 'default' record is used when a card has no image of its own. It is always active and cannot be deleted." },
      { text: "'Card Rates Mobile Settings' at the top saves a Gift card, Currency, Card type and the 'Card Rates graph' switch. These are admin settings only — they do not change the customer Home screen." },
    ],
  },
  {
    id: "customer-tags",
    title: "Customer Tags",
    icon: Tags,
    description: "Manage the tags used on customers and in audiences.",
    roles: ["Super Admin", "Team Lead"],
    steps: [
      { text: "Navigate to 'Customer Tags' from the sidebar." },
      { text: "Each tag has a label, a colour, an order and an active switch." },
      { text: "Add, edit, reorder or deactivate tags. Only active tags are offered when tagging a customer in a chat." },
      { text: "Tags are also available as filters on Orders and as audiences for Notifications and Popups.", tip: "Deactivate a tag rather than deleting it if customers already carry it." },
    ],
  },
  {
    id: "search",
    title: "Using Global Search",
    icon: Search,
    description: "Quickly find customers, orders, and card rates.",
    roles: ["All Roles"],
    steps: [
      { text: "Click on the search bar in the top header (visible on all pages)." },
      { text: "Type a customer alias (e.g., 'A7X3KP'), order ID, or card type." },
      { text: "Recent searches appear immediately for quick access." },
      { text: "Results are grouped by category: Customers, Orders, and Card Rates — each with relevant badges." },
      { text: "Click on any result to navigate directly to that customer's chat, order list, or card rates page." },
    ],
  },
];

export default function AdminGuide() {
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(["messages"]));

  const toggleSection = (id: string) => {
    setExpandedSections(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const expandAll = () => setExpandedSections(new Set(guides.map(g => g.id)));
  const collapseAll = () => setExpandedSections(new Set());

  return (
    <AdminLayout>
      <div className="p-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h1 className="font-heading text-xl font-bold">Admin User Guide</h1>
              <p className="text-sm text-muted-foreground">Step-by-step instructions for every feature in the admin panel</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={expandAll} className="text-xs text-accent hover:underline">Expand All</button>
            <span className="text-xs text-muted-foreground">|</span>
            <button onClick={collapseAll} className="text-xs text-accent hover:underline">Collapse All</button>
          </div>
        </div>

        {/* Quick nav */}
        <div className="flex flex-wrap gap-2 mb-6">
          {guides.map(g => (
            <button
              key={g.id}
              onClick={() => {
                setExpandedSections(prev => new Set(prev).add(g.id));
                document.getElementById(`guide-${g.id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-muted hover:bg-accent/10 hover:text-accent transition-colors font-medium"
            >
              {g.title}
            </button>
          ))}
        </div>

        {/* Guide sections */}
        <div className="space-y-3">
          {guides.map(guide => {
            const isExpanded = expandedSections.has(guide.id);
            const Icon = guide.icon;
            return (
              <div key={guide.id} id={`guide-${guide.id}`} className="border rounded-xl bg-card overflow-hidden">
                <button
                  onClick={() => toggleSection(guide.id)}
                  className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-muted/30 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-accent" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold">{guide.title}</h3>
                      {guide.roles.map(r => (
                        <span key={r} className="text-[9px] px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground font-medium">{r}</span>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{guide.description}</p>
                  </div>
                  {isExpanded ? <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" /> : <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />}
                </button>

                {isExpanded && (
                  <div className="px-5 pb-5 pt-1">
                    <div className="ml-4 border-l-2 border-accent/20 pl-5 space-y-3">
                      {guide.steps.map((step, i) => (
                        <div key={i} className="relative">
                          <div className="absolute -left-[27px] top-1 w-5 h-5 rounded-full bg-accent/10 flex items-center justify-center">
                            <span className="text-[9px] font-bold text-accent">{i + 1}</span>
                          </div>
                          <p className="text-sm text-foreground/90 leading-relaxed">{step.text}</p>
                          {step.tip && (
                            <div className="mt-1.5 flex items-start gap-1.5 text-xs text-accent bg-accent/5 rounded-md px-3 py-2">
                              <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                              <span><strong>Tip:</strong> {step.tip}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AdminLayout>
  );
}
