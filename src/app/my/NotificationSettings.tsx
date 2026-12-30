import PushSettings from "@/components/PushSettings";
import LineNotify from "@/components/line/LineNotify";

// Both channels decide independently whether this browser and account can use them.
export default function NotificationSettings() {
  return (
    <details className="mb-5 hidden has-[section]:block">
      <summary className="min-h-11 cursor-pointer rounded-xl border border-ink/30 bg-white px-4 py-3 font-bold">
        ตั้งค่าการแจ้งเตือนและวันสำคัญ
      </summary>
      <div className="mt-3 space-y-3">
        <PushSettings />
        <LineNotify quiet />
      </div>
    </details>
  );
}
