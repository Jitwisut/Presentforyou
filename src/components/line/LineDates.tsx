"use client";
import { Days } from "@/components/PushSettings";
import { useAccount } from "@/lib/account";
import LineNotify from "./LineNotify";

/** LINE's own browser has no device notifications, so this is where its visitors keep their special days. */
export default function LineDates() {
  const account = useAccount();
  return (
    <>
      <LineNotify />
      {account && !account.guest && (
        <section aria-labelledby="days-title" className="sticker bg-white p-4">
          <h2 id="days-title" className="font-display text-lg font-bold">วันที่จดไว้</h2>
          <Days />
        </section>
      )}
    </>
  );
}
