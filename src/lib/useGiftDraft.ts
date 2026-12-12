"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { saveGift, type GiftRow, type GiftType } from "./gifts";
import { supabase } from "./supabase";

interface Draft<P> {
  doc: P;
  giftId: string | null;
  step: number;
}

function readDraft<P>(key: string): Draft<P> | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as Draft<P> : null;
  } catch {
    return null;
  }
}

function writeDraft<P>(key: string, draft: Draft<P>) {
  try {
    localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // Sending works independently of local browser storage.
  }
}

function clearSentDraft(key: string, id: string) {
  try {
    if (readDraft(key)?.giftId === id) localStorage.removeItem(key);
  } catch {
    // The server status will also be checked when the editor is reopened.
  }
}

interface Options<P> {
  key: string;
  type: GiftType;
  path: string;
  editId?: string | null;
  doc: P;
  step: number;
  sentStep: number;
  editStep?: number;
  normalize?: (doc: P, row: GiftRow<P> | null) => P;
  serialize?: (doc: P) => P;
  restore: (doc: P) => void;
  setStep: (step: number) => void;
}

/** A local working copy and the corresponding server row, if one was created. */
export function useGiftDraft<P>({
  key, type, path, editId, doc, step, sentStep, editStep = 0, normalize, serialize, restore, setStep,
}: Options<P>) {
  const router = useRouter();
  const [gift, setGiftState] = useState<GiftRow<P> | null>(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const giftRef = useRef<GiftRow<P> | null>(null);
  const giftId = useRef<string | null>(null);
  const saving = useRef(false);

  const setGift = useCallback((row: GiftRow<P> | null) => {
    giftRef.current = row;
    giftId.current = row?.id ?? null;
    if (row?.status === "sent") clearSentDraft(key, row.id);
    setGiftState(row);
  }, [key]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const draft = editId ? null : readDraft<P>(key);
      const id = editId ?? draft?.giftId;
      let row: GiftRow<P> | null = null;
      let failed = false;
      if (id) {
        try {
          const { data, error } = await supabase().from("gifts").select("*").eq("id", id).eq("type", type).maybeSingle();
          row = data as GiftRow<P> | null;
          failed = !!error;
        } catch {
          failed = true;
        }
      }
      if (!active) return;

      if (editId && row) {
        restore(normalize ? normalize(row.payload, row) : row.payload);
        setGift(row);
        setStep(row.status === "sent" ? sentStep : editStep);
      } else if (editId) {
        setLoadError(failed ? "โหลดของขวัญไม่สำเร็จ ลองรีโหลดหน้าอีกครั้ง" : "ไม่พบของขวัญชิ้นนี้ในของขวัญของฉัน");
      } else if (row?.status === "sent") {
        clearSentDraft(key, row.id);
      } else if (draft?.doc) {
        restore(normalize ? normalize(draft.doc, row) : draft.doc);
        setStep(Math.min(draft.step ?? 0, sentStep - 1));
        setGift(row);
        // Retain the server identity if the lookup failed temporarily.
        if (failed) giftId.current = draft.giftId;
      }
      setReady(true);
    })();
    return () => { active = false; };
  }, [editId, editStep, key, normalize, restore, sentStep, setGift, setStep, type]);

  useEffect(() => {
    if (!ready || editId) return;
    if (gift?.status === "sent") clearSentDraft(key, gift.id);
    else writeDraft(key, { doc: serialize ? serialize(doc) : doc, giftId: giftId.current, step });
  }, [doc, editId, gift, key, ready, serialize, step]);

  const save = async (payload: P, extra: Parameters<typeof saveGift<P>>[3]) => {
    if (!ready || loadError) throw new Error("ยังโหลดของขวัญไม่เสร็จ");
    if (saving.current) throw new Error("กำลังบันทึกของขวัญ ลองใหม่เมื่อบันทึกเสร็จ");
    saving.current = true;
    try {
      const draftOnly = giftRef.current?.status !== "sent";
      const row = await saveGift(giftId.current, type, payload, extra, draftOnly);
      if (row.status === "sent" && draftOnly) {
        // A previous request or another tab already published this draft.
        restore(normalize ? normalize(row.payload, row) : row.payload);
        setStep(sentStep);
      } else if (row.status === "draft" && !editId) {
        // Save the id before the caller starts publishing over the network.
        writeDraft(key, { doc: serialize ? serialize(payload) : payload, giftId: row.id, step });
      }
      setGift(row);
      return row;
    } finally {
      saving.current = false;
    }
  };

  const startNew = (resetEditor: () => void) => {
    if (editId) {
      router.push(path);
    } else {
      setGift(null);
      resetEditor();
    }
  };

  return { gift, setGift, ready, loadError, save, startNew };
}
