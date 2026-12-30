// Shared wording and options, moved over from the current web app (js/app.js).
import { C } from './theme';

export type MemberType = 'company' | 'university' | 'community' | 'student';

export const TYPES: Record<MemberType, { label: string; acc: string; accS: string; onAcc: string; org: string; blurb: string }> = {
  company: { label: 'Company', acc: C.clay, accS: C.clayS, onAcc: '#FFFFFF', org: 'Company name', blurb: 'Sponsor projects and mentor student teams.' },
  university: { label: 'University', acc: C.ink, accS: C.sky, onAcc: '#FFFFFF', org: 'University or college', blurb: 'Partner to give students real projects.' },
  community: { label: 'Community group', acc: C.teal, accS: C.tealS, onAcc: '#FFFFFF', org: 'Organization name', blurb: 'Nonprofits, schools, faith and neighborhood groups.' },
  student: { label: 'Student', acc: C.sun, accS: C.sunS, onAcc: C.ink, org: 'School', blurb: 'Get Hub Ready and join a project team.' },
};

export const TYPE_CHOICES: { v: MemberType; t: string }[] = [
  { v: 'company', t: 'A company' },
  { v: 'university', t: 'A university or college' },
  { v: 'community', t: 'A community group' },
  { v: 'student', t: 'Myself, as a student' },
];

export const FLOWS: Record<MemberType, { title: string; minutes: number; next: string[] }> = {
  company: { title: 'Sponsor a project', minutes: 5, next: ['Create your account', 'Send your sponsor application', 'Call with the Hub team', 'Sign the agreement', 'Kickoff with your team'] },
  university: { title: 'Become a university partner', minutes: 5, next: ['Create your account', 'Send your partner request', 'MOU review with your counsel', 'Share with students', 'See your campus view'] },
  community: { title: 'Apply to host a project', minutes: 10, next: ['Create your account', 'Send your host application', 'Scoring by the Hub team', 'Join the project bank', 'Matched with a sponsor and team'] },
  student: { title: 'Get Hub Ready', minutes: 5, next: ['Create your account', 'Send your application', 'Complete 3 training modules', 'Skills check and interview', 'Join the student pool'] },
};

export const STATUS: Record<string, string> = {
  new: 'Under review', in_review: 'Under review', approved: 'Approved', matched: 'Matched', declined: 'Not a fit this term', withdrawn: 'Withdrawn',
};

export const PROFILE_STATUS: Record<string, [string, string]> = {
  draft: ['Draft', 'Not visible yet. Fill this in and submit it. The Hub team reviews every profile before other members can see it.'],
  submitted: ['In review', 'The Hub team is reviewing your profile. You can still make changes.'],
  live: ['Live', 'Other Keystone members can see your profile.'],
  changes: ['Changes requested', 'The Hub team asked for a few changes before your profile goes live.'],
};

const WHEN = ['This spring (2027)', 'This fall (2027)', 'Just exploring for now'];
const AREAS = ['Software, data or a website', 'Engineering or making things', 'Design or marketing', 'Operations or planning', 'Not sure yet'];

export type Question = { id: string; q: string; multi?: boolean; o: string[] };
export const SETUP: Record<MemberType, Question[]> = {
  company: [
    { id: 'goals', q: 'What do you most want from Keystone?', multi: true, o: ['Meet future hires early', 'Give back in Louisville', 'Mentoring roles for our staff', 'Community impact we can report'] },
    { id: 'when', q: 'When would you like to sponsor a project?', o: WHEN },
    { id: 'scale', q: 'How many projects could you see sponsoring in a year?', o: ['One to start', 'Two or three', 'Four or more', 'Not sure yet'] },
  ],
  university: [
    { id: 'office', q: 'Which part of campus are you with?', o: ['Career services', 'Faculty or a department', 'Community engagement', 'Leadership or another office'] },
    { id: 'goals', q: 'What would help your students most?', multi: true, o: ['Projects for courses or capstones', 'Paid, real-world experience', 'Placement and employer data', 'Community engagement to report'] },
    { id: 'when', q: 'When would you want students on projects?', o: WHEN },
  ],
  community: [
    { id: 'needs', q: 'What kind of help do you need?', multi: true, o: AREAS },
    { id: 'when', q: 'How soon would you like a team?', o: WHEN },
    { id: 'contact', q: 'Who would be the team’s main contact?', o: ['Me', 'Someone else on our staff', 'Not sure yet'] },
  ],
  student: [
    { id: 'areas', q: 'What kind of work interests you?', multi: true, o: AREAS },
    { id: 'hours', q: 'How many hours a week could you give?', o: ['5 to 7 hours', '8 to 10 hours', 'It depends on the week'] },
    { id: 'wants', q: 'What are you after most?', multi: true, o: ['Paid experience', 'Course credit', 'Something real for my resume', 'Meeting employers'] },
  ],
};

export const PLAN: Record<MemberType, string[]> = {
  company: ['Send your sponsor application: about 5 minutes', 'A short call with the Hub team', 'Pick a project and meet your team'],
  university: ['Send your partner request: about 5 minutes', 'Review the MOU with your counsel', 'Share the opportunity with students'],
  community: ['Send your host application: about 10 minutes', 'The Hub team scores your project', 'Get matched with a sponsor and a student team'],
  student: ['Send your application: about 5 minutes', 'Finish three short training modules', 'Skills check and interview, then join the pool'],
};

export const UPDATE_PREFS: [string, string][] = [['weekly', 'Weekly updates'], ['milestones', 'Milestones only'], ['end', 'Only at the end']];

export const greet = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
export const fmtDate = (ts: number) => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const firstName = (n: string) => (n || '').trim().split(/\s+/)[0] || 'there';
