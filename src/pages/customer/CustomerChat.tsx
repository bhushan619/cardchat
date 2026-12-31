import { formatDateTime } from "@/lib/dateTime";
import { useEffect, useState } from "react";
import RateAgentChat from "@/components/customer/home/RateAgentChat";
import { customerVersion } from "@/lib/customerNavigation";
import { useLocation, useSearchParams } from "react-router-dom";
import CustomerLayout from "@/components/customer/CustomerLayout";
import CustomerChatView from "@/pages/customer/CustomerChatView";
import { MessageCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { ChatsV2 } from "@/components/customer/v2/ChatsAgentsV2";
import { customerContacts } from "@/data/mock";
import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";
import OutreachChatView, { OUTREACH_CHAT_ID, useOutreachChatRow } from "@/components/customer/OutreachChatView";

const chatList = [
  { id: "1", name: "CardChat Support", lastMsg: "Cards verified ✅ Order created.", time: "10:38 AM", unread: 1, hasOrder: true },
  { id: "2", name: "Agent Mike", lastMsg: "How can I help you today?", time: "Yesterday", unread: 0, hasOrder: false },
];

export default function CustomerChat() {
  const location = useLocation();
  const { navigate } = useCustomerNavigation();
  const outreachRow = useOutreachChatRow();
  const chats = outreachRow ? [outreachRow, ...chatList] : chatList;
  const agentChatId = (location.state as any)?.chatId ?? null;
  const [params, setParams] = useSearchParams();
  const v2 = customerVersion(location.pathname, location.search) === "v2";
  const [legacyChat, setLegacyChat] = useState<string | null>(agentChatId);
  const selectedChat = v2 ? params.get("conversation") ?? agentChatId : legacyChat;
  const setSelectedChat = (id: string | null) => {
    if (!v2) { setLegacyChat(id); return; }
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (id) next.set("conversation", id); else next.delete("conversation");
      return next;
    });
  };
  useEffect(() => {
    if (v2 && agentChatId && !params.has("conversation")) {
      setParams((previous) => {
        const next = new URLSearchParams(previous);
        next.set("conversation", String(agentChatId));
        return next;
      }, { replace: true });
    }
  }, [v2, agentChatId, params, setParams]);

  const rateState = location.state as any;
  if (rateState?.supportAgent) {
    if (v2) return <RateAgentChat agent={rateState.supportAgent} support supportOrderId={rateState.supportOrderId} />;
    return <CustomerChatView agentName={rateState.supportAgent} onBack={() => navigate("/customer/chat", { replace: true, state: null })} />;
  }
  if (customerVersion(location.pathname, location.search) === "v2" && rateState?.v2Agent && (rateState?.v2Rate || rateState?.v2Card || rateState?.v2Order)) {
    return <RateAgentChat rate={rateState.v2Rate} card={rateState.v2Card} order={rateState.v2Order} agent={rateState.v2Agent} />;
  }

  if (selectedChat === OUTREACH_CHAT_ID) {
    return <OutreachChatView onBack={() => setSelectedChat(null)} />;
  }

  if (selectedChat) {
    return <CustomerChatView onBack={() => {
      if (v2 && agentChatId) navigate("/customer/chat", { replace: true, state: null });
      else setSelectedChat(null);
    }} />;
  }

  if (customerVersion(location.pathname, location.search) === "v2") {
    return (
      <CustomerLayout>
        <ChatsV2
          chats={chats}
          active={customerContacts.filter(c => c.status === "online").map(c => ({ id: c.id, name: c.name, tier: "online" as const, blocked: false }))}
          onOpen={setSelectedChat}
          onAgent={(agent) => navigate(`/customer/agent/${agent.id}`)}
        />
      </CustomerLayout>
    );
  }

  return (
    <CustomerLayout>
      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="font-heading text-xl font-bold">Chats</h1>
          <MessageCircle className="w-5 h-5 text-muted-foreground" />
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search messages..." className="pl-10 bg-muted border-0" />
        </div>
        <div className="space-y-1">
          {chats.map(chat => (
            <button
              key={chat.id}
              onClick={() => setSelectedChat(chat.id)}
              className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-muted transition-colors text-left"
            >
              <div className="w-11 h-11 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                <span className="text-accent font-bold text-sm">{chat.name[0]}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{chat.name}</p>
                  <span className="text-[10px] text-muted-foreground">{formatDateTime(chat.time)}</span>
                </div>
                <div className="flex items-center justify-between mt-0.5">
                  <p className="text-xs text-muted-foreground truncate pr-2">{chat.lastMsg}</p>
                  {chat.unread > 0 && (
                    <span className="w-5 h-5 rounded-full bg-accent text-accent-foreground text-[10px] flex items-center justify-center shrink-0">{chat.unread}</span>
                  )}
                </div>
                {chat.hasOrder && (
                  <span className="inline-block mt-1 text-[10px] text-warning font-medium bg-warning/10 px-2 py-0.5 rounded-full">📌 Active Order</span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    </CustomerLayout>
  );
}
