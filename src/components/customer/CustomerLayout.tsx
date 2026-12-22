import { ReactNode, useCallback, useEffect, useState } from "react";
import { Home, MessageCircle, MessageSquareText, Users, User, Shield } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import BeginnerGuide, { guideSteps } from "./BeginnerGuide";
import NotificationPermissionBar from "./NotificationPermissionBar";
import PopupOverlay from "./PopupOverlay";
import { CURRENT_CUSTOMER_ALIAS } from "@/lib/vipCustomers";
import type { PopupScreen } from "@/lib/popups";

const screenForPath = (path: string): PopupScreen => {
  if (path.startsWith("/customer/chat")) return "Chat";
  if (path.startsWith("/customer/reward")) return "Rewards";
  if (path.startsWith("/customer/ranking")) return "Ranking";
  if (path.startsWith("/customer/me")) return "Settings";
  return "Home";
};


const tabs = [
  { id: "home", label: "Home", icon: Home, path: "/customer" },
  { id: "chat", label: "Chat", icon: MessageCircle, path: "/customer/chat" },
  { id: "contacts", label: "Contacts", icon: Users, path: "/customer/contacts" },
  { id: "me", label: "Me", icon: User, path: "/customer/me" },
];

const GUIDE_DONE_KEY = "beginner_guide_done";
const GUIDE_STEP_KEY = "beginner_guide_step";

const getInitialGuideStep = () => {
  const raw = Number(localStorage.getItem(GUIDE_STEP_KEY) ?? "0");
  if (!Number.isFinite(raw)) return 0;
  return Math.min(Math.max(raw, 0), guideSteps.length - 1);
};

export default function CustomerLayout({ children }: { children: ReactNode }) {
  const { navigate, destination, version } = useCustomerNavigation();
  const location = useLocation();
  const activeTab = tabs.find(t => t.id !== "home" && location.pathname.startsWith(t.path))?.id || "home";

  const [showGuide, setShowGuide] = useState(() => version === "v1" && !localStorage.getItem(GUIDE_DONE_KEY));
  const [guideStep, setGuideStep] = useState(() => version === "v1" ? getInitialGuideStep() : 0);

  useEffect(() => {
    if (!showGuide || version === "v2") return;
    const expectedPath = guideSteps[guideStep]?.path && destination(guideSteps[guideStep].path);
    if (expectedPath && `${location.pathname}${location.search}` !== expectedPath) {
      navigate(expectedPath, { replace: true });
    }
  }, [guideStep, location.pathname, location.search, version, showGuide]);

  const handleGuideComplete = useCallback(() => {
    setShowGuide(false);
    setGuideStep(0);
    localStorage.setItem(GUIDE_DONE_KEY, "1");
    localStorage.removeItem(GUIDE_STEP_KEY);
    navigate("/customer", { replace: true });
  }, [navigate]);

  const handleGuideNext = useCallback(() => {
    if (guideStep >= guideSteps.length - 1) {
      handleGuideComplete();
      return;
    }

    const nextStep = guideStep + 1;
    setGuideStep(nextStep);
    localStorage.setItem(GUIDE_STEP_KEY, String(nextStep));
    navigate(guideSteps[nextStep].path, { replace: true });
  }, [guideStep, handleGuideComplete, navigate]);

  return (
    <div className="relative flex flex-col h-[100dvh] max-w-md mx-auto bg-background border-x">
      <NotificationPermissionBar />
      <div className="flex items-center justify-between border-b px-4 py-1.5 text-[11px] text-muted-foreground">
        <span>Customer App {version.toUpperCase()}</span>
        <Link to="/" className="font-medium text-accent">Switch version</Link>
      </div>
      <div className={`flex-1 overflow-y-auto ${version === "v2" && location.pathname !== "/customer/home-v2" && location.pathname !== "/customer" ? "v2-main-shade" : ""}`}>{children}</div>

      <nav aria-label="Customer navigation" data-v2-tour="navigation" className={version === "v2" ? "relative z-20 mx-5 mb-6 mt-3 flex h-16 shrink-0 items-center justify-between rounded-full border bg-card p-2 shadow-lg" : "relative z-50 flex items-center justify-around border-t bg-card py-2 px-2 shrink-0"}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            aria-label={tab.label}
            aria-current={activeTab === tab.id ? "page" : undefined}
            onClick={() => navigate(tab.path)}
            className={version === "v2" ? `flex h-12 items-center justify-center gap-2 rounded-full transition-colors ${activeTab === tab.id ? "bg-primary px-4 font-bold text-primary-foreground" : "w-12 text-muted-foreground hover:bg-secondary"}` : `tab-bar-item py-1.5 px-3 ${activeTab === tab.id ? "active" : ""}`}
          >
            {version === "v2" && tab.id === "chat" ? <MessageSquareText className="h-6 w-6" /> : version === "v2" && tab.id === "me" ? <span className="relative h-6 w-6"><Shield className="h-6 w-6" /><User className="absolute left-1.5 top-1 h-3 w-3" /></span> : <tab.icon className={version === "v2" ? "h-6 w-6" : "w-5 h-5"} />}
            {(version === "v1" || activeTab === tab.id) && <span>{tab.label}</span>}
          </button>
        ))}
      </nav>
      {showGuide && version === "v1" && (
        <BeginnerGuide
          step={guideStep}
          onNext={handleGuideNext}
          onSkip={handleGuideComplete}
        />
      )}
      {(!showGuide || version === "v2") && <PopupOverlay screen={screenForPath(location.pathname)} alias={version === "v2" ? CURRENT_CUSTOMER_ALIAS : undefined} />}
    </div>
  );
}
