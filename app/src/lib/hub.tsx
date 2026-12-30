// Hub team data: everything the Hub workspace reads, loaded once and shared by its tabs.
// The database rules decide what a Hub team member can see and change.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAccount } from './account';
import type { MemberType } from './data';
import type { Pricing } from './site';
import { supabase } from './supabase';
import { C } from './theme';

export type HubApp = {
  id: string; ref: string; kind: MemberType; status: string; org: string; answers: Record<string, unknown>;
  pricing: { tier?: string; fee?: number; coordFee?: number; stipend?: number } | null; score: number | null;
  rubric: Record<string, number> | null; hub_notes: string | null; project_id: string | null; created_at: string;
  profiles: { name: string; email: string; title: string } | null;
};
export type HubProject = { id: string; title: string; host: string; area: string; weeks: number; students: number; status: string; sample: boolean; source_ref: string | null };
export type HubMember = {
  id: string; type: MemberType; name: string; email: string; org: string; title: string; bio: string; website: string; linkedin: string;
  tags: string[]; extra: Record<string, string>; show_in_directory: boolean; profile_status: string; review_note: string | null;
  reviewed_at: string | null; onboarding: Record<string, unknown> | null; created_at: string;
};
export type TeamMember = { email: string; role: 'owner' | 'regional'; name: string | null; region: string; added_at: string };

type Hub = {
  loaded: boolean; error: string; apps: HubApp[]; projects: HubProject[]; members: HubMember[]; team: TeamMember[];
  pricing: Partial<Pricing>; role: 'owner' | 'regional'; myEmail: string; reload: () => Promise<void>;
  setApps: (f: (a: HubApp[]) => HubApp[]) => void; setProjects: (f: (a: HubProject[]) => HubProject[]) => void;
  setMembers: (f: (a: HubMember[]) => HubMember[]) => void; setTeam: (f: (a: TeamMember[]) => TeamMember[]) => void;
  setPricing: (p: Partial<Pricing>) => void;
};
const Ctx = createContext<Hub | null>(null);

export function HubProvider({ children }: { children: ReactNode }) {
  const { session } = useAccount();
  const [s, set] = useState({ loaded: false, error: '', apps: [] as HubApp[], projects: [] as HubProject[], members: [] as HubMember[], team: [] as TeamMember[], pricing: {} as Partial<Pricing> });
  const myEmail = (session?.user.email || '').toLowerCase();
  const reload = useCallback(async () => {
    const [a, p, pr, t, m] = await Promise.all([
      supabase.from('applications').select('id,ref,kind,status,org,answers,pricing,score,rubric,hub_notes,project_id,created_at,profiles(name,email,title)').order('created_at', { ascending: false }),
      supabase.from('projects').select('*').order('created_at'),
      supabase.from('settings').select('value').eq('key', 'pricing').maybeSingle(),
      supabase.from('admin_emails').select('email,role,name,region,added_at').order('added_at'),
      supabase.from('profiles').select('id,type,name,email,org,title,bio,website,linkedin,tags,extra,show_in_directory,profile_status,review_note,reviewed_at,onboarding,created_at').order('created_at', { ascending: false }),
    ]);
    set({
      loaded: true, error: a.error?.message || '',
      apps: (a.data as unknown as HubApp[]) || [], projects: (p.data as HubProject[]) || [], members: (m.data as HubMember[]) || [],
      team: (t.data as TeamMember[]) || [], pricing: (pr.data?.value as Partial<Pricing>) || {},
    });
  }, []);
  useEffect(() => { reload(); }, [reload]);
  const role = s.team.find((x) => x.email === myEmail)?.role || 'regional';
  const value: Hub = {
    ...s, role, myEmail, reload,
    setApps: (f) => set((x) => ({ ...x, apps: f(x.apps) })),
    setProjects: (f) => set((x) => ({ ...x, projects: f(x.projects) })),
    setMembers: (f) => set((x) => ({ ...x, members: f(x.members) })),
    setTeam: (f) => set((x) => ({ ...x, team: f(x.team) })),
    setPricing: (p) => set((x) => ({ ...x, pricing: p })),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useHub() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useHub must be used inside HubProvider');
  return v;
}

export const KIND_LABEL: Record<MemberType, [string, string]> = { company: ['Company', 'Companies'], university: ['University', 'Universities'], community: ['Community group', 'Community groups'], student: ['Student', 'Students'] };
export const APP_STATUS: [string, string][] = [['new', 'New'], ['in_review', 'In review'], ['approved', 'Approved'], ['matched', 'Matched'], ['declined', 'Declined'], ['withdrawn', 'Withdrawn']];
export const APP_STATUS_COLOR: Record<string, [string, string]> = {
  new: [C.sunS, '#7A5A10'], in_review: [C.sky, C.ink], approved: [C.tealS, C.teal], matched: [C.teal, '#FFFFFF'], declined: ['#EFE9DF', '#596070'], withdrawn: ['#EFE9DF', '#596070'],
};
export const PROFILE_COLOR: Record<string, [string, string, string]> = {
  draft: ['Draft', '#EFE9DF', '#596070'], submitted: ['Waiting for review', C.sunS, '#7A5A10'], live: ['Live', C.tealS, C.teal], changes: ['Changes requested', C.clayS, C.clay],
};
export const PROJECT_STATUS: [string, string][] = [['draft', 'Draft'], ['open', 'Open for sponsors'], ['funded', 'Funded'], ['closed', 'Closed']];
export const RUBRIC: [string, string][] = [['problem', 'Clear problem'], ['need', 'Real community need'], ['contact', 'Weekly contact named'], ['safe', 'Safe setting'], ['finish', 'Finishable in one term']];
export const TIER_LABEL: Record<string, string> = { project: 'Project', founding: 'Founding partner', anchor: 'Anchor' };
export const EXTRA_LABEL: Record<string, string> = { industry: 'Industry', hires: 'Hires for', programs: 'Programs or offices', serves: 'Who they serve', hoods: 'Neighborhoods', major: 'Major', grad: 'Graduation', skills: 'Skills' };
export const isOpen = (s: string) => s === 'new' || s === 'in_review';
export const slugId = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '-' + Date.now().toString(36).slice(-4);
