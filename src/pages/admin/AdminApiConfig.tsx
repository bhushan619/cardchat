import { useState } from "react";
import { Lock, MessageCircle, Save } from "lucide-react";
import AdminLayout from "@/components/admin/AdminLayout";
import MaintenanceBannerSettings from "@/components/admin/MaintenanceBannerSettings";
import WelcomeMessageSettings from "@/components/admin/WelcomeMessageSettings";
import TimingSettingsCard from "@/components/admin/TimingSettingsCard";
import { useAdminRole } from "@/contexts/AdminRoleContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getUnregisteredUserAgent, saveUnregisteredUserAgent, unregisteredUserAgents } from "@/lib/unregisteredUserAgent";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { getCustomerIntroductionMessage, isCustomerIntroductionMessageEnabled, saveCustomerIntroductionMessage, setCustomerIntroductionMessageEnabled } from "@/lib/customerIntroductionMessage";

export default function AdminApiConfig() {
  const { role } = useAdminRole();
  const [agentId, setAgentId] = useState(getUnregisteredUserAgent);
  const [savedIntroduction, setSavedIntroduction] = useState(getCustomerIntroductionMessage);
  const [introduction, setIntroduction] = useState(savedIntroduction);
  const [introductionEnabled, setIntroductionEnabled] = useState(isCustomerIntroductionMessageEnabled);

  const canView = role === "super_admin";

  if (!canView) {
    return (
      <AdminLayout>
        <div className="p-6">
          <div className="mx-auto max-w-md rounded-xl border bg-card p-8 text-center">
            <Lock className="mx-auto mb-3 h-6 w-6 text-muted-foreground" />
            <h1 className="mb-1 font-heading text-lg font-bold">Restricted</h1>
            <p className="text-sm text-muted-foreground">Settings are available to Super Admins only.</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6">
        <div className="mx-auto max-w-6xl space-y-6">
          <div>
            <h1 className="font-heading text-2xl font-bold">Settings</h1>
            <p className="mt-1 text-sm text-muted-foreground">Super Admin only · Platform configuration</p>
          </div>

          <MaintenanceBannerSettings />

          <WelcomeMessageSettings />

          <TimingSettingsCard />

          <Card className="overflow-hidden rounded-xl shadow-none">
            <CardHeader className="space-y-2 p-5 pb-4">
              <div className="flex items-center gap-2">
                <MessageCircle className="h-4 w-4 text-primary" />
                <CardTitle className="font-heading text-base">Registration support</CardTitle>
              </div>
              <CardDescription className="text-xs leading-relaxed">
                Agent assignment and introduction message for people who need help signing up.
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-5 p-5 pt-0">
              <div className="space-y-2">
                <label htmlFor="unregistered-user-agent" className="text-sm font-semibold">
                  Select Agent for unregistered users
                </label>
                <Select
                  value={agentId}
                  onValueChange={(value) => {
                    const nextAgentId = value === "none" ? "" : value;
                    setAgentId(nextAgentId);
                    saveUnregisteredUserAgent(nextAgentId);
                    toast.success(nextAgentId ? "Agent selection saved" : "Guest agent selection cleared");
                  }}
                >
                  <SelectTrigger id="unregistered-user-agent" aria-label="Select Agent for unregistered users">
                    <SelectValue placeholder="Select Agent" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No agent selected</SelectItem>
                    {unregisteredUserAgents.map((agent) => (
                      <SelectItem key={agent.id} value={String(agent.id)}>{agent.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  New guest support chats go to this agent. If no agent is selected, customers can't start a support chat. Existing assignments stay unchanged.
                </p>
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border bg-muted/20 p-4">
                <div>
                  <label htmlFor="customer-introduction-enabled" className="text-sm font-semibold">
                    Send introduction message to unregistered users
                  </label>
                  <p className="mt-1 text-xs text-muted-foreground">
                    When switched off, unregistered users do not receive the introduction message.
                  </p>
                </div>
                <Switch
                  id="customer-introduction-enabled"
                  checked={introductionEnabled}
                  onCheckedChange={(checked) => {
                    setIntroductionEnabled(checked);
                    setCustomerIntroductionMessageEnabled(checked);
                    toast.success(checked ? "Introduction message enabled" : "Introduction message disabled");
                  }}
                />
              </div>

              <form
                className="space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  saveCustomerIntroductionMessage(introduction);
                  setSavedIntroduction(introduction);
                  toast.success("Customer introduction message saved");
                }}
              >
                <label htmlFor="customer-introduction-message" className="block text-sm font-semibold">
                  Introduction message
                </label>
                <Textarea
                  id="customer-introduction-message"
                  value={introduction}
                  onChange={(event) => setIntroduction(event.target.value)}
                  placeholder="Enter your introduction message"
                  className="min-h-[150px] resize-y leading-relaxed disabled:bg-muted/40"
                  disabled={!introductionEnabled}
                />
                <p className="text-xs text-muted-foreground">
                  Sent once when a new guest conversation starts. Empty messages are never sent.
                </p>
                <div className="flex flex-col gap-3 pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-[11px] text-muted-foreground">Saved changes apply to new guest conversations only.</p>
                  <Button type="submit" disabled={introduction === savedIntroduction} className="shrink-0 gap-2">
                    <Save className="h-4 w-4" /> Save Message
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
