"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { mergeGuest } from "@/lib/account";
import { supabase } from "@/lib/supabase";

const safeNext = (n: string | null) => (n && /^\/(?!\/)[\w\-./?=&%#]{0,200}$/.test(n) ? n : "/my");

/** Landing page for email links, Google and LINE: finishes the session, moves a guest's gifts, then continues. */
export default function Callback() {
  const router = useRouter();
  const params = useSearchParams();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const next = safeNext(params.get("next"));
    const fail = () => router.replace("/login?error=callback&next=" + encodeURIComponent(next));
    (async () => {
      const sb = supabase();
      const code = params.get("code");
      if (params.get("error") || params.get("error_description")) return fail();
      if (params.get("line")) {
        // never from the address: a token in a link could be somebody else's account
        const res = await fetch("/api/auth/line/session", { method: "POST" });
        const { token_hash } = (await res.json()) as { token_hash?: string };
        if (!res.ok || !token_hash) return fail();
        const { error } = await sb.auth.verifyOtp({ token_hash, type: "magiclink" });
        if (error) return fail();
      } else {
        // the client exchanges a ?code= on its own while it starts; wait for that, then do it by hand if nothing happened
        let { data } = await sb.auth.getSession();
        if (!data.session && code) {
          await sb.auth.exchangeCodeForSession(code);
          ({ data } = await sb.auth.getSession());
        }
        if (!data.session) return fail();
      }
      const { data } = await sb.auth.getSession();
      if (!data.session || data.session.user.is_anonymous) return fail();
      await mergeGuest();
      router.replace(next);
    })().catch(fail);
  }, [params, router]);

  return <p role="status">กำลังเข้าสู่ระบบ…</p>;
}
