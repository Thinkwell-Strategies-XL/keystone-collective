// What the person should do next, from their profile and latest application.
import type { Href } from 'expo-router';
import type { Application, Profile } from './account';
import { FLOWS } from './data';
import type { IconName } from '@/components/icon';

export type Cta = { label: string; href?: Href; action?: 'later'; kind?: 'primary' | 'ghost' };
export type Next = { stage: number; tag: string; icon?: IconName; h: string; p: string; ctas: Cta[]; bar?: number };

// draftStep: how far they got in an unsent application on this device; totalSteps counts its steps.
export function nextStep(me: Profile, apps: Application[], profileLater: boolean, draftStep = 0, totalSteps = 0, onTeam = false): Next {
  const t = me.type, fl = FLOWS[t];
  if (onTeam) {
    return { stage: 5, tag: 'Your project', icon: 'check', h: 'Your project space is open', p: 'See the milestones, read the latest updates and meet the team.' + (t === 'student' ? ' Post an update each week.' : ''), ctas: [{ label: 'Open project space', href: '/spaces' }] };
  }
  const last = apps.filter((a) => a.kind === t).sort((x, y) => y.ts - x.ts)[0];
  const browse: Cta[] = t === 'university' ? [] : [{ label: t === 'community' ? 'See the project bank' : 'Browse open projects', href: '/projects', kind: 'ghost' }];

  if ((me.pstatus === 'draft' || me.pstatus === 'changes') && !profileLater) {
    const ch = me.pstatus === 'changes';
    return {
      stage: 2, tag: ch ? 'Changes requested' : 'Your next step', h: ch ? 'Update your profile' : 'Create your profile',
      p: ch ? 'The Hub team asked for a few changes before your profile goes live.' : 'Your profile goes live to other Keystone members once the Hub team approves it. It takes about 3 minutes.',
      ctas: [{ label: ch ? 'Update profile' : 'Create my profile', href: '/profile' }, { label: 'Do this later', action: 'later', kind: 'ghost' }],
    };
  }
  const draft = !last && draftStep > 0 && draftStep < totalSteps - 1;
  if (draft) {
    const bar = Math.round((draftStep / (totalSteps - 1)) * 100);
    return { stage: 2, tag: 'Pick up where you left off', h: 'Finish your application', p: `You’re on step ${draftStep + 1} of ${totalSteps - 1}. Your answers are saved on this device.`, bar, ctas: [{ label: 'Continue', href: '/application' }] };
  }
  if (!last) {
    return { stage: 2, tag: 'Your next step', h: fl.title, p: `About ${fl.minutes} minutes. It saves as you go, so you can stop and come back.`, ctas: [{ label: 'Start application', href: '/application' }, ...browse] };
  }
  const s = last.status;
  if (s === 'new' || s === 'in_review') {
    return { stage: 3, tag: 'In review', icon: 'clock', h: 'We’re reviewing your application', p: 'The Hub team usually replies within 3 to 10 business days. There’s nothing you need to do right now; we’ll email you.', ctas: browse };
  }
  if (s === 'approved') {
    const h = { company: 'You’re approved. Pick your project.', university: 'You’re approved. The MOU is next.', community: 'Your project is in the bank', student: 'You’re approved. Training is next.' }[t];
    const p = { company: 'Choose a project from the bank and the Hub team will set up your kickoff call.', university: 'The Hub team will send the partner MOU for your counsel to review.', community: 'We’re matching it with a sponsor and a student team. We’ll email you when it’s matched.', student: 'Next come three short training modules, then a skills check and an interview.' }[t];
    return { stage: 4, tag: 'Approved', icon: 'check', h, p, ctas: browse };
  }
  if (s === 'matched') return { stage: 5, tag: 'Matched', icon: 'check', h: 'You’re matched', p: 'The Hub team will reach out to schedule your kickoff and introduce everyone.', ctas: [] };
  return {
    stage: 2, tag: 'Update', h: s === 'declined' ? 'Not a fit this term' : 'Application withdrawn',
    p: 'You can apply again for a future term. Questions? Email support@thinkwellstrategies.com.', ctas: [{ label: 'Start a new application', href: '/application' }],
  };
}
