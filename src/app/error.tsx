"use client";
import { Recovery } from "@/components/Recovery";

export default function PageError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return <Recovery reset={retry} code={error.digest} />;
}
