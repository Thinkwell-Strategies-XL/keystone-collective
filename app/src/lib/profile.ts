// Member profile options, same as the current web app.
import type { MemberType } from './data';

export const FOCUS = ['Software and data', 'Engineering and making', 'Design and marketing', 'Business and operations', 'Education and youth', 'Food access', 'Health and wellness', 'Housing and neighborhoods', 'Environment'];

// Extra profile facts per member type: [key, label, placeholder]
export const PX: Record<MemberType, [string, string, string][]> = {
  company: [['industry', 'Industry', 'e.g. Engineering and construction'], ['hires', 'What you hire for', 'e.g. Software engineers, process engineers, analysts']],
  university: [['programs', 'Programs or offices involved', 'e.g. Speed School, Career Center, service learning']],
  community: [['serves', 'Who you serve', 'e.g. About 300 families a week in west Louisville'], ['hoods', 'Neighborhoods', 'e.g. Portland, Shawnee, Russell']],
  student: [['major', 'Major', 'e.g. Industrial engineering'], ['grad', 'Expected graduation', 'e.g. May 2028'], ['skills', 'Skills', 'e.g. Python, CAD, Figma']],
};

export const PROFILE_PAGE_STATUS: Record<string, [string, string]> = {
  draft: ['Draft', 'Not visible yet. Fill this in and submit it. The Hub team reviews every profile before other members can see it.'],
  submitted: ['Waiting for review', 'Thanks! The Hub team is reviewing your profile. We’ll email you once it’s live. You can keep editing in the meantime.'],
  live: ['Live', 'Members can see your profile in the directory. Changes you save show right away.'],
  changes: ['Changes requested', ''],
};

export const isUrl = (u: string) => /^https?:\/\/\S+\.\S+/.test(u);
export const profileReady = (p: { bio: string; tags: string[] }) => (p.bio || '').trim().length >= 30 && (p.tags || []).length > 0;

export type DirEntry = {
  id: string; type: MemberType; name: string; org: string; title: string; bio: string;
  website: string; linkedin: string; tags: string[]; extra: Record<string, string>;
};
