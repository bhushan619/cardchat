import CustomerLayout from "@/components/customer/CustomerLayout";
import NotificationInbox from "@/components/customer/NotificationInbox";

export default function CustomerNotificationsV2() {
  return <CustomerLayout><NotificationInbox presentation="page" /></CustomerLayout>;
}