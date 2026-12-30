// One project's space: its people, milestones and updates. The database rules decide who sees and changes what.
import { useCallback, useEffect, useState } from 'react';
import { useAccount } from './account';
import { supabase } from './supabase';

export type Role = 'student' | 'host' | 'mentor' | 'sponsor';
// email is only filled in for the Hub team; members see names and roles.
export type Person = { id: string; email: string | null; name: string; role: Role };
export type Milestone = { id: string; title: string; detail: string | null; due: string | null; status: 'todo' | 'doing' | 'done'; sort: number; done_at: string | null };
export type Update = { id: string; author: string; author_name: string | null; author_role: string | null; body: string; week_of: string | null; created_at: string };
export type SpaceProject = { id: string; title: string; host: string; area: string; weeks: number; students: number; status: string };

export const ROLE_LABEL: Record<Role, [string, string]> = { student: ['Student', 'Students'], host: ['Host', 'Host'], mentor: ['Mentor', 'Mentors'], sponsor: ['Sponsor', 'Sponsor'] };
export const MS_LABEL: Record<Milestone['status'], string> = { todo: 'To do', doing: 'In progress', done: 'Done' };

export function useSpace(id: string) {
  const { spaces, isHub, viewing } = useAccount();
  const [state, set] = useState<{ loaded: boolean; error: string; project: SpaceProject | null; people: Person[]; milestones: Milestone[]; updates: Update[] }>(
    { loaded: false, error: '', project: null, people: [], milestones: [], updates: [] });
  const load = useCallback(async () => {
    const [p, pp, m, u] = await Promise.all([
      supabase.from('projects').select('id,title,host,area,weeks,students,status').eq('id', id).maybeSingle(),
      supabase.rpc('project_team', { pid: id }),
      supabase.from('milestones').select('id,title,detail,due,status,sort,done_at').eq('project_id', id).order('sort').order('due', { nullsFirst: false }).order('created_at'),
      supabase.from('project_updates').select('id,author,author_name,author_role,body,week_of,created_at').eq('project_id', id).order('created_at', { ascending: false }).limit(100),
    ]);
    set({ loaded: true, error: p.error?.message || '', project: (p.data as SpaceProject) || null, people: (pp.data as Person[]) || [], milestones: (m.data as Milestone[]) || [], updates: (u.data as Update[]) || [] });
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const mine = spaces.find((s) => s.project_id === id);
  const role: Role | 'hub' | null = mine ? mine.role : isHub && !viewing ? 'hub' : null;
  const canWork = !viewing && (role === 'student' || role === 'mentor' || role === 'hub');
  return {
    ...state, role, canWork, reload: load,
    setMilestones: (f: (m: Milestone[]) => Milestone[]) => set((x) => ({ ...x, milestones: f(x.milestones) })),
    setUpdates: (f: (u: Update[]) => Update[]) => set((x) => ({ ...x, updates: f(x.updates) })),
  };
}

// "Due Jan 14" from 2027-01-14 without time-zone drift.
export const fmtDay = (d: string) => {
  const [y, mo, da] = d.split('-').map(Number);
  return new Date(y, mo - 1, da).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
export const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(new Date(d).getTime());
