import type { Metadata } from "next";
import { NotificationMarqueeView } from "@/components/features/settings/notification-marquee-view";

export const metadata: Metadata = { title: "Add Notification Marquee" };

export default function AddNotificationMarqueePage() {
  return <NotificationMarqueeView />;
}
