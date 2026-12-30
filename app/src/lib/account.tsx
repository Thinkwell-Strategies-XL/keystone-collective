// The signed-in person: their session, profile, applications and Hub access, shared app-wide.
import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { MemberType } from './data';
import { supabase } from './supabase';

export type Profile = {
  id: string; type: MemberType; name: string; email: string; org: string; title: string;
  onboarding: Record<string, string | string[] | boolean> | null;
  bio: string; website: string; linkedin: string; tags: string[]; extra: Record<string, unknown>;
  show: boolean; pstatus: 'draft' | 'submitted' | 'live' | 'changes'; note: string; prefs: Record<string, string>;
};
export type Space = { project_id: string; role: 'student' | 'host' | 'mentor' | 'sponsor'; title: string; host: string };
export type Application = { ref: string; kind: MemberType; status: string; ts: number; answers: Record<string, unknown> };

type Account = {
  ready: boolean; session: Session | null; me: Profile | null; apps: Application[]; isHub: boolean; spaces: Space[];
  reload: () => Promise<void>; signOut: () => Promise<void>; patchMe: (p: Partial<Profile>) => void;
  // Hub team only: see the app as one member sees it. Nothing can be changed while viewing.
  viewing: boolean; viewAs: (id: string) => Promise<boolean>; endViewAs: () => void;
};

const Ctx = createContext<Account | null>(null);

const FIELDS = 'id,type,name,email,org,title,onboarding,bio,website,linkedin,tags,extra,show_in_directory,profile_status,review_note,prefs';
const profOf = (p: any): Profile => ({
  id: p.id, type: p.type, name: p.name || '', email: p.email || '', org: p.org || '', title: p.title || '',
  onboarding: p.onboarding || null, bio: p.bio || '', website: p.website || '', linkedin: p.linkedin || '', tags: p.tags || [],
  extra: p.extra || {}, show: p.show_in_directory !== false, pstatus: p.profile_status || 'draft', note: p.review_note || '', prefs: p.prefs || {},
});

export function AccountProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Profile | null>(null);
  const [apps, setApps] = useState<Application[]>([]);
  const [isHub, setHub] = useState(false);
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [as, setAs] = useState<{ me: Profile; apps: Application[] } | null>(null);

  const load = useCallback(async (s: Session | null) => {
    setSession(s);
    if (!s) { setMe(null); setApps([]); setHub(false); setAs(null); setSpaces([]); setReady(true); return; }
    try {
      const uid = s.user.id;
      const email = (s.user.email || '').toLowerCase();
      const [p, a, h, sp] = await Promise.all([
        supabase.from('profiles').select(FIELDS).eq('id', uid).maybeSingle(),
        supabase.from('applications').select('ref,kind,status,created_at,answers').eq('user_id', uid).order('created_at', { ascending: false }),
        supabase.from('admin_emails').select('email').limit(1),
        supabase.from('project_people').select('project_id,role,projects(title,host)').eq('email', email),
      ]);
      setMe(p.data ? profOf(p.data) : null);
      setApps((a.data || []).map((r: any) => ({ ref: r.ref, kind: r.kind, status: r.status, ts: Date.parse(r.created_at), answers: r.answers || {} })));
      setHub(!!(h.data && h.data.length));
      setSpaces((sp.data || []).map((r: any) => ({ project_id: r.project_id, role: r.role, title: r.projects?.title || 'Project', host: r.projects?.host || '' })));
    } catch {
      // Leave what we have; screens show a gentle error where it matters.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') load(s);
      else if (s) setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [load]);

  const viewAs = useCallback(async (id: string) => {
    const [p, a] = await Promise.all([
      supabase.from('profiles').select(FIELDS).eq('id', id).maybeSingle(),
      supabase.from('applications').select('ref,kind,status,created_at,answers').eq('user_id', id).order('created_at', { ascending: false }),
    ]);
    if (!p.data) return false;
    setAs({ me: profOf(p.data), apps: (a.data || []).map((r: any) => ({ ref: r.ref, kind: r.kind, status: r.status, ts: Date.parse(r.created_at), answers: r.answers || {} })) });
    return true;
  }, []);

  const value = useMemo<Account>(() => ({
    ready, session, isHub, spaces: as ? [] : spaces,
    me: as ? as.me : me, apps: as ? as.apps : apps, viewing: !!as,
    reload: async () => { const { data } = await supabase.auth.getSession(); await load(data.session); },
    signOut: async () => { setAs(null); await supabase.auth.signOut(); await load(null); },
    patchMe: (p) => { if (!as) setMe((m) => (m ? { ...m, ...p } : m)); },
    viewAs, endViewAs: () => setAs(null),
  }), [ready, session, me, apps, isHub, spaces, as, load, viewAs]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAccount must be used inside AccountProvider');
  return v;
}
