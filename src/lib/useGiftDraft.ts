"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { saveGift, type GiftRow, type GiftType } from "./gifts";
import { useDraftConflict } from "@/components/DraftConflict";
import { bindSchedule } from "@/lib/useSchedule";
import { bindForever, closeForever, newExtras } from "./forever";
import { draftKey, watchDraft, writeLocalDraft } from "./draftStorage";
import { supabase } from "./supabase";
import { usePaidMark } from "./usePaidMark";
import type { StartDesign } from "./start";

interface Draft<P> {
  version?: string;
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
  /** a ready-made design from the address; work that is already here is kept */
  start?: StartDesign<P> | null;
}

/** A local working copy and the corresponding server row, if one was created. */
export function useGiftDraft<P>({
  key, type, path, editId, doc, step, sentStep, editStep = 0, normalize, serialize, restore, setStep, start,
}: Options<P>) {
  const router = useRouter();
  const [gift, setGiftState] = useState<GiftRow<P> | null>(null);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [startOffer, setStartOffer] = useState(false);
  const giftRef = useRef<GiftRow<P> | null>(null);
  const giftId = useRef<string | null>(null);
  const saving = useRef(false);
  const { pending, resolve } = useDraftConflict();
  const storage = useRef("");
  const conflict = useRef(false);
  useEffect(() => {
    if (!ready) return;
    return watchDraft(storage.current, () => { conflict.current = true; });
  }, [ready]);

  useEffect(() => closeForever, []);
  usePaidMark(gift);

  const setGift = useCallback((row: GiftRow<P> | null) => {
    giftRef.current = row;
    giftId.current = row?.id ?? null;
    if (row?.status === "sent") clearSentDraft(storage.current, row.id);
    setGiftState(row);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { scoped, account } = await draftKey(key, editId);
      if (!active) return;
      storage.current = scoped;
      const draft = readDraft<P>(scoped);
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
      const changed = row?.status === "draft" && row.updated_at && draft?.giftId === row.id && draft.version !== row.updated_at;
      const keepLocal = changed && row?.updated_at ? await resolve(row.updated_at) : false;
      if (!active) return;
      bindSchedule(scoped, account, row, keepLocal ? row?.updated_at : draft?.version);
      bindForever(type, scoped, row, keepLocal ? row?.updated_at : draft?.version);

      const design = editId ? null : start;

      if ((editId || changed) && row) {
        const local = !row.opened_at && draft?.giftId === row.id && (keepLocal || draft.version === row.updated_at) ? draft : null;
        const source = local?.doc ?? row.payload;
        restore(normalize ? normalize(source, row) : source);
        setStartOffer(!!design && row.status === "draft" && !design.is(source));
        setGift(row);
        setStep(row.status === "sent" ? sentStep : local?.step ?? editStep);
      } else if (editId) {
        setLoadError(failed ? "โหลดของขวัญไม่สำเร็จ ลองรีโหลดหน้าอีกครั้ง" : "ไม่พบของขวัญชิ้นนี้ในของขวัญของฉัน");
      } else if (row?.status === "sent") {
        clearSentDraft(storage.current, row.id);
        if (design) restore(design.make());
      } else if (draft?.doc && (!id || row || failed) && !(design && !id && design.untouched(draft.doc))) {
        restore(normalize ? normalize(draft.doc, row) : draft.doc);
        setStartOffer(!!design && !design.is(draft.doc));
        setStep(Math.min(draft.step ?? 0, sentStep - 1));
        setGift(row);
        // Retain the server identity if the lookup failed temporarily.
        if (failed) giftId.current = draft.giftId;
      } else if (design) {
        restore(design.make());
      }
      setReady(true);
    })().catch(() => {
      if (active) setLoadError("เปิดแบบร่างไม่ได้ กรุณาตรวจการเชื่อมต่อแล้วลองอีกครั้ง");
    });
    return () => { active = false; };
  }, [resolve, editId, editStep, key, normalize, restore, sentStep, setGift, setStep, start, type]);

  useEffect(() => {
    if (!ready || loadError || conflict.current || !storage.current) return;
    if (gift?.status === "sent" && (!editId || gift.opened_at)) clearSentDraft(storage.current, gift.id);
    else writeLocalDraft(storage.current, { doc: serialize ? serialize(doc) : doc, giftId: giftId.current, step, version: gift?.updated_at });
  }, [doc, editId, gift, loadError, ready, serialize, step]);

  const save = async (payload: P, extra: Parameters<typeof saveGift<P>>[3]) => {
    if (!ready || loadError) throw new Error("ยังโหลดของขวัญไม่เสร็จ");
    if (conflict.current) throw new Error("ร่างเปลี่ยนในอีกแท็บ โปรดโหลดใหม่เพื่อตรวจสอบก่อนส่ง");
    if (saving.current) throw new Error("กำลังบันทึกของขวัญ ลองใหม่เมื่อบันทึกเสร็จ");
    saving.current = true;
    try {
      const draftOnly = giftRef.current?.status !== "sent";
      const row = await saveGift(giftId.current, type, payload, extra, draftOnly, giftRef.current?.updated_at);
      if (row.status === "sent" && draftOnly) {
        // A previous request or another tab already published this draft.
        restore(normalize ? normalize(row.payload, row) : row.payload);
        setStep(sentStep);
      } else if (row.status === "draft" && !editId) {
        // Save the id before the caller starts publishing over the network.
        writeLocalDraft(storage.current, { doc: serialize ? serialize(payload) : payload, giftId: row.id, step, version: row.updated_at });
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
      newExtras();
      resetEditor();
    }
  };

  return { gift, setGift, ready, loadError: pending ?? loadError, save, startNew, startOffer, closeStartOffer: () => setStartOffer(false) };
}
