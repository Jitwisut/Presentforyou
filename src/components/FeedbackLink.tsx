"use client";

import Link, { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";
import type { ComponentProps } from "react";

function NavigationStatus() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <>
      <span hidden data-navigating />
      {createPortal(
        <div role="status" className="navigation-status">
          <span className="spinner" aria-hidden />
          กำลังเปิดหน้า…
        </div>,
        document.body,
      )}
    </>
  );
}

export default function FeedbackLink({ children, ...props }: ComponentProps<typeof Link>) {
  return <Link {...props}>{children}<NavigationStatus /></Link>;
}
