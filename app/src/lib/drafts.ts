// Application answers stay on this device until they're sent, as in the current web app.
// Web uses the browser's storage; phones use the on-device storage set up in supabase.native.ts.
import type { MemberType } from './data';

export type Answers = Record<string, string | string[]>;
export type Draft = { answers: Answers; step: number };

const key = (uid: string, kind: MemberType) => `kc-draft-${uid}-${kind}`;
const store = (): Storage | null => {
  try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch { return null; }
};

export function loadDraft(uid: string, kind: MemberType): Draft {
  try {
    const raw = store()?.getItem(key(uid, kind));
    const d = raw ? JSON.parse(raw) : null;
    if (d && typeof d === 'object') return { answers: d.answers || {}, step: Number(d.step) || 0 };
  } catch {}
  return { answers: {}, step: 0 };
}

export function saveDraft(uid: string, kind: MemberType, d: Draft) {
  try { store()?.setItem(key(uid, kind), JSON.stringify(d)); } catch {}
}

export function clearDraft(uid: string, kind: MemberType) {
  try { store()?.removeItem(key(uid, kind)); } catch {}
}
