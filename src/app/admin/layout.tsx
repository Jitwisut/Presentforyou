import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ผู้ดูแลระบบ — presentforyou",
  robots: { index: false, follow: false },
};

export default function AdminRoot({ children }: LayoutProps<"/admin">) {
  return children;
}
