import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminRoleProvider } from "@/contexts/AdminRoleContext";
import { AdminLangProvider } from "@/contexts/AdminLangContext";
import { ThemeProvider } from "@/hooks/use-theme";
import Index from "./pages/Index";

import Landing from "./pages/Landing";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import DeleteAccount from "./pages/DeleteAccount";
import NotFound from "./pages/NotFound";

// Customer App
import CustomerAuth from "./pages/customer/CustomerAuth";
import CustomerAuthV2 from "./pages/customer/CustomerAuthV2";
import CustomerSupportChat from "./pages/customer/CustomerSupportChat";
import CustomerHome from "./pages/customer/CustomerHome";
import CustomerHomeV2 from "./pages/customer/CustomerHomeV2";
import CustomerFavoritesV2 from "./pages/customer/CustomerFavoritesV2";
import CustomerSellV2 from "./pages/customer/CustomerSellV2";
import CustomerChat from "./pages/customer/CustomerChat";
import CustomerContacts from "./pages/customer/CustomerContacts";
import CustomerMe from "./pages/customer/CustomerMe";
import CustomerGuide from "./pages/customer/CustomerGuide";
import AgentProfile from "./pages/customer/AgentProfile";
import CustomerRewards from "./pages/customer/CustomerRewards";
import CustomerRanking from "./pages/customer/CustomerRanking";
import CustomerRankingV2 from "./pages/customer/CustomerRankingV2";
import CustomerMeV2 from "./pages/customer/CustomerMeV2";
import CustomerNotificationsV2 from "./pages/customer/CustomerNotificationsV2";
import CustomerVersionTheme from "./components/customer/CustomerVersionTheme";

// Admin Panel
import AdminLogin from "./pages/admin/AdminLogin";
import AdminSetPassword from "./pages/admin/AdminSetPassword";
import AdminForgotPassword from "./pages/admin/AdminForgotPassword";
import AdminResetPassword from "./pages/admin/AdminResetPassword";
import AdminMessages from "./pages/admin/AdminMessages";
import AdminWhatsApp from "./pages/admin/AdminWhatsApp";
import AdminChatView from "./pages/admin/AdminChatView";
import AdminCardRates from "./pages/admin/AdminCardRates";
import AdminCardRateImages from "./pages/admin/AdminCardRateImages";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminNairaRate from "./pages/admin/AdminNairaRate";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminTeam from "./pages/admin/AdminTeam";
import AdminApiConfig from "./pages/admin/AdminApiConfig";
import AdminWaGatewayConfig from "./pages/admin/AdminWaGatewayConfig";
import AdminGuide from "./pages/admin/AdminGuide";
import AdminIpRestrictions from "./pages/admin/AdminIpRestrictions";
import AdminCustomerGuide from "./pages/admin/AdminCustomerGuide";
import AdminSensitiveWords from "./pages/admin/AdminSensitiveWords";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminWallets from "./pages/admin/AdminWallets";
import NewUserRewardFloat from "./components/customer/NewUserRewardFloat";
import CustomerRewardV2 from "./pages/customer/CustomerRewardV2";
import AdminWithdrawals from "./pages/admin/AdminWithdrawals";
import AdminTransfers from "./pages/admin/AdminTransfers";
import AdminDirectTransfers from "./pages/admin/AdminDirectTransfers";
import AdminTeamChat from "./pages/admin/AdminTeamChat";
import AdminProfile from "./pages/admin/AdminProfile";
import AdminRewards from "./pages/admin/AdminRewards";
import AdminScreensGallery from "./pages/admin/AdminScreensGallery";
import AdminWhatsAppSessions from "./pages/admin/AdminWhatsAppSessions";
import AdminAppVersions from "./pages/admin/AdminAppVersions";
import AdminContentReports from "./pages/admin/AdminContentReports";
import AdminEventTracking from "./pages/admin/AdminEventTracking";
import AdminPopups from "./pages/admin/AdminPopups";
import AdminCustomerTags from "./pages/admin/AdminCustomerTags";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminQuickReplies from "./pages/admin/AdminQuickReplies";
import AdminTradingAnalytics from "./pages/admin/AdminTradingAnalytics";

const queryClient = new QueryClient();

const App = () => (
  <ThemeProvider defaultTheme="dark">
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <AdminLangProvider>
          <BrowserRouter>
            <CustomerVersionTheme />
            <NewUserRewardFloat />
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/landing" element={<Landing />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="/terms" element={<Terms />} />
              <Route path="/delete-account" element={<DeleteAccount />} />

              {/* Customer App */}
              <Route path="/customer/auth" element={<CustomerAuth />} />
              <Route path="/customer/auth-v2" element={<CustomerAuthV2 />} />
              <Route path="/customer/support-chat" element={<CustomerSupportChat />} />
              <Route path="/customer" element={<CustomerHome />} />
              <Route path="/customer/home-v2" element={<CustomerHomeV2 />} />
              <Route path="/customer/favorites-v2" element={<CustomerFavoritesV2 />} />
              <Route path="/customer/sell-v2" element={<CustomerSellV2 />} />
              <Route path="/customer/chat" element={<CustomerChat />} />
              <Route path="/customer/contacts" element={<CustomerContacts />} />
              <Route path="/customer/me" element={<CustomerMe />} />
              <Route path="/customer/guide" element={<CustomerGuide />} />
              <Route path="/customer/agent/:id" element={<AgentProfile />} />
              <Route path="/customer/rewards" element={<CustomerRewards />} />
              <Route path="/customer/ranking" element={<CustomerRanking />} />
              <Route path="/customer/ranking-v2" element={<CustomerRankingV2 />} />
              <Route path="/customer/me-v2" element={<CustomerMeV2 />} />
              <Route path="/customer/notifications" element={<CustomerNotificationsV2 />} />
              <Route path="/customer/notifications-v2" element={<CustomerNotificationsV2 />} />
              <Route path="/customer/reward-v2" element={<CustomerRewardV2 />} />

              {/* Admin Login */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/set-password" element={<AdminSetPassword />} />
              <Route path="/admin/forgot-password" element={<AdminForgotPassword />} />
              <Route path="/admin/reset-password" element={<AdminResetPassword />} />

              {/* Admin Panel - wrapped in role provider */}
              <Route path="/admin" element={<AdminRoleProvider><AdminMessages /></AdminRoleProvider>} />
              <Route path="/admin/whatsapp" element={<AdminRoleProvider><AdminWhatsApp /></AdminRoleProvider>} />
              <Route path="/admin/chat/:id" element={<AdminRoleProvider><AdminChatView /></AdminRoleProvider>} />
              <Route path="/admin/card-rates" element={<AdminRoleProvider><AdminCardRates /></AdminRoleProvider>} />
              <Route path="/admin/card-rate-images" element={<AdminRoleProvider><AdminCardRateImages /></AdminRoleProvider>} />
              <Route path="/admin/orders" element={<AdminRoleProvider><AdminOrders /></AdminRoleProvider>} />
              <Route path="/admin/naira-rate" element={<AdminRoleProvider><AdminNairaRate /></AdminRoleProvider>} />
              <Route path="/admin/users" element={<AdminRoleProvider><AdminUsers /></AdminRoleProvider>} />
              <Route path="/admin/team" element={<AdminRoleProvider><AdminTeam /></AdminRoleProvider>} />
              <Route path="/admin/api-config" element={<AdminRoleProvider><AdminApiConfig /></AdminRoleProvider>} />
              <Route path="/admin/wa-gateway-config" element={<AdminRoleProvider><AdminWaGatewayConfig /></AdminRoleProvider>} />
              <Route path="/admin/whatsapp-sessions" element={<AdminRoleProvider><AdminWhatsAppSessions /></AdminRoleProvider>} />
              <Route path="/admin/guide" element={<AdminRoleProvider><AdminGuide /></AdminRoleProvider>} />
              <Route path="/admin/ip-restrictions" element={<AdminRoleProvider><AdminIpRestrictions /></AdminRoleProvider>} />
              <Route path="/admin/customer-guide" element={<AdminRoleProvider><AdminCustomerGuide /></AdminRoleProvider>} />
              <Route path="/admin/sensitive-words" element={<AdminRoleProvider><AdminSensitiveWords /></AdminRoleProvider>} />
              <Route path="/admin/customers" element={<AdminRoleProvider><AdminCustomers /></AdminRoleProvider>} />
              <Route path="/admin/wallets" element={<AdminRoleProvider><AdminWallets /></AdminRoleProvider>} />
              <Route path="/admin/withdrawals" element={<AdminRoleProvider><AdminWithdrawals /></AdminRoleProvider>} />
              <Route path="/admin/transfers" element={<AdminRoleProvider><AdminTransfers /></AdminRoleProvider>} />
              <Route path="/admin/direct-transfer" element={<AdminRoleProvider><AdminDirectTransfers /></AdminRoleProvider>} />
              <Route path="/admin/team-chat" element={<AdminRoleProvider><AdminTeamChat /></AdminRoleProvider>} />
              <Route path="/admin/profile" element={<AdminRoleProvider><AdminProfile /></AdminRoleProvider>} />
              <Route path="/admin/ranking" element={<Navigate to="/admin/rewards" replace />} />
              <Route path="/admin/rewards" element={<AdminRoleProvider><AdminRewards /></AdminRoleProvider>} />
              <Route path="/admin/screens" element={<AdminScreensGallery />} />
              <Route path="/admin/app-versions" element={<AdminRoleProvider><AdminAppVersions /></AdminRoleProvider>} />
              <Route path="/admin/content-reports" element={<AdminRoleProvider><AdminContentReports /></AdminRoleProvider>} />
              <Route path="/admin/event-tracking" element={<AdminRoleProvider><AdminEventTracking /></AdminRoleProvider>} />
              <Route path="/admin/popups" element={<AdminRoleProvider><AdminPopups /></AdminRoleProvider>} />
              <Route path="/admin/customer-tags" element={<AdminRoleProvider><AdminCustomerTags /></AdminRoleProvider>} />
              <Route path="/admin/notifications" element={<AdminRoleProvider><AdminNotifications /></AdminRoleProvider>} />
              <Route path="/admin/quick-replies" element={<AdminRoleProvider><AdminQuickReplies /></AdminRoleProvider>} />
              <Route path="/admin/analytics/trading" element={<AdminRoleProvider><AdminTradingAnalytics /></AdminRoleProvider>} />



              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AdminLangProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
