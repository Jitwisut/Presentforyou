"use client";
import { useEffect } from "react";
import { Recovery } from "@/components/Recovery";
import { reportError } from "@/lib/reportError";

export default function PageError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  // Errors with a digest came from the server and were already logged by instrumentation.ts.
  useEffect(() => {
    if (!error.digest) reportError(error);
  }, [error]);
  return <Recovery reset={retry} code={error.digest} />;
}
