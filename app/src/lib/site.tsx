// Things every member sees the same: pilot pricing and the open projects in the bank.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { supabase } from './supabase';

export type Pricing = { projectFee: number; anchorFee: number; coordFee: number; stipend: number; foundingSlots: number; foundingTaken: number };
export type Project = { id: string; title: string; host: string; area: string; weeks: number; students: number; sample: boolean };

// Same fallback the current web app uses until the Hub's pricing setting loads.
const DEFAULT_PRICING: Pricing = { projectFee: 4000, anchorFee: 12000, coordFee: 2500, stipend: 1000, foundingSlots: 10, foundingTaken: 0 };

type Site = { pricing: Pricing; projects: Project[]; loaded: boolean; refresh: () => Promise<void> };
const Ctx = createContext<Site>({ pricing: DEFAULT_PRICING, projects: [], loaded: false, refresh: async () => {} });

export function SiteProvider({ children }: { children: ReactNode }) {
  const [pricing, setPricing] = useState(DEFAULT_PRICING);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loaded, setLoaded] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const [ps, pj] = await Promise.all([
        supabase.from('settings').select('value').eq('key', 'pricing').maybeSingle(),
        supabase.from('projects').select('id,title,host,area,weeks,students,sample').eq('status', 'open').order('created_at'),
      ]);
      if (ps.data?.value) setPricing({ ...DEFAULT_PRICING, ...(ps.data.value as Partial<Pricing>) });
      if (pj.data) setProjects(pj.data as Project[]);
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return <Ctx.Provider value={{ pricing, projects, loaded, refresh }}>{children}</Ctx.Provider>;
}

export const useSite = () => useContext(Ctx);
export const money = (n: number) => '$' + Number(n || 0).toLocaleString('en-US');
