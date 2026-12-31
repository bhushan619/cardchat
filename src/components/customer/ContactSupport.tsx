import { AgentHelpSheet } from "@/components/customer/CardUnavailable";
import { useCustomerNavigation } from "@/hooks/useCustomerNavigation";

/** Shared support entry: pick an online agent, then open that agent's support chat. */
export default function ContactSupportSheet({ orderId, onClose }: { orderId?: string; onClose: () => void }) {
  const { navigate } = useCustomerNavigation();
  return (
    <AgentHelpSheet
      title="Contact Support"
      text={orderId ? `Choose an agent for help with order ${orderId}.` : "Choose an agent and we’ll help you."}
      closeLabel="Close agent list"
      onClose={onClose}
      onChat={(agent) => navigate("/customer/chat", { state: { supportAgent: agent, supportOrderId: orderId } })}
    />
  );
}
