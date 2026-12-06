import { normalizeFriend, type DollFriend } from "@/lib/doll";

export type FriendDoll = { name: string; message?: string; flower: DollFriend };

/** Friends' contributions → mini dolls (anything malformed is dropped). */
export function friendDolls(list: { name: string; message?: string; flower: unknown }[]): FriendDoll[] {
  return list.flatMap((c) => {
    const f = normalizeFriend(c.flower);
    return f ? [{ name: String(c.name ?? "").slice(0, 40), message: typeof c.message === "string" ? c.message : undefined, flower: f }] : [];
  });
}
