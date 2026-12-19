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
    const fail = () => router.replace("/login?error=callback");
    (async () => {
      const sb = supabase();
      const hash = params.get("token_hash");
      const type = params.get("type");
      const code = params.get("code");
      if (params.get("error") || params.get("error_description")) return fail();
      if (hash && (type === "magiclink" || type === "email" || type === "recovery" || type === "email_change" || type === "signup")) {
        const { error } = await sb.auth.verifyOtp({ token_hash: hash, type });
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
      if (!data.session || data.session.user.is_anonymous) return next === "/account" ? router.replace("/account") : fail();
      await mergeGuest();
      router.replace(next);
    })().catch(fail);
  }, [params, router]);

  return <p role="status">กำลังเข้าสู่ระบบ…</p>;
}
