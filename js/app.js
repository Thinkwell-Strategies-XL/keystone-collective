/* Keystone Collective: accounts and applications */
{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => '$' + Number(n || 0).toLocaleString('en-US');
const tick = c => `<svg width="15" height="15" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5 L5.5 10.5 L11.5 3.5" stroke="${c}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// Pricing and the project bank are read from the database; these are the pilot defaults.
let P = { projectFee: 4000, anchorFee: 12000, coordFee: 2500, stipend: 1000, foundingSlots: 10, foundingTaken: 0 };
let projects = [];
let gOK = false, sb = null, user = null, acctReady = false, me = null, apps = {}, notice = null, isHub = false;

const TYPES = {
  company:    { label: 'Company',         acc: 'var(--clay)', accs: 'var(--clays)', dark: false, org: 'Company name' },
  university: { label: 'University',      acc: 'var(--ink)',  accs: 'var(--sky)',   dark: false, org: 'University or college' },
  community:  { label: 'Community group', acc: 'var(--teal)', accs: 'var(--teals)', dark: false, org: 'Organization name' },
  student:    { label: 'Student',         acc: '#F4B740',     accs: 'var(--suns)',  dark: true,  org: 'School' }
};
const typeOpts = () => [
  { v: 'company', t: 'A company', d: 'Sponsor projects and mentor student teams.', c: 'var(--clay)', s: 'var(--clays)' },
  { v: 'university', t: 'A university or college', d: 'Partner to give students real projects.', c: 'var(--ink)', s: 'var(--sky)' },
  { v: 'community', t: 'A community group', d: 'Nonprofits, schools, faith and neighborhood groups.', c: 'var(--teal)', s: 'var(--teals)' },
  { v: 'student', t: 'Myself, as a student', d: 'Get Hub Ready and join a project team.', c: '#F4B740', s: 'var(--suns)' }
];
const tiers = () => [
  { v: 'project', k: 'Membership', t: 'Project', p: money(P.projectFee) + ' / yr', d: 'One sponsored project a year and your name on the showcase.' },
  { v: 'founding', k: 'First ' + P.foundingSlots + ' companies', t: 'Founding partner', p: money(P.projectFee) + ' / yr', d: 'Same price, locked for as long as you stay a member, plus a seat on the advisory circle.', tag: Math.max(0, P.foundingSlots - P.foundingTaken) + ' spots left' },
  { v: 'anchor', k: 'Membership', t: 'Anchor', p: money(P.anchorFee) + ' / yr', d: 'Up to three projects, first look at the student pool, named in the annual report.' }
];
const projOpts = () => [
  ...projects.map(p => ({ v: p.id, k: (p.sample ? 'Sample · ' : '') + p.area, t: p.title, d: p.host + ' · ' + p.weeks + ' weeks · ' + p.students + ' students' })),
  { v: 'match', k: 'Not sure', t: 'Match us', d: 'Tell us your goals and the Hub team suggests a project within a week.' }
];
const tracks = () => [
  { v: 'software', t: 'Software and data', d: 'Apps, dashboards, databases' },
  { v: 'engineering', t: 'Engineering and making', d: 'Prototypes, CAD, hardware' },
  { v: 'business', t: 'Business and operations', d: 'Process, research, finance' },
  { v: 'design', t: 'Design and media', d: 'UX, brand, video' }
];

// Account form
const JOIN = { steps: [{ l: 'Account', h: 'Create your account', sub: 'Tell us who you are and who you represent. We open the right application for you next.', fields: [
  ['type', 'I am signing up for', 'cards', 1, '', typeOpts], ['name', 'Your full name', 'text', 1], ['email', 'Email', 'email', 1], ['org', 'Organization or school', 'text', 1, 'e.g. Westside Community Pantry'], ['title', 'Your role or title', 'text', 0, 'e.g. Program director, or Junior'], ['password', 'Choose a password', 'password', 1, 'At least 8 characters']] }] };

// Applications: one per organization type. Name, email and organization come from the account.
const F = {
  company: { title: 'Sponsor a project', steps: [
    { l: 'Welcome', kind: 'intro', h: 'Sponsor a project. Meet the people who build it.', sub: 'Fund one semester of real work for a Louisville community group. Your employees mentor. You watch students work for a whole term before you ever post a job.',
      bens: [['A pipeline you have seen work', 'Every student passed Hub Ready training, a skills check and an interview.'], ['Impact you can report', 'An end-of-term report with outcomes, hours and photos.'], ['A business expense, not a gift', 'Billed as workforce development. Gifts that need a charitable receipt go through our fiscal sponsor.']] },
    { l: 'Company', h: 'About your company', fields: [['phone', 'Phone', 'tel', 0], ['size', 'Company size', 'select', 1, '', ['1 to 49', '50 to 249', '250 to 999', '1,000 or more']], ['budget', 'Where would this budget come from?', 'select', 0, '', ['Talent and recruiting', 'Community relations', 'Foundation or giving', 'Not sure yet']], ['hire', 'Roles you hire for', 'textarea', 0, 'e.g. Software engineers, process engineers, analysts']] },
    { l: 'Membership', h: 'Choose a membership', sub: 'You can change this with the Hub team before you sign anything.', fields: [['tier', 'Membership', 'cards', 1, '', tiers]], note: 'Pilot pricing. Each project also has a coordination fee and student stipends, shown on the review screen.' },
    { l: 'Project', h: 'Pick a project', sub: 'Each one comes from a community group we have already reviewed.', fields: [['project', 'Project', 'cards', 1, '', projOpts], ['goals', 'Anything we should know about your goals?', 'textarea', 0, 'Skills you hire for, neighborhoods you care about…']] },
    { l: 'Terms', keep: 1, h: 'Your contribution terms', sub: 'Tell us any conditions on your support. Everything here goes into your sponsor agreement, and the Hub team confirms each term with you before anything is signed.', fields: [
      ['use', 'How can your contribution be used?', 'cards', 1, '', [{ v: 'flex', k: 'Most flexible', t: 'Wherever it helps most', d: 'The Hub team places it with the best-fit project.' }, { v: 'focus', k: 'Focused', t: 'Within a focus I set', d: 'An area, neighborhood or group you name below.' }, { v: 'project', k: 'Restricted', t: 'Only the project I picked', d: 'Your funds go to that one project.' }]],
      ['focus', 'Focus areas, neighborhoods or groups you want to support', 'textarea', 0, 'e.g. West End neighborhoods, first-generation students, food access'],
      ['recog', 'How should we recognize you?', 'checks', 0, '', ['Logo at the showcase and in the impact report', 'Named as sponsor in project updates', 'Keep our support anonymous']],
      ['ip', 'Who should own the finished work?', 'select', 1, '', ['The host keeps it (standard)', 'The host keeps it, and we get a license to reuse it', 'We need to discuss this first']],
      ['conf', 'Confidentiality', 'select', 1, '', ['No special needs', 'Students sign an NDA before starting', 'We need to discuss this first']],
      ['report', 'Reporting you need', 'select', 1, '', ['Standard end-of-term impact report', 'End-of-term report plus a mid-term check-in', 'A custom report (describe it below)']],
      ['pay', 'How would you like to pay?', 'select', 1, '', ['One invoice for the year', 'An invoice each term', 'Through our purchase order process']],
      ['receipt', 'Do you need a charitable tax receipt for any part of this?', 'select', 1, '', ['No, this is a business expense', 'Yes, for part of it', 'Not sure']],
      ['terms', 'Any other conditions or stipulations?', 'textarea', 0, 'e.g. Students must be 18 or older, approval before any public mention, no weekend work']], note: 'A charitable receipt only covers gifts made through our fiscal sponsor, not membership or coordination fees.' },
    { l: 'Mentors', h: 'Who will mentor the team?', sub: 'Plan on about 2 hours a week per mentor. Two mentors is usual.', fields: [['m1name', 'Mentor 1 name', 'text', 1], ['m1email', 'Mentor 1 email', 'email', 1], ['m2name', 'Mentor 2 name', 'text', 0], ['m2email', 'Mentor 2 email', 'email', 0], ['extras', 'Your team can also', 'checks', 0, '', ['Host one site visit for the student team', 'Join the end-of-term showcase panel', 'Interview students from the project for open roles']]] },
    { l: 'Review', kind: 'review', h: 'Review and send', sub: 'Nothing is charged today. The Hub team confirms your project, then sends the agreement and invoice.', invoice: true, fields: [['agree', 'Before you send', 'checks', 1, '', ['I have authority to start a sponsorship for my company', 'I understand this is a business expense and not a charitable gift']]] },
    { l: 'Done', kind: 'done', h: 'You are in. Welcome to the Collective.', sub: 'The Hub team will reach out within 3 business days to confirm your project and introduce your mentors to the host.' }],
    side: [['What happens next', '1. We confirm your project.<br>2. Your mentors meet the host.<br>3. The team starts in January, with weekly updates.'], ['Prefer to talk first?', 'Every company gets a 20-minute call before anything is signed.', 1]],
    next: ['Create your account', 'Send your sponsor application', 'Call with the Hub team', 'Sign the agreement', 'Kickoff with your team'] },
  university: { title: 'Become a university partner', steps: [
    { l: 'Welcome', kind: 'intro', h: 'Give your students real community projects.', sub: 'Partner universities share the opportunity with students and get placement data and employer ties back. In year one there is no fee: you contribute in kind.',
      bens: [['In kind in year one', 'No fee during the pilot. You bring what you already have: credit, expertise, space or materials.'], ['Outcomes you can report', 'Placements, employer contacts and community hours per student.'], ['Light lift for your staff', 'We find projects and sponsors and run training, matching and check-ins.']] },
    { l: 'Office', h: 'Your office', fields: [['unit', 'Department or office', 'text', 1, 'e.g. Career Center'], ['phone', 'Phone', 'tel', 0]] },
    { l: 'Students', h: 'How could students take part?', sub: 'Pick everything that could work. Nothing here is a commitment.', fields: [['modes', 'Ways to take part', 'checks', 1, '', ['Paid stipend, outside of class', 'Course credit through a capstone or service-learning course', 'Co-op or internship hours', 'Student organization project']], ['count', 'Students you could share this with each semester', 'select', 1, '', ['Up to 10', '10 to 25', '25 to 50', '50 or more']], ['faculty', 'Faculty contact (optional)', 'text', 0, 'Name and email']] },
    { l: 'Contribution', h: 'What could you bring to the table?', sub: 'In year one there is no fee. Your in-kind support is your share. Pick what is realistic; nothing here is a commitment yet.', fields: [['inkind', 'In-kind support', 'checks', 1, '', ['Course credit for students', 'Faculty or staff time: mentoring, reviews or expertise', 'Space: classrooms, labs or a makerspace', 'Equipment or materials', 'A room for the end-of-term showcase']], ['inkindnote', 'Details (optional)', 'textarea', 0, 'e.g. two hours a month from a faculty advisor, lab access on Fridays']] },
    { l: 'Terms', h: 'Partnership terms', sub: 'A short memorandum of understanding, not a contract. It covers student conduct, data sharing, insurance and your in-kind support in year one. Your counsel reviews it before anyone signs.', fields: [['next', 'What would you like next?', 'checks', 1, '', ['Send the MOU to my office for review', 'We need an IRB or data-use review first', 'Set up a call with the Hub team']], ['notes', 'Anything else?', 'textarea', 0]] },
    { l: 'Review', kind: 'review', h: 'Check and send' },
    { l: 'Done', kind: 'done', h: 'Thank you. We will be in touch this week.', sub: 'The Hub team will send the MOU and book a call with your office.' }],
    side: [['What partners get', 'A campus view: which students are Hub Ready, which projects they are on, and who hired them.'], ['Year one', 'No fee. Your in-kind support is your share.', 1]],
    next: ['Create your account', 'Send your partner request', 'MOU review with your counsel', 'Share with students', 'See your campus view'] },
  community: { title: 'Apply to host a project', steps: [
    { l: 'Welcome', kind: 'intro', h: 'Bring a real problem. Get a team for a semester.', sub: 'Community groups host projects for free. A sponsoring company covers your seat, and 2 to 4 trained students build it.',
      bens: [['Free for you, always', 'Your seat is paid for by a company sponsor.'], ['Skilled, supported students', 'Every student is Hub Ready, and our team checks in weekly.'], ['You keep what gets built', 'Code, designs and documents are yours at the end of the term.']] },
    { l: 'Organization', h: 'Your organization', fields: [['otype', 'Type', 'select', 1, '', ['501(c)(3) nonprofit', 'School or district', 'Faith-based group', 'Neighborhood association', 'Other']], ['phone', 'Phone', 'tel', 0], ['zip', 'ZIP code', 'text', 1], ['web', 'Website', 'url', 0, 'https://']] },
    { l: 'Problem', keep: 1, h: 'What are you up against?', sub: 'You don’t need a project in mind. Tell us what you see, and we’ll shape it into one together.', fields: [['clarity', 'Where are you starting from?', 'cards', 1, '', [{ v: 'idea', k: 'We have an idea', t: 'We know what we need', d: 'Tell us the problem and the fix you have in mind.' }, { v: 'problem', k: 'Most groups start here', t: 'We know the problem, not the fix', d: 'Share what you see. The Hub team runs a short scoping call with you.' }]], ['problem', 'What is the problem?', 'textarea', 1, 'e.g. We run out of the wrong food every month, and nobody knows until the shelves are empty.'], ['who', 'Who does it affect, and how?', 'textarea', 0, 'e.g. About 300 families a week, and the volunteers who restock'], ['tried', 'What have you tried so far?', 'textarea', 0, 'e.g. A paper sign-out sheet and a shared spreadsheet that nobody updates'], ['result', 'If this went well, what would be different by the end of the term?', 'textarea', 0, 'Not sure yet? Leave it blank. We’ll work it out with you.'], ['area', 'Closest area', 'select', 1, '', ['Software or data', 'Engineering or making', 'Business or operations', 'Design or marketing', 'Not sure']]], note: 'Not sure what you need? That’s normal. Your insight into the problem is the most useful part. The Hub team turns it into a project brief with you.' },
    { l: 'Capacity', h: 'Can you support a team?', sub: 'Honest answers get better matches.', fields: [['contact', 'Who will meet the students each week?', 'select', 1, '', ['A staff member', 'A board member or volunteer', 'Not sure yet']], ['hours', 'Hours a week you can give', 'select', 1, '', ['About 1 hour', '2 to 3 hours', 'More than 3 hours']], ['flags', 'Check any that apply', 'checks', 0, '', ['Students would work with children under 18', 'Students would see private client data', 'We can host students on site']]] },
    { l: 'Review', kind: 'review', h: 'Check and send', sub: 'Every application is scored on the same five-part rubric.', fields: [['agree', 'Before you send', 'checks', 1, '', ['The information here is accurate', 'We agree to the host guidelines and safeguarding policy', 'Sponsors may see a short description of our project']]], note: 'If students will work with children, they complete a background check and safeguarding training before day one.' },
    { l: 'Done', kind: 'done', h: 'Application received.', sub: 'You will hear from the Hub team within 10 business days. Approved projects join the project bank, where sponsors choose them or we match them.' }],
    side: [['How we score', 'Five parts, 4 points each: a clear problem, real need, a weekly contact, a safe setting, and a result students can finish in one term.'], ['Always free', 'Community groups never pay to host.', 1]],
    next: ['Create your account', 'Send your host application', 'Scoring by the Hub team', 'Join the project bank', 'Matched with a sponsor and team'] },
  student: { title: 'Get Hub Ready', steps: [
    { l: 'Welcome', kind: 'intro', h: 'Do paid, real work that counts.', sub: 'Join a small team building something real for a Louisville community group. Get paid or earn credit, and get seen by local employers.',
      bens: [['Paid or for credit', 'Stipends come from the sponsor and go straight to you.'], ['A finished project for your résumé', 'Real work, a mentor reference and a public showcase.'], ['Employers watch you work', 'Sponsors meet you through the project, not a pile of résumés.']] },
    { l: 'School', h: 'Your studies', fields: [['year', 'Year', 'select', 1, '', ['First year', 'Second year', 'Third year', 'Fourth year', 'Graduate']], ['major', 'Major', 'text', 1], ['phone', 'Phone', 'tel', 0]] },
    { l: 'Track', h: 'Pick your track', sub: 'You take a short skills check for it later: about 40 minutes, open notes.', fields: [['track', 'Track', 'cards', 1, '', tracks], ['skills', 'Tools or skills you already use', 'textarea', 0, 'e.g. Python, Excel, SolidWorks, Figma']] },
    { l: 'Reference', h: 'Who can vouch for you?', sub: 'A professor, advisor or past employer. We ask them one short question.', fields: [['refname', 'Reference name', 'text', 1], ['refemail', 'Reference email', 'email', 1], ['refrel', 'How do they know you?', 'select', 1, '', ['Professor or instructor', 'Advisor', 'Employer or supervisor', 'Other']]] },
    { l: 'Availability', h: 'Your availability', fields: [['term', 'When can you start?', 'select', 1, '', ['Spring 2027', 'Summer 2027', 'Fall 2027']], ['pay', 'How would you like to take part?', 'select', 1, '', ['Paid stipend', 'Course credit', 'Either']], ['hours', 'Hours you can give each week', 'select', 1, '', ['5 to 7 hours', '8 to 10 hours', 'It depends on the week']], ['commit', 'Commitment', 'checks', 1, '', ['I can stay with my team for the full semester']]] },
    { l: 'Review', kind: 'review', h: 'Check and send' },
    { l: 'Done', kind: 'done', h: 'You are on the Hub Ready path.', sub: 'Next we send your three training modules and a link to book a 15-minute interview. Once you finish, you join the student pool.' }],
    side: [['The Hub Ready path', 'Training, then a skills check, then a short interview. Once you pass, you stay Hub Ready for a year.'], ['You never pay', 'You are only matched to projects that are already funded.', 1]],
    next: ['Create your account', 'Send your application', 'Complete 3 training modules', 'Skills check and interview', 'Join the student pool'] }
};
const norm = s => { s.fields = (s.fields || []).map(([id, label, type, req, ph, opts]) => ({ id, label, type, req: !!req, ph: ph || '', opts })); };
for (const f of Object.values(F)) f.steps.forEach(norm);
JOIN.steps.forEach(norm);
window.KC_FLOWS = F;

// ---- State (drafts stay on this device until sent) ----
let st = { route: 'home', step: {}, a: { join: {}, company: {}, university: {}, community: {}, student: {} } };
const jf = () => JOIN.steps[0].fields.filter(f => !(user && (f.id === 'password' || f.id === 'email')));
const loadDraft = () => { try { const d = JSON.parse(localStorage.getItem('kc-drafts') || 'null'); if (d && d.a) { Object.assign(st.a, d.a); st.step = d.step || {}; } } catch (e) {} };
const saveDraft = () => { try { const a = Object.assign({}, st.a, { join: Object.assign({}, st.a.join, { password: '' }) }); localStorage.setItem('kc-drafts', JSON.stringify({ a, step: st.step })); } catch (e) {} };

const profOf = p => ({ id: p.id, type: p.type, name: p.name, email: p.email, org: p.org, title: p.title || '', onboarding: p.onboarding || null, bio: p.bio || '', website: p.website || '', linkedin: p.linkedin || '', tags: p.tags || [], extra: p.extra || {}, show: p.show_in_directory !== false, pstatus: p.profile_status || 'draft', note: p.review_note || '', prefs: p.prefs || {} });
const appOf = r => ({ ref: r.ref, kind: r.kind, status: r.status, ts: Date.parse(r.created_at), answers: r.answers || {} });
async function loadAccount() {
  me = null; apps = {}; user = null; isHub = false;
  if (sb) {
    try {
      const { data } = await sb.auth.getSession();
      user = data && data.session ? data.session.user : null;
      if (user) {
        const { data: p } = await sb.from('profiles').select('type,name,email,org,title,onboarding,bio,website,linkedin,tags,extra,show_in_directory,profile_status,review_note,prefs').eq('id', user.id).maybeSingle();
        if (p) me = profOf(p);
        const { data: rows } = await sb.from('applications').select('ref,kind,status,created_at,answers').eq('user_id', user.id).order('created_at', { ascending: false });
        (rows || []).forEach(r => { apps[r.ref] = appOf(r); });
        const hub = await sb.from('admin_emails').select('email').limit(1);
        isHub = !!(hub.data && hub.data.length);
      }
    } catch (e) {}
  }
  acctReady = true;
}
async function saveProfile() {
  if (!sb || !user) return 'You need to be signed in.';
  const row = { type: me.type, name: me.name, org: me.org, title: me.title || '' };
  const r = await sb.from('profiles').select('id').eq('id', user.id).maybeSingle();
  const { error } = r.data ? await sb.from('profiles').update(row).eq('id', user.id) : await sb.from('profiles').insert(Object.assign({ id: user.id, email: user.email }, row));
  return error ? error.message : '';
}
const STATUS = { new: 'Under review', in_review: 'Under review', approved: 'Approved', matched: 'Matched', declined: 'Not a fit this term', withdrawn: 'Withdrawn' };

const optsOf = f => typeof f.opts === 'function' ? f.opts() : f.opts;
function fieldHTML(key, f) {
  const v = st.a[key][f.id], id = `f-${key}-${f.id}`;
  const star = f.req ? ' <span class="req" aria-hidden="true">*</span>' : '';
  if (f.type === 'cards') return `<fieldset data-f="${f.id}"><legend>${esc(f.label)}${star}</legend><div class="opts">${optsOf(f).map(o => `<label class="opt"${o.c ? ` style="--oc:${o.c};--os:${o.s}"` : ''}><input type="radio" name="${id}" value="${esc(o.v)}"${v === o.v ? ' checked' : ''}>${o.c ? `<span class="sw" style="background:${o.c}"></span>` : ''}${o.k ? `<span class="k">${esc(o.k)}</span>` : ''}<b>${esc(o.t)}</b>${o.p ? `<span class="p">${esc(o.p)}</span>` : ''}<small>${esc(o.d)}</small>${o.tag ? `<span class="tag">${esc(o.tag)}</span>` : ''}</label>`).join('')}</div><span class="msg" role="alert"></span></fieldset>`;
  if (f.type === 'checks') { const arr = Array.isArray(v) ? v : []; return `<fieldset data-f="${f.id}" class="fld"><legend>${esc(f.label)}${star}</legend>${f.opts.map((o, i) => `<label class="chk"><input type="checkbox" id="${id}-${i}" value="${esc(o)}"${arr.includes(o) ? ' checked' : ''}>${esc(o)}</label>`).join('')}<span class="msg" role="alert"></span></fieldset>`; }
  const req = f.req ? ' aria-required="true"' : '';
  let input;
  if (f.type === 'select') input = `<select id="${id}"${req}><option value="">Choose one</option>${f.opts.map(o => `<option${v === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  else if (f.type === 'textarea') input = `<textarea id="${id}" placeholder="${esc(f.ph)}"${req}>${esc(v)}</textarea>`;
  else input = `<input id="${id}" type="${f.type}" value="${esc(v)}" placeholder="${esc(f.ph)}" autocomplete="${{ email: 'email', tel: 'tel' }[f.type] || (f.id === 'name' ? 'name' : f.id === 'org' ? 'organization' : 'off')}"${req}>`;
  return `<label class="fld" data-f="${f.id}" for="${id}"><span>${esc(key === 'join' && f.id === 'org' && st.a.join.type ? TYPES[st.a.join.type].org : f.label)}${star}</span>${input}<span class="msg" role="alert"></span></label>`;
}
const labelFor = (f, v) => { if (f.type === 'cards') { const o = optsOf(f).find(o => o.v === v); return o ? o.t : ''; } return Array.isArray(v) ? v.join('\n') : (v || ''); };

function invoiceHTML() {
  const a = st.a.company, t = a.tier || 'project';
  const fee = t === 'anchor' ? P.anchorFee : P.projectFee;
  const pr = projects.find(p => p.id === a.project), n = pr ? Number(pr.students) || 3 : 3;
  const stip = n * P.stipend;
  return `<div class="inv" aria-label="Estimated first invoice"><div><span>Estimated first invoice</span><span>${t === 'anchor' ? 'Anchor' : t === 'founding' ? 'Founding partner' : 'Project'}</span></div>
  <div><span>Membership<small>Keystone Collective, annual</small></span><b>${money(fee)}</b></div>
  <div><span>Project coordination<small>Matching, weekly check-ins, insurance, impact report</small></span><b>${money(P.coordFee)}</b></div>
  <div><span>Student stipends<small>${n} students × ${money(P.stipend)}, passed straight to them</small></span><b>${money(stip)}</b></div>
  <div class="tot"><span>Total</span><span>${money(fee + P.coordFee + stip)}</span></div></div><p class="sample" style="margin:0">Pilot pricing, for illustration. Final amounts are on the agreement the Hub team sends.</p>`;
}
function reviewHTML(key) {
  const acc = `<h3>Account <a class="link" href="#join">Edit</a></h3><div><dt>Name</dt><dd>${esc(me.name)}</dd></div><div><dt>Email</dt><dd>${esc(me.email)}</dd></div><div><dt>${esc(TYPES[key].org)}</dt><dd>${esc(me.org)}</dd></div>`;
  return '<dl class="rev">' + acc + F[key].steps.map((s, i) => {
    const rows = s.kind ? '' : s.fields.map(f => { const v = labelFor(f, st.a[key][f.id]); return v ? `<div><dt>${esc(f.label)}</dt><dd>${esc(v)}</dd></div>` : ''; }).join('');
    return rows ? `<h3>${esc(s.l)} <button type="button" class="link" data-goto="${i}">Edit</button></h3>${rows}` : '';
  }).join('') + '</dl>';
}
const fieldsBlock = (key, fields) => { const t = fields.filter(f => !['cards', 'checks', 'textarea'].includes(f.type)); const o = fields.filter(f => ['cards', 'checks', 'textarea'].includes(f.type)); const cards = o.filter(f => f.type === 'cards'); const rest = o.filter(f => f.type !== 'cards'); return cards.map(f => fieldHTML(key, f)).join('') + (t.length ? `<div class="row">${t.map(f => fieldHTML(key, f)).join('')}</div>` : '') + rest.map(f => fieldHTML(key, f)).join(''); };
const setAcc = (el, t) => { const c = TYPES[t] || { acc: 'var(--clay)', accs: 'var(--clays)' }; el.style.setProperty('--acc', c.acc); el.style.setProperty('--accs', c.accs); el.style.setProperty('--on-acc', c.dark ? '#1D2433' : '#fff'); };
const shell = (inner, side) => { shell.side = side || ''; return inner; };
const KD = '<img src="photos/keystone-k.svg" alt="" width="30" height="32">', KL = '<img src="photos/keystone-k-light.svg" alt="" width="34" height="36">';
const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  app: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  shield: '<path d="M12 3 4.5 6v6c0 4.5 3.2 7.7 7.5 9 4.3-1.3 7.5-4.5 7.5-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  out: '<path d="M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 8l-4 4 4 4M6 12h10"/>',
  site: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.5 5.7 3.5 9s-1 6.3-3.5 9c-2.5-2.7-3.5-5.7-3.5-9S9.5 5.7 12 3z"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M16.5 14.6c2.5.2 4.3 2 5 4.9"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
};
const ico = (n, s = 20) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const loading = () => `<div class="ld" role="status"><img src="photos/keystone-k.svg" alt="" width="56" height="60"><span>Loading…</span></div>`;
function authShell(inner) {
  const side = shell.side;
  return `<div class="as">
    <aside class="as-brand"><a class="as-logo" href="#home">${KL}<span>Keystone Collective</span></a>
      <div class="as-copy"><h2>Real projects, built together in Louisville.</h2><p>Companies sponsor and mentor. Community groups host. Students build it over a semester. The Hub team runs it.</p>${side ? `<div class="as-side">${side}</div>` : ''}</div>
      <p class="as-foot">Questions? <a href="mailto:support@thinkwellstrategies.com">support@thinkwellstrategies.com</a></p></aside>
    <main class="as-main"><div class="as-top"><a class="as-logo m" href="#home">${KD}<span>Keystone Collective</span></a><a class="as-back" href="#home">${ico('site', 18)}<span>Back to website</span></a></div><div class="as-form">${inner}</div></main></div>`;
}
function appShell(main, on, title) {
  const t = me ? TYPES[me.type] : null;
  const items = [['account', 'home', 'Home'], me ? [me.type, 'app', 'My application'] : null, ['profile', 'user', 'Profile'], ['members', 'people', 'Members'], ['projects', 'grid', me && me.type === 'community' ? 'Project bank' : 'Open projects'], isHub && !st.viewAs ? ['hub', 'shield', 'Hub workspace'] : null].filter(Boolean);
  const nm = me ? me.name : (user ? user.email : '');
  return `<div class="ap">
    <aside class="ap-nav" id="apnav" aria-label="Main">
      <a class="ap-logo" href="#account">${KD}<span>Keystone</span></a>
      <nav>${items.map(([h, i, l]) => `<a href="#${h}" class="${on === h || (on === 'app' && h === (me && me.type)) ? 'on' : ''}"${on === h ? ' aria-current="page"' : ''}>${ico(i)}<span>${l}</span></a>`).join('')}</nav>
      <div class="ap-foot">
        ${me ? `<div class="ap-me"><span class="av" style="background:${t.acc}${t.dark ? ';color:var(--ink)' : ''}">${esc((nm || '?').trim().charAt(0).toUpperCase())}</span><div><b>${esc(nm)}</b><small>${esc(me.org)}</small></div></div>` : ''}
        <a class="ap-l" href="#home">${ico('site', 18)}<span>Keystone website</span></a>
        ${st.viewAs ? '' : `<button type="button" class="ap-l" id="signout">${ico('out', 18)}<span>Sign out</span></button>`}
      </div>
    </aside>
    <div class="ap-scrim" id="apscrim"></div>
    <div class="ap-body">
      <header class="ap-top"><button type="button" class="ap-menu" id="apmenu" aria-label="Open menu" aria-controls="apnav" aria-expanded="false">${ico('menu', 22)}</button><a class="ap-logo m" href="#account">${KD}</a><span class="ap-title">${esc(title || '')}</span></header>
      ${st.viewAs ? `<div class="va" role="status">${ico('shield', 18)}<span>Viewing as <b>${esc(me.name)}</b> · ${esc(me.org)} · read only</span><button type="button" id="va-exit">Back to Hub workspace</button></div>` : ''}
      <main class="ap-main">${main}</main>
    </div></div>`;
}
function focusShell(inner, label, exit) {
  return `<div class="fs"><header class="fs-top"><a class="ap-logo" href="#account">${KD}<span>Keystone</span></a><span class="fs-label">${esc(label || '')}</span><a class="fs-exit" href="#account">${esc(exit || 'Save and exit')}</a></header><main class="fs-main">${inner}</main></div>`;
}
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };
const fmtDate = ts => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

// Setup questionnaire, asked once after the account is made
const WHEN = ['This spring (2027)', 'This fall (2027)', 'Just exploring for now'];
const AREAS = ['Software, data or a website', 'Engineering or making things', 'Design or marketing', 'Operations or planning', 'Not sure yet'];
const ONB = {
  company: [
    { id: 'goals', q: 'What do you most want from Keystone?', multi: 1, o: ['Meet future hires early', 'Give back in Louisville', 'Mentoring roles for our staff', 'Community impact we can report'] },
    { id: 'when', q: 'When would you like to sponsor a project?', o: WHEN },
    { id: 'scale', q: 'How many projects could you see sponsoring in a year?', o: ['One to start', 'Two or three', 'Four or more', 'Not sure yet'] }],
  university: [
    { id: 'office', q: 'Which part of campus are you with?', o: ['Career services', 'Faculty or a department', 'Community engagement', 'Leadership or another office'] },
    { id: 'goals', q: 'What would help your students most?', multi: 1, o: ['Projects for courses or capstones', 'Paid, real-world experience', 'Placement and employer data', 'Community engagement to report'] },
    { id: 'when', q: 'When would you want students on projects?', o: WHEN }],
  community: [
    { id: 'needs', q: 'What kind of help do you need?', multi: 1, o: AREAS },
    { id: 'when', q: 'How soon would you like a team?', o: WHEN },
    { id: 'contact', q: 'Who would be the team’s main contact?', o: ['Me', 'Someone else on our staff', 'Not sure yet'] }],
  student: [
    { id: 'areas', q: 'What kind of work interests you?', multi: 1, o: AREAS },
    { id: 'hours', q: 'How many hours a week could you give?', o: ['5 to 7 hours', '8 to 10 hours', 'It depends on the week'] },
    { id: 'wants', q: 'What are you after most?', multi: 1, o: ['Paid experience', 'Course credit', 'Something real for my resume', 'Meeting employers'] }]
};
const PLAN = {
  company: ['Send your sponsor application: about 5 minutes', 'A short call with the Hub team', 'Pick a project and meet your team'],
  university: ['Send your partner request: about 5 minutes', 'Review the MOU with your counsel', 'Share the opportunity with students'],
  community: ['Send your host application: about 10 minutes', 'The Hub team scores your project', 'Get matched with a sponsor and a student team'],
  student: ['Send your application: about 5 minutes', 'Finish three short training modules', 'Skills check and interview, then join the pool']
};
function renderOnb() {
  const qs = ONB[me.type], t = TYPES[me.type], o = st.onb, n = qs.length;
  const dots = `<div class="ob-dots" aria-hidden="true">${[0, ...qs.map((_, j) => j + 1), n + 1].map(j => `<span class="${j < o.i ? 'done' : j === o.i ? 'cur' : ''}"></span>`).join('')}</div>`;
  let body;
  if (o.i === 0) body = `<p class="eyebrow">Welcome to Keystone</p><h1 id="fh" tabindex="-1">Hi ${esc(me.name.split(' ')[0])}, let’s set up ${esc(me.org)}.</h1><p class="sub">Three quick questions, under a minute. Your answers shape your dashboard and help the Hub team prepare.</p><div class="ob-acts"><button type="button" class="btn go" id="ob-next">Let’s go ${ico('arrow', 18)}</button><button type="button" class="link" id="ob-skip">Skip for now</button></div>`;
  else if (o.i <= n) {
    const q = qs[o.i - 1], v = o.a[q.id], sel = x => q.multi ? (v || []).includes(x) : v === x, ok = q.multi ? (v || []).length : v;
    body = `<p class="eyebrow">Question ${o.i} of ${n}</p><h1 id="fh" tabindex="-1">${esc(q.q)}</h1>${q.multi ? '<p class="sub">Pick as many as you like.</p>' : ''}
      <div class="ob-opts${q.o.length > 3 ? ' two' : ''}" role="group" aria-labelledby="fh">${q.o.map(x => `<button type="button" class="ob-o${sel(x) ? ' on' : ''}" data-ob="${esc(x)}" aria-pressed="${sel(x) ? 'true' : 'false'}"><span class="ob-k">${q.multi ? '' : ''}</span><span>${esc(x)}</span><i>${ico('check', 18)}</i></button>`).join('')}</div>
      <div class="ob-acts"><button type="button" class="btn go" id="ob-next"${ok ? '' : ' disabled'}>${o.i === n ? 'Finish' : 'Continue'} ${ico('arrow', 18)}</button><button type="button" class="link" id="ob-back">Back</button></div>`;
  } else {
    body = `<div class="ob-done">${ico('check', 30)}</div><p class="eyebrow">You’re set up</p><h1 id="fh" tabindex="-1">Here’s your path, ${esc(me.name.split(' ')[0])}.</h1>
      <ol class="ob-plan">${PLAN[me.type].map((p, j) => `<li><span>${j + 1}</span><div>${esc(p)}</div></li>`).join('')}</ol>
      <p class="sub">Timing varies by term and by project. The Hub team keeps you posted at every step.</p>
      <div class="ob-acts"><a class="btn go" href="#${me.type}">Start my application ${ico('arrow', 18)}</a><a class="link" href="#account">Go to my dashboard</a></div>`;
  }
  return focusShell(`<div class="ob">${dots}<div class="ob-card">${body}</div></div>`, 'Account setup', o.i > n ? 'Done' : 'Skip setup');
}
async function saveOnb(skipped) {
  const data = Object.assign({}, st.onb.a, skipped ? { skipped: true } : {});
  me.onboarding = data;
  if (me.type === 'student' && data.hours && !st.a.student.hours) { st.a.student.hours = data.hours; saveDraft(); }
  try { if (sb && user) await sb.from('profiles').update({ onboarding: data, onboarded_at: new Date().toISOString() }).eq('id', user.id); } catch (e) {}
}

const FOCUS = ['Software and data', 'Engineering and making', 'Design and marketing', 'Business and operations', 'Education and youth', 'Food access', 'Health and wellness', 'Housing and neighborhoods', 'Environment'];
const PX = {
  company: [['industry', 'Industry', 'e.g. Engineering and construction'], ['hires', 'What you hire for', 'e.g. Software engineers, process engineers, analysts']],
  university: [['programs', 'Programs or offices involved', 'e.g. Speed School, Career Center, service learning']],
  community: [['serves', 'Who you serve', 'e.g. About 300 families a week in west Louisville'], ['hoods', 'Neighborhoods', 'e.g. Portland, Shawnee, Russell']],
  student: [['major', 'Major', 'e.g. Industrial engineering'], ['grad', 'Expected graduation', 'e.g. May 2028'], ['skills', 'Skills', 'e.g. Python, CAD, Figma']]
};
const PST = { draft: ['Draft', 'Not visible yet. Fill this in and submit it. The Hub team reviews every profile before other members can see it.'], submitted: ['Waiting for review', 'Thanks! The Hub team is reviewing your profile. We’ll email you once it’s live. You can keep editing in the meantime.'], live: ['Live', 'Members can see your profile in the directory. Changes you save show right away.'], changes: ['Changes requested', ''] };
const profOk = p => (p.bio || '').trim().length >= 30 && (p.tags || []).length > 0;
function dirCard(p, preview) {
  const t = TYPES[p.type] || TYPES.company, ex = p.extra || {}, px = PX[p.type] || [];
  const facts = px.map(([k, l]) => ex[k] ? `<div><dt>${esc(l)}</dt><dd>${esc(ex[k])}</dd></div>` : '').join('');
  return `<article class="mc${preview ? ' prev' : ''}" style="--c:${t.acc};--t:${t.accs}"><div class="mc-h"><span class="av" style="background:${t.acc}${t.dark ? ';color:var(--ink)' : ''}">${esc((p.org || p.name || '?').trim().charAt(0).toUpperCase())}</span><div><b>${esc(p.org || 'Your organization')}</b><small>${esc(p.name || '')}${p.title ? ' · ' + esc(p.title) : ''}</small></div><span class="mc-k">${esc(t.label)}</span></div>
    <p class="mc-bio">${esc(p.bio || (preview ? 'Your “About” text shows here.' : ''))}</p>${facts ? `<dl class="mc-f">${facts}</dl>` : ''}
    ${(p.tags || []).length ? `<div class="tags">${p.tags.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
    ${p.website || p.linkedin ? `<div class="mc-l">${p.website ? `<a href="${esc(p.website)}" target="_blank" rel="noopener">${ico('site', 16)} Website</a>` : ''}${p.linkedin ? `<a href="${esc(p.linkedin)}" target="_blank" rel="noopener">${ico('user', 16)} LinkedIn</a>` : ''}</div>` : ''}</article>`;
}
function renderProfile() {
  const p = st.pf || (st.pf = { bio: me.bio, website: me.website, linkedin: me.linkedin, tags: [...me.tags], extra: Object.assign({}, me.extra), show: me.show });
  const ro = !!st.viewAs, s = PST[me.pstatus] || PST.draft, live = me.pstatus === 'live';
  const pv = Object.assign({}, me, p);
  const fld = (id, label, val, ph, type) => `<label class="fld"><span>${esc(label)}</span>${type === 'area' ? `<textarea id="up-${id}" rows="4" placeholder="${esc(ph || '')}">${esc(val || '')}</textarea>` : `<input id="up-${id}" type="${type || 'text'}" value="${esc(val || '')}" placeholder="${esc(ph || '')}">`}</label>`;
  return `<div class="pg"><div class="pg-h"><h1 id="fh" tabindex="-1">Your profile</h1><p class="sub">This is how other Keystone members see ${esc(me.org)} once the Hub team approves it.</p></div>
    <div class="pstat pst-${esc(me.pstatus)}"><b>${esc(s[0])}</b><span>${esc(me.pstatus === 'changes' ? 'The Hub team asked for a few changes: ' + (me.note || 'see your email.') : s[1])}</span></div>
    <div class="pf-grid"><form class="pf" id="pf" novalidate><fieldset${ro ? ' disabled' : ''}>
      ${fld('bio', 'About ' + (me.type === 'student' ? 'you' : 'your organization'), p.bio, me.type === 'student' ? 'What you study, what you like building, and what you want to learn.' : 'What you do, who you serve, and why you joined Keystone.', 'area')}
      <p class="hint">At least a sentence or two.</p>
      <div class="pf-tags"><span class="lbl">Focus areas <span class="req" aria-hidden="true">*</span></span><div class="chips">${FOCUS.map(x => `<button type="button" class="chipb${p.tags.includes(x) ? ' on' : ''}" data-tag="${esc(x)}" aria-pressed="${p.tags.includes(x)}">${esc(x)}</button>`).join('')}</div></div>
      <div class="grid2">${(PX[me.type] || []).map(([k, l, ph]) => fld('x-' + k, l, p.extra[k], ph)).join('')}</div>
      <div class="grid2">${fld('website', 'Website', p.website, 'https://', 'url')}${fld('linkedin', 'LinkedIn', p.linkedin, 'https://linkedin.com/…', 'url')}</div>
      ${me.type === 'student' ? `<label class="tgl"><input type="checkbox" id="up-show"${p.show ? ' checked' : ''}><span><b>Show me in the member directory</b><small>Turn this off to stay hidden. The Hub team and your project team can still see you.</small></span></label>` : ''}
      <p class="muted pf-acct">Name, organization and role come from your account. <a href="#join">Edit account details</a></p>
      ${ro ? '' : `<div class="pf-acts"><span class="status" id="pf-msg" role="status"></span><button type="button" class="btn ghost" id="pf-save">${live ? 'Save changes' : 'Save draft'}</button>${live ? '' : `<button type="button" class="btn go" id="pf-submit">${me.pstatus === 'submitted' ? 'Save and keep in review' : 'Submit for review'}</button>`}</div>`}
    </fieldset></form>
    <aside class="pf-prev"><p class="lbl">How members see you</p>${dirCard(pv, true)}</aside></div></div>`;
}
function renderMembers() {
  if (me.pstatus !== 'live' && !isHub) return `<div class="pg"><div class="pg-h"><h1 id="fh" tabindex="-1">Members</h1></div><div class="empty"><b>The directory opens once your profile is live.</b><p>Finish your profile and submit it. Once the Hub team approves it, you can see everyone else in Keystone.</p><div class="ctas" style="justify-content:center"><a class="btn go" href="#profile">Finish my profile</a></div></div></div>`;
  const d = st.dir;
  if (!d) { loadDir(); return `<div class="pg"><div class="pg-h"><h1 id="fh" tabindex="-1">Members</h1></div>${loading()}</div>`; }
  const f = st.dirF || (st.dirF = { k: '', q: '' }), q = f.q.trim().toLowerCase();
  const list = d.filter(p => (!f.k || p.type === f.k) && (!q || [p.org, p.name, p.bio, (p.tags || []).join(' ')].join(' ').toLowerCase().includes(q)));
  const chip = (k, l) => `<button type="button" class="chipb${f.k === k ? ' on' : ''}" data-dk="${k}">${esc(l)}</button>`;
  return `<div class="pg"><div class="pg-h"><h1 id="fh" tabindex="-1">Members</h1><p class="sub">Everyone in Keystone with a live profile. Students can choose to stay hidden.</p></div>
    <div class="dirbar"><label class="srch">${ico('grid', 18)}<input id="dir-q" type="search" placeholder="Search by name, organization or focus" value="${esc(f.q)}" aria-label="Search members"></label><div class="chips">${chip('', 'Everyone')}${Object.keys(TYPES).map(k => chip(k, { company: 'Companies', university: 'Universities', community: 'Community groups', student: 'Students' }[k])).join('')}</div></div>
    <div class="mcs" id="dir-list">${list.map(p => dirCard(p)).join('') || '<div class="empty"><b>No one matches that yet.</b><p>Try a different search.</p></div>'}</div></div>`;
}
async function loadDir() { if (!sb || loadDir.busy) return; loadDir.busy = true; const { data } = await sb.from('directory').select('*').order('org'); st.dir = data || []; loadDir.busy = false; if (st.route === 'members') render(); }
function renderSubmitted(t) {
  const fl = F[t], mine = Object.values(apps).filter(x => x.kind === t).sort((x, y) => y.ts - x.ts);
  const lab = id => { for (const s of fl.steps) for (const f of s.fields || []) if (f.id === id) return [f.label, f]; return [id, null]; };
  const val = (f, v) => f && f.type === 'cards' ? (optsOf(f).find(o => o.v === v) || {}).t || v : Array.isArray(v) ? v.join(', ') : v;
  return `<div class="pg pg-narrow"><div class="pg-h"><h1 id="fh" tabindex="-1">${esc(fl.title)}</h1><p class="sub">${st.viewAs ? 'What this member sent. Drafts they haven’t sent stay on their own device.' : 'What you sent.'}</p></div>${mine.map(x => `<section class="dc"><div class="ar"><div><b>Ref ${esc(x.ref)}</b><small>Sent ${esc(fmtDate(x.ts))}</small></div><span class="st st-${esc(x.status)}">${esc(STATUS[x.status] || x.status)}</span></div><dl class="rev">${Object.keys(x.answers).filter(k => k !== 'agree' && x.answers[k] !== '' && !(Array.isArray(x.answers[k]) && !x.answers[k].length)).map(k => { const [l, f] = lab(k); return `<div><dt>${esc(l)}</dt><dd>${esc(val(f, x.answers[k]))}</dd></div>`; }).join('')}</dl></section>`).join('') || '<div class="empty"><b>Nothing sent yet.</b></div>'}</div>`;
}

function renderProjects() {
  const t = me ? me.type : '';
  const lead = { company: 'Every project here was vetted and scored by the Hub team. Pick one when you send your sponsor application, or ask us to match you.', community: 'These are the projects waiting for a sponsor and a team. Yours joins them once the Hub team approves it.', student: 'These are the kinds of projects student teams build. You’re matched to one after you’re Hub Ready.', university: 'These are the projects your students could join this term.' }[t] || '';
  const cards = projects.map(p => `<article class="pj"><div class="pj-h"><span class="pj-area">${esc(p.area)}</span>${p.sample ? '<span class="pj-s">Sample</span>' : ''}</div><h3>${esc(p.title)}</h3><p>${esc(p.host)}</p><div class="pj-f"><span>${ico('clock', 16)} ${p.weeks} weeks</span><span>${ico('user', 16)} ${p.students} students</span></div>${t === 'company' ? `<button type="button" class="btn sm" data-pick="${esc(p.id)}">Sponsor this project</button>` : ''}</article>`).join('');
  return `<div class="pg"><div class="pg-h"><h1 id="fh" tabindex="-1">${t === 'community' ? 'Project bank' : 'Open projects'}</h1><p class="sub">${esc(lead)}</p></div>
    ${projects.length ? `<div class="pjs">${cards}</div>${projects.some(p => p.sample) ? '<p class="note-sm">Projects marked Sample show how the bank works. Real projects are added as community groups are approved.</p>' : ''}` : '<div class="empty"><b>No open projects right now.</b><p>New ones are added as community groups are approved.</p></div>'}</div>`;
}


const GICON = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>';
const googleBlock = (verb) => gOK && !user ? `<button type="button" class="gbtn" id="google">${GICON}<span>${verb} with Google</span></button><div class="or"><span>or use your email</span></div>` : '';
const pwField = (val) => `<label class="fld pwf" data-f="password" for="f-join-password"><span>Choose a password <span class="req" aria-hidden="true">*</span></span><span class="pw"><input id="f-join-password" type="password" value="${esc(val || '')}" autocomplete="new-password" aria-required="true" aria-describedby="pw-hint"><button type="button" class="pwt" data-pw="f-join-password" aria-label="Show password">Show</button></span><span class="hint" id="pw-hint">At least 8 characters.</span><span class="msg" role="alert"></span></label>`;
function renderJoin(pre) {
  if (pre && !st.a.join.type) st.a.join.type = pre;
  if (me && !st.a.join._edit) { st.a.join = Object.assign({}, me, { _edit: 1 }); }
  const isEdit = !!me, finishing = !!user && !me;
  if (finishing && !st.a.join.name) { const m = user.user_metadata || {}; st.a.join.name = m.full_name || m.name || ''; }
  const fs = Object.fromEntries(jf().map(f => [f.id, f]));
  const fld = id => fs[id] ? fieldHTML('join', fs[id]) : '';
  const h = isEdit ? 'Your account' : finishing ? 'Finish your account' : 'Create your account';
  const sub = isEdit ? 'Update your details. Changing your organization type opens a different application.' : finishing ? 'Two quick details, then we open the right application for you.' : 'Takes about a minute. Then we open the right application for you.';
  const body = `${isEdit ? '' : googleBlock('Sign up')}${fld('type')}<div class="grid2">${fld('name')}${fld('email')}</div><div class="grid2">${fld('org')}${fld('title')}</div>${fs.password ? pwField(st.a.join.password) : ''}`;
  const foot = `<div class="ffoot auth-foot"><button class="btn go dark" type="submit" id="next">${isEdit ? 'Save changes' : finishing ? 'Save and continue' : 'Create account'}</button><span class="status">${user ? 'Signed in as <b>' + esc(user.email) + '</b>' : 'Already have an account? <a href="#signin">Sign in</a>'}</span></div>`;
  const side = isEdit ? `<div class="tip"><b>One account, one organization</b>Representing more than one? Tell the Hub team at <a href="mailto:support@thinkwellstrategies.com">support@thinkwellstrategies.com</a>.</div>`
    : `<div class="tip steps3"><b>How it works</b><ol><li class="on"><span>1</span><div><b>Create your account</b>About a minute.</div></li><li><span>2</span><div><b>Send your application</b>5 to 10 minutes. It saves as you go.</div></li><li><span>3</span><div><b>Hear from a person</b>The Hub team replies in 3 to 10 business days.</div></li></ol></div><div class="tip"><b>One account, one organization</b>Representing more than one? Tell the Hub team after you sign up.</div>`;
  return shell(`<form class="panel auth" id="form" data-k="join" novalidate>${isEdit ? '' : `<p class="eyebrow">Step 1 of 2${finishing ? ' · Almost done' : ''}</p>`}<h1 id="fh" tabindex="-1">${h}</h1><p class="sub">${sub}</p><div class="body">${body}</div>${foot}<p class="status" id="err" role="alert" style="color:var(--err);margin:12px 0 0"></p></form>`, side);
}

function renderSignin() {
  return shell(`<form class="panel auth" id="form" data-k="signin" novalidate><h1 id="fh" tabindex="-1">Sign in</h1><p class="sub">Welcome back. Pick up where you left off.</p>
    <div class="body">${googleBlock('Continue')}<div class="grid2 one">
      <label class="fld" data-f="si-email" for="si-email"><span>Email <span class="req" aria-hidden="true">*</span></span><input id="si-email" type="email" autocomplete="email" required><span class="msg" role="alert"></span></label>
      <label class="fld" data-f="si-pw" for="si-pw"><span>Password <span class="req" aria-hidden="true">*</span></span><input id="si-pw" type="password" autocomplete="current-password" required><span class="msg" role="alert"></span></label>
    </div></div>
    <div class="ffoot"><button type="button" class="back" id="forgot">Forgot your password?</button><button class="btn go dark" type="submit" id="next">Sign in</button></div>
    <p class="status" id="err" role="alert" style="margin:10px 0 0;color:${notice && notice.startsWith('You’re') ? 'var(--teal)' : 'var(--err)'}">${notice ? esc(notice) : ''}</p><p class="alt-l">New to Keystone? <a href="#join">Create an account</a></p></form>`,
    `<div class="tip"><b>New here?</b>Create an account for your organization in about a minute.<div style="margin-top:12px"><a class="btn sm dark" href="#join">Create account</a></div></div>`);
}
function renderCheck(email) {
  return shell(`<div class="panel"><h1 id="fh" tabindex="-1">Check your email</h1><p class="sub">We sent a confirmation link to <b>${esc(email)}</b>. Open it to confirm your account, and you will land back here, signed in.</p><p class="status" style="margin-top:18px">Nothing yet? Check your spam folder, or <a href="#join">try again</a>.</p></div>`);
}
function renderReset() {
  return shell(`<form class="panel" id="form" data-k="reset" novalidate><h1 id="fh" tabindex="-1">Choose a new password</h1>
    <div class="body"><label class="fld" data-f="np" for="np"><span>New password <span class="req" aria-hidden="true">*</span></span><input id="np" type="password" autocomplete="new-password" required><span class="msg" role="alert"></span></label></div>
    <div class="ffoot"><span></span><button class="btn go dark" type="submit" id="next">Save password</button></div><p class="status" id="err" role="alert" style="margin:10px 0 0;color:var(--err)"></p></form>`);
}

function nextStep() {
  const t = me.type, fl = F[t];
  const mine = Object.values(apps).filter(x => x.kind === t).sort((x, y) => y.ts - x.ts), last = mine[0];
  const ds = st.step[t] || 0, draft = !last && ds > 0 && ds < fl.steps.length - 1;
  const browse = ['company', 'student', 'community'].includes(t) ? `<a class="btn ghost" href="#projects">${t === 'community' ? 'See the project bank' : 'Browse open projects'}</a>` : '';
  if (['draft', 'changes'].includes(me.pstatus) && !st.pfLater) return { stage: 2, tag: me.pstatus === 'changes' ? 'Changes requested' : 'Your next step', h: me.pstatus === 'changes' ? 'Update your profile' : 'Create your profile', p: me.pstatus === 'changes' ? 'The Hub team asked for a few changes before your profile goes live.' : 'Your profile goes live to other Keystone members once the Hub team approves it. It takes about 3 minutes.', cta: `<a class="btn go" href="#profile">${me.pstatus === 'changes' ? 'Update profile' : 'Create my profile'} ${ico('arrow', 18)}</a><button type="button" class="btn ghost" id="pf-later">Do this later</button>` };
  if (!last && !draft) return { stage: 2, tag: 'Your next step', h: fl.title, p: `About ${t === 'community' ? '10' : '5'} minutes. It saves as you go, so you can stop and come back.`, cta: `<a class="btn go" href="#${t}">Start application ${ico('arrow', 18)}</a>${browse}` };
  if (draft) { const pct = Math.round(ds / (fl.steps.length - 1) * 100); return { stage: 2, tag: 'Pick up where you left off', h: `Finish your application`, p: `You’re on step ${ds + 1} of ${fl.steps.length - 1}. Your answers are saved on this device.`, bar: pct, cta: `<a class="btn go" href="#${t}">Continue ${ico('arrow', 18)}</a>` }; }
  const s = last.status;
  if (s === 'new' || s === 'in_review') return { stage: 3, tag: 'In review', icon: 'clock', h: 'We’re reviewing your application', p: 'The Hub team usually replies within 3 to 10 business days. There’s nothing you need to do right now; we’ll email you.', cta: browse };
  if (s === 'approved') return { stage: 4, tag: 'Approved', icon: 'check', h: { company: 'You’re approved. Pick your project.', university: 'You’re approved. The MOU is next.', community: 'Your project is in the bank', student: 'You’re approved. Training is next.' }[t], p: { company: 'Choose a project from the bank and the Hub team will set up your kickoff call.', university: 'The Hub team will send the partner MOU for your counsel to review.', community: 'We’re matching it with a sponsor and a student team. We’ll email you when it’s matched.', student: 'Next come three short training modules, then a skills check and an interview.' }[t], cta: browse };
  if (s === 'matched') return { stage: 5, tag: 'Matched', icon: 'check', h: 'You’re matched', p: 'The Hub team will reach out to schedule your kickoff and introduce everyone.', cta: '' };
  return { stage: 2, tag: 'Update', h: s === 'declined' ? 'Not a fit this term' : 'Application withdrawn', p: 'You can apply again for a future term. Questions? Email support@thinkwellstrategies.com.', cta: `<a class="btn go" href="#${t}">Start a new application</a>` };
}
function renderDash() {
  const t = TYPES[me.type], fl = F[me.type], n = nextStep();
  const steps = ['Create your account', 'Finish setup', ...fl.next.slice(1)];
  const mine = Object.values(apps).filter(x => x.kind === me.type).sort((x, y) => y.ts - x.ts);
  const ob = me.onboarding && !me.onboarding.skipped ? ONB[me.type].map(q => me.onboarding[q.id]).flat().filter(Boolean) : [];
  const appCard = mine.length ? mine.map(x => `<div class="ar"><div><b>${esc(fl.title)}</b><small>Ref ${esc(x.ref)} · sent ${esc(fmtDate(x.ts))}</small></div><span class="st st-${esc(x.status)}">${esc(STATUS[x.status] || x.status)}</span></div>`).join('')
    : `<p class="muted">${n.bar != null ? `In progress: ${n.bar}% done.` : 'Not started yet.'}</p><a class="link" href="#${me.type}">${n.bar != null ? 'Continue' : 'Start'} ${ico('arrow', 16)}</a>`;
  return `<div class="pg dash2">
    <div class="pg-h"><p class="muted">${greet()}</p><h1 id="fh" tabindex="-1">${esc(me.name.split(' ')[0])}, here’s where things stand</h1><span class="chip" style="background:${t.accs}">${esc(t.label)} · ${esc(me.org)}</span></div>
    <section class="hero-step" style="--acc:${t.acc}"><div class="hs-tag">${n.icon ? ico(n.icon, 16) : ''}<span>${esc(n.tag)}</span></div><h2>${esc(n.h)}</h2><p>${esc(n.p)}</p>${n.bar != null ? `<div class="hs-bar" role="progressbar" aria-valuenow="${n.bar}" aria-valuemin="0" aria-valuemax="100" aria-label="Application progress"><span style="width:${n.bar}%"></span></div>` : ''}${n.cta ? `<div class="ctas">${n.cta}</div>` : ''}</section>
    <section class="trk" aria-label="Your progress"><h2>Your progress</h2><ol>${steps.map((s, i) => `<li class="${i < n.stage ? 'done' : i === n.stage ? 'cur' : ''}"><span class="dot">${i < n.stage ? ico('check', 14) : i + 1}</span><span class="lb">${esc(s)}</span>${i === n.stage ? '<span class="now">You’re here</span>' : ''}</li>`).join('')}</ol></section>
    <div class="cards3">
      <section class="dc"><h3>${ico('app', 18)} Your application</h3>${appCard}</section>
      <section class="dc"><h3>${ico('user', 18)} Your profile</h3><span class="st pst-${esc(me.pstatus)}">${esc((PST[me.pstatus] || PST.draft)[0])}</span><p class="muted">${me.pstatus === 'live' ? (me.type === 'student' && !me.show ? 'Approved. Hidden from the directory by your choice.' : 'Members can find you in the directory.') : 'Other members see you once the Hub team approves it.'}</p><a class="link" href="#profile">${me.pstatus === 'draft' ? 'Create profile' : 'Edit profile'} ${ico('arrow', 16)}</a></section>
      ${me.type === 'company' ? `<section class="dc"><h3>${ico('mail', 18)} Project updates</h3><p class="muted">Once you’re matched, how often should we send updates? You’re always invited to the end-of-term showcase.</p><div class="upd" role="radiogroup" aria-label="Project updates">${[['weekly', 'Weekly updates'], ['milestones', 'Milestones only'], ['end', 'Only at the end']].map(([v, l]) => `<button type="button" role="radio" class="chipb${(me.prefs.updates || 'milestones') === v ? ' on' : ''}" aria-checked="${(me.prefs.updates || 'milestones') === v}" data-upd="${v}">${l}</button>`).join('')}</div><span class="status" id="upd-msg" role="status"></span></section>` : ''}
      <section class="dc"><h3>${ico('check', 18)} Your setup</h3>${ob.length ? `<div class="tags">${ob.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : '<p class="muted">You skipped setup. It takes under a minute.</p>'}<a class="link" href="#welcome">${ob.length ? 'Edit answers' : 'Finish setup'} ${ico('arrow', 16)}</a></section>
      <section class="dc"><h3>${ico('mail', 18)} Need a hand?</h3><p class="muted">A person on the Hub team reads every message.</p><a class="link" href="mailto:support@thinkwellstrategies.com">support@thinkwellstrategies.com</a></section>
    </div></div>`;
}

function renderFlow(key) {
  const fl = F[key], c = TYPES[key];
  const i = Math.min(st.step[key] || 0, fl.steps.length - 1), s = fl.steps[i], n = fl.steps.length;
  let body = '';
  if (s.kind === 'intro') body = `<ul class="bens">${s.bens.map(([b, t]) => `<li><i>${tick(c.dark ? '#1D2433' : '#fff')}</i><div><b>${esc(b)}</b><span>${esc(t)}</span></div></li>`).join('')}</ul>`;
  else if (s.kind === 'review') body = (s.invoice ? invoiceHTML() : '') + reviewHTML(key) + s.fields.map(f => fieldHTML(key, f)).join('');
  else if (s.kind === 'done') { const r = st.sent; body = `<div class="okmark">${tick(c.dark ? '#7A5A10' : c.acc)}</div><p class="status">${r ? (r.saved ? `Reference <b>${esc(r.id)}</b>. Saved to your account and sent to the Hub team.` : `Something went wrong and this was not sent: ${esc(r.err || 'please try again')}. Your answers are still saved on this device.`) : ''}</p><div class="ctas"><a class="btn dark" href="#account">Go to my account</a></div>`; }
  else body = s.keep ? s.fields.map(f => fieldHTML(key, f)).join('') : fieldsBlock(key, s.fields);
  if (s.note) body += `<div class="note">${esc(s.note)}</div>`;
  const nextLbl = s.kind === 'intro' ? 'Get started' : s.kind === 'review' ? 'Send application' : 'Continue';
  return `<div class="wrap">
    <div class="bar2" aria-hidden="true">${fl.steps.map((_, j) => `<span class="${j < i ? 'done' : j === i ? 'cur' : ''}"></span>`).join('')}</div>
    <div class="barl">${fl.steps.map((x, j) => `<span class="${j === i ? 'cur' : ''}">${j === i ? `Step ${j + 1} of ${n} · ` : ''}${esc(x.l)}</span>`).join('')}</div>
    <div class="fgrid"><form class="panel" id="form" data-k="${key}" novalidate>
      <span class="pill" style="background:var(--accs)">${esc(c.label)} · ${esc(me.org)}</span>
      <h1 tabindex="-1" id="fh" style="margin-top:14px">${esc(s.h)}</h1>${s.sub ? `<p class="sub">${esc(s.sub)}</p>` : ''}
      <div class="body">${body}</div>
      ${s.kind === 'done' ? '' : `<div class="ffoot">${i > 0 ? '<button type="button" class="back" id="back">Back</button>' : '<span class="status">Your answers are kept on this device until you send.</span>'}<button class="btn go${c.dark ? ' dk' : ''}" type="submit" id="next">${nextLbl}</button></div><p class="status" id="err" role="alert" style="margin:10px 0 0;color:var(--err)"></p>`}
    </form><aside class="side">${fl.side.map(([t, d, soft]) => `<div class="tip${soft ? ' soft' : ''}"><b>${esc(t)}</b>${d}</div>`).join('')}<a class="back" href="#account" style="align-self:flex-start">Save and go to my account</a></aside></div></div>`;
}

function gate(key) {
  if (!me) return shell(`<div class="panel"><h1 id="fh" tabindex="-1">Create an account first</h1><p class="sub">Applications live in your account, so you can save them and see where they stand.</p><div class="ctas" style="margin-top:24px"><a class="btn dark" href="#join-${key}">Create a ${esc(TYPES[key].label.toLowerCase())} account</a></div></div>`);
  return shell(`<div class="panel"><h1 id="fh" tabindex="-1">This application is for ${esc(TYPES[key].label.toLowerCase())} accounts</h1><p class="sub">Your account is set up for ${esc(me.org)} as a ${esc(TYPES[me.type].label.toLowerCase())}.</p><div class="ctas" style="margin-top:24px"><a class="btn dark" href="#${me.type}">Open my application</a><a class="btn ghost" href="#join">Change account type</a></div></div>`);
}

function render() {
  const r = st.route, app = $('#app');
  document.body.classList.toggle('in-app', r !== 'home');
  document.body.classList.remove('nav-open');
  $('#acct').textContent = me ? 'My account' : user ? 'Finish account' : 'Create account';
  $('#acct').setAttribute('href', me ? '#account' : '#join');
  const sl = $('#signinL'); if (sl) sl.hidden = !!user;
  if (r === 'home') return;
  if (!acctReady) { app.innerHTML = loading(); return; }
  if (r === 'hub') {
    if (!user) { location.hash = 'signin'; return; }
    if (!isHub) { app.innerHTML = appShell(`<div class="pg"><div class="empty"><b>Hub team only</b><p>This workspace is for the Keystone Collective Hub team.</p></div></div>`, 'hub', 'Hub workspace'); return; }
    app.innerHTML = focusShell('<div id="hubmount"></div>', 'Hub workspace', me ? 'My dashboard' : 'Exit'); window.KCHub && window.KCHub.render($('#hubmount'), sb); return;
  }
  if (r === 'check') app.innerHTML = authShell(shell(renderCheck(st.checkEmail || 'your email')));
  else if (r === 'reset') app.innerHTML = authShell(shell(renderReset()));
  else if (r === 'signin') { if (me) { location.hash = 'account'; return; } app.innerHTML = authShell(renderSignin()); }
  else if (r.startsWith('join')) {
    const pre = r.split('-')[1];
    if (me && pre && me.type === pre && !st.a.join._edit) { location.hash = pre; return; }
    setAcc(app, st.a.join.type || pre || (me && me.type));
    if (st.viewAs) { location.hash = 'profile'; return; }
    const v = renderJoin(TYPES[pre] ? pre : '');
    app.innerHTML = me ? appShell(`<div class="pg pg-narrow">${v}</div>`, 'join', 'Profile') : authShell(v);
  }
  else if (r === 'welcome') { if (st.viewAs) { location.hash = 'account'; return; } if (!me) { location.hash = user ? 'join' : 'signin'; return; } setAcc(app, me.type); app.innerHTML = renderOnb(); }
  else if (r === 'account') {
    if (!me) { location.hash = user ? 'join' : 'signin'; return; }
    if (!me.onboarding && !st.viewAs) { st.onb = { i: 0, a: {} }; location.hash = 'welcome'; return; }
    setAcc(app, me.type); app.innerHTML = appShell(renderDash(), 'account', 'Home');
  }
  else if (r === 'profile') { if (!me) { location.hash = user ? 'join' : 'signin'; return; } setAcc(app, me.type); app.innerHTML = appShell(renderProfile(), 'profile', 'Profile'); }
  else if (r === 'members') { if (!me) { location.hash = user ? 'join' : 'signin'; return; } setAcc(app, me.type); app.innerHTML = appShell(renderMembers(), 'members', 'Members'); }
  else if (r === 'projects') { if (!me) { location.hash = user ? 'join' : 'signin'; return; } setAcc(app, me.type); app.innerHTML = appShell(renderProjects(), 'projects', me.type === 'community' ? 'Project bank' : 'Open projects'); }
  else if (F[r]) {
    setAcc(app, r);
    if (!me) app.innerHTML = authShell(gate(r));
    else if (st.viewAs) app.innerHTML = appShell(renderSubmitted(r), 'app', F[r].title);
    else if (me.type === r) app.innerHTML = focusShell(renderFlow(r), F[r].title);
    else app.innerHTML = appShell(`<div class="pg pg-narrow">${gate(r)}</div>`, 'app', 'Application');
  }
  if (render.moved) { const fh = $('#fh'); fh && fh.focus({ preventScroll: true }); render.moved = false; }
}

function readStep(key) {
  if (key === 'signin' || key === 'reset') return;
  const s = key === 'join' ? { fields: jf() } : F[key].steps[st.step[key] || 0];
  for (const f of s.fields) {
    const id = `f-${key}-${f.id}`;
    if (f.type === 'cards') { const r = document.querySelector(`input[name="${id}"]:checked`); if (r) st.a[key][f.id] = r.value; }
    else if (f.type === 'checks') { if (document.querySelector(`[data-f="${f.id}"]`)) st.a[key][f.id] = [...document.querySelectorAll(`[data-f="${f.id}"] input:checked`)].map(x => x.value); }
    else { const el = document.getElementById(id); if (el) st.a[key][f.id] = el.value.trim(); }
  }
  saveDraft();
}
function validate(key) {
  const s = key === 'join' ? { fields: jf() } : F[key].steps[st.step[key] || 0];
  let first = null;
  for (const f of s.fields) {
    const v = st.a[key][f.id];
    const all = f.id === 'agree' || f.id === 'commit';
    const empty = Array.isArray(v) ? (all ? v.length < f.opts.length : !v.length) : !v;
    let m = '';
    if (f.req && empty) m = f.type === 'checks' ? (all ? 'Please check every box to continue.' : 'Pick at least one.') : (f.type === 'cards' || f.type === 'select') ? 'Please choose one.' : 'This is required.';
    else if (v && f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) m = 'That email does not look right.';
    else if (v && f.id === 'zip' && !/^\d{5}$/.test(v)) m = 'Use a 5-digit ZIP code.';
    else if (v && f.type === 'password' && v.length < 8) m = 'Use at least 8 characters.';
    else if (v && f.type === 'url' && !/^https?:\/\/\S+\.\S+/.test(v)) m = 'Start with https://';
    const box = document.querySelector(`[data-f="${f.id}"]`);
    if (box) { box.classList.toggle('bad', !!m); const ms = box.querySelector('.msg'); if (ms) ms.textContent = m; }
    if (m && !first) first = box;
  }
  if (first) { const el = first.querySelector('input,select,textarea'); el && el.focus(); }
  return !first;
}
const go = () => { render.moved = true; render(); scrollTo({ top: 0 }); };

addEventListener('submit', async e => {
  e.preventDefault();
  if (st.viewAs) return;
  const form = e.target, key = form.dataset.k;
  if (!key || key === 'signin' || key === 'reset') return;
  readStep(key);
  if (!validate(key)) return;
  const b = $('#next');
  const errBox = $('#err'), fail = (m, label) => { if (errBox) errBox.textContent = m; b.disabled = false; b.textContent = label; };
  if (!sb) { fail('Accounts are not connected yet. Please try again later.', b.textContent); return; }
  if (key === 'join') {
    const j = st.a.join, label = b.textContent;
    b.disabled = true; b.textContent = 'Saving…';
    if (!user) {
      const { data, error } = await sb.auth.signUp({ email: j.email, password: j.password, options: { data: { type: j.type, name: j.name, org: j.org, title: j.title || '' }, emailRedirectTo: location.origin + location.pathname } });
      if (error) { fail(error.message, label); return; }
      st.a.join = {}; saveDraft();
      if (data.session) { await loadAccount(); location.hash = 'account'; }
      else { st.checkEmail = j.email; location.hash = 'check'; }
      return;
    }
    me = Object.assign({}, me || {}, { type: j.type, name: j.name, email: user.email, org: j.org, title: j.title || '' });
    const err = await saveProfile();
    if (err) { fail(err, label); return; }
    st.a.join = {}; saveDraft();
    location.hash = 'account'; return;
  }
  const fl = F[key], i = st.step[key] || 0;
  if (fl.steps[i].kind === 'review') {
    b.disabled = true; b.textContent = 'Sending…';
    const id = ({ company: 'CP', university: 'UN', community: 'CM', student: 'ST' }[key]) + '-' + Date.now().toString(36).toUpperCase().slice(-6);
    const doc = { kind: key, ref: id, status: 'new', org: me.org, contact: { name: me.name, email: me.email }, answers: st.a[key], ts: Date.now() };
    if (key === 'company') doc.pricing = { tier: st.a.company.tier, fee: st.a.company.tier === 'anchor' ? P.anchorFee : P.projectFee, coordFee: P.coordFee, stipend: P.stipend };
    const { error } = await sb.from('applications').insert({ ref: id, kind: key, org: me.org, answers: st.a[key], pricing: doc.pricing || null });
    if (error) { st.sent = { id, saved: false, err: error.message }; }
    else { apps[id] = { ref: id, kind: key, status: 'new', ts: Date.now() }; st.sent = { id, saved: true }; st.a[key] = {}; }
  }
  st.step[key] = Math.min(i + 1, fl.steps.length - 1);
  if (fl.steps[st.step[key]].kind === 'done') { saveDraft(); go(); st.step[key] = 0; saveDraft(); return; }
  saveDraft(); go();
});
addEventListener('submit', async e => {
  const key = e.target.dataset.k; if (key !== 'signin' && key !== 'reset') return;
  e.preventDefault();
  const b = $('#next'), errBox = $('#err');
  if (!sb) { errBox.textContent = 'Accounts are not connected yet.'; return; }
  b.disabled = true;
  if (key === 'signin') {
    const email = $('#si-email').value.trim(), pw = $('#si-pw').value;
    if (!email || !pw) { errBox.textContent = 'Enter your email and password.'; b.disabled = false; return; }
    const { error } = await sb.auth.signInWithPassword({ email, password: pw });
    if (error) { errBox.textContent = error.message; b.disabled = false; return; }
    notice = null; await loadAccount(); location.hash = me ? 'account' : 'join';
  } else {
    const np = $('#np').value;
    if (np.length < 8) { errBox.textContent = 'Use at least 8 characters.'; b.disabled = false; return; }
    const { error } = await sb.auth.updateUser({ password: np });
    if (error) { errBox.textContent = error.message; b.disabled = false; return; }
    location.hash = 'account';
  }
});
addEventListener('click', async e => {
  if (e.target.id === 'apscrim') { document.body.classList.remove('nav-open'); return; }
  const t = e.target.closest('button,a'); if (!t) return;
  if (t.dataset.pw) { const i = document.getElementById(t.dataset.pw); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; t.textContent = show ? 'Hide' : 'Show'; t.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); return; }
  if (t.id === 'google' && sb) { const f = $('#form'); if (f) readStep(f.dataset.k); saveDraft(); t.disabled = true; const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }); if (error) { t.disabled = false; const e = $('#err'); if (e) e.textContent = error.message; } return; }
  if (t.id === 'signout' && sb) { await sb.auth.signOut(); me = null; user = null; apps = {}; isHub = false; notice = 'You’re signed out.'; location.hash = 'signin'; render(); return; }
  if (t.id === 'va-exit') { endViewAs(); return; }
  if (st.viewAs && (t.id === 'signout' || t.id === 'pf-save' || t.id === 'pf-submit' || t.dataset.upd || t.dataset.pick || t.id === 'startapp')) { e.preventDefault(); return; }
  if (t.id === 'pf-later') { st.pfLater = true; render(); return; }
  if (t.dataset.tag && st.pf) { readPf(); const v = t.dataset.tag, tg = st.pf.tags; st.pf.tags = tg.includes(v) ? tg.filter(x => x !== v) : [...tg, v]; const y = scrollY; render(); scrollTo({ top: y }); return; }
  if (t.dataset.dk != null) { st.dirF.k = t.dataset.dk; render(); return; }
  if ((t.id === 'pf-save' || t.id === 'pf-submit') && st.pf) {
    readPf(); const p = st.pf, msg = $('#pf-msg'), sub = t.id === 'pf-submit';
    if (sub && !profOk(p)) { msg.style.color = 'var(--err)'; msg.textContent = 'Add an “About” of at least a sentence or two, and pick at least one focus area.'; return; }
    for (const u of [p.website, p.linkedin]) if (u && !/^https?:\/\/\S+\.\S+/.test(u)) { msg.style.color = 'var(--err)'; msg.textContent = 'Links need to start with https:// and be a full web address.'; return; }
    t.disabled = true; msg.style.color = 'var(--mute)'; msg.textContent = 'Saving…';
    const row = { bio: p.bio.trim(), website: p.website.trim(), linkedin: p.linkedin.trim(), tags: p.tags, extra: p.extra, show_in_directory: p.show };
    if (sub || me.pstatus === 'changes' && sub) row.profile_status = 'submitted';
    const { error } = sb ? await sb.from('profiles').update(row).eq('id', user.id) : { error: { message: 'Accounts are not connected.' } };
    t.disabled = false;
    if (error) { msg.style.color = 'var(--err)'; msg.textContent = error.message; return; }
    Object.assign(me, { bio: row.bio, website: row.website, linkedin: row.linkedin, tags: row.tags, extra: row.extra, show: row.show_in_directory });
    if (row.profile_status) me.pstatus = row.profile_status;
    st.pf = null; st.dir = null; render(); const m2 = $('#pf-msg'); if (m2) { m2.style.color = 'var(--teal)'; m2.textContent = sub ? 'Sent to the Hub team for review.' : 'Saved.'; } return;
  }
  if (t.dataset.upd) {
    me.prefs = Object.assign({}, me.prefs, { updates: t.dataset.upd }); render();
    const { error } = sb ? await sb.from('profiles').update({ prefs: me.prefs }).eq('id', user.id) : { error: null };
    const m3 = $('#upd-msg'); if (m3) { m3.style.color = error ? 'var(--err)' : 'var(--teal)'; m3.textContent = error ? error.message : 'Saved.'; } return;
  }
  if (t.id === 'apmenu') { const o = document.body.classList.toggle('nav-open'); t.setAttribute('aria-expanded', o ? 'true' : 'false'); return; }
  if (t.dataset.pick) { st.a.company.project = t.dataset.pick; st.step.company = Math.max(st.step.company || 0, 1); saveDraft(); location.hash = 'company'; return; }
  if (t.dataset.ob != null && st.onb) { const q = ONB[me.type][st.onb.i - 1], v = t.dataset.ob; if (q.multi) { const c = st.onb.a[q.id] || []; st.onb.a[q.id] = c.includes(v) ? c.filter(x => x !== v) : [...c, v]; } else st.onb.a[q.id] = v; const keep = scrollY; render(); scrollTo({ top: keep }); return; }
  if (t.id === 'ob-next' && st.onb) { st.onb.i++; if (st.onb.i > ONB[me.type].length) await saveOnb(false); go(); return; }
  if (t.id === 'ob-back' && st.onb) { st.onb.i = Math.max(0, st.onb.i - 1); go(); return; }
  if ((t.id === 'ob-skip' || (t.classList.contains('fs-exit') && st.route === 'welcome' && st.onb && st.onb.i <= ONB[me.type].length)) && st.onb) { e.preventDefault(); if (!me.onboarding || me.onboarding.skipped) await saveOnb(true); location.hash = 'account'; return; }
  if (t.id === 'forgot' && sb) {
    const email = $('#si-email').value.trim(), errBox = $('#err');
    if (!email) { errBox.textContent = 'Enter your email first, then press Forgot your password.'; return; }
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    errBox.style.color = error ? 'var(--err)' : 'var(--teal)';
    errBox.textContent = error ? error.message : 'Check your email for a link to reset your password.';
    return;
  }
  const key = st.route;
  if (t.id === 'back') { readStep(key); st.step[key] = Math.max(0, (st.step[key] || 0) - 1); saveDraft(); go(); }
  else if (t.dataset.goto) { st.step[key] = +t.dataset.goto; saveDraft(); go(); }
  else if (t.id === 'startapp' && Object.values(apps).some(a => a.kind === me.type)) { st.step[me.type] = st.step[me.type] || 0; }
});
function readPf() { const p = st.pf; if (!p) return; const g = id => { const el = document.getElementById('up-' + id); return el ? el.value : undefined; };
  if (g('bio') !== undefined) p.bio = g('bio'); if (g('website') !== undefined) p.website = g('website'); if (g('linkedin') !== undefined) p.linkedin = g('linkedin');
  (PX[me.type] || []).forEach(([k]) => { const v = g('x-' + k); if (v !== undefined) p.extra[k] = v.trim(); });
  const s = document.getElementById('up-show'); if (s) p.show = s.checked; }
addEventListener('input', e => {
  if (e.target.id === 'dir-q' && st.dirF) { st.dirF.q = e.target.value; const pos = e.target.selectionStart; render(); const q = $('#dir-q'); if (q) { q.focus(); q.setSelectionRange(pos, pos); } return; }
  if (e.target.closest('#pf')) { readPf(); const pv = $('.pf-prev'); if (pv) pv.innerHTML = '<p class="lbl">How members see you</p>' + dirCard(Object.assign({}, me, st.pf), true); return; } const f = e.target.closest('#form'); if (!f) return; readStep(f.dataset.k); const box = e.target.closest('.bad'); if (box) { box.classList.remove('bad'); const m = box.querySelector('.msg'); if (m) m.textContent = ''; } });
addEventListener('change', e => { const f = e.target.closest('#form'); if (!f) return; readStep(f.dataset.k); if (f.dataset.k === 'join' && e.target.type === 'radio') { setAcc($('#app'), st.a.join.type); const l = document.querySelector('[data-f="org"] > span'); if (l) l.innerHTML = esc(TYPES[st.a.join.type].org) + ' <span class="req" aria-hidden="true">*</span>'; } });

const AUTH_RE = /(^|&)(access_token|error_description|error_code)=/;
let authReturn = AUTH_RE.test(location.hash.slice(1)) ? new URLSearchParams(location.hash.slice(1)) : null;
async function startViewAs(id) {
  if (!acctReady) { setTimeout(() => startViewAs(id), 300); return; }
  if (!isHub || !sb) { location.hash = 'account'; return; }
  st.route = 'account'; $('#app').innerHTML = loading();
  const [p, r] = await Promise.all([sb.from('profiles').select('*').eq('id', id).maybeSingle(), sb.from('applications').select('ref,kind,status,created_at,answers').eq('user_id', id).order('created_at', { ascending: false })]);
  if (!p.data) { location.hash = 'hub'; return; }
  if (!st.viewAs) st.real = { me, apps };
  me = profOf(p.data); apps = {}; (r.data || []).forEach(x => { apps[x.ref] = appOf(x); });
  st.viewAs = { id }; st.pf = null; history.replaceState(null, '', location.pathname + '#account'); go();
}
function endViewAs() { if (st.real) { me = st.real.me; apps = st.real.apps; } st.viewAs = null; st.real = null; st.pf = null; location.hash = 'hub'; }
function route() {
  const h = location.hash.slice(1);
  if (AUTH_RE.test(h)) { if (!authReturn) authReturn = new URLSearchParams(h); st.route = 'account'; render(); return; }
  if (h === 'welcome' && !st.onb) st.onb = { i: 0, a: Object.assign({}, (me && me.onboarding) || {}) };
  if (h.startsWith('as-')) { startViewAs(h.slice(3)); return; }
  if (h === 'profile') st.pf = null;
  const app = ['account', 'join', 'signin', 'check', 'reset', 'hub', 'welcome', 'projects', 'profile', 'members'].includes(h) || h.startsWith('join-') || F[h];
  if (!h.startsWith('join') && st.a.join._edit) { st.a.join = {}; }
  if (app) { st.route = h; go(); }
  else { st.route = 'home'; render(); if (h && h !== 'home') { const el = document.getElementById(h); el && el.scrollIntoView(); } else scrollTo({ top: 0 }); }
}
addEventListener('hashchange', route);
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('nav-open')) { document.body.classList.remove('nav-open'); const m = $('#apmenu'); if (m) { m.setAttribute('aria-expanded', 'false'); m.focus(); } } });

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ step: st.step, a: Object.assign({}, st.a, { join: Object.assign({}, st.a.join, { password: '' }) }) }));
const start = d => { loadDraft(); if (d && d.a) { Object.assign(st.a, d.a); st.step = d.step || st.step; } route(); };
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});

const timeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);
(async () => {
  try {
    const cfg = window.KC_CONFIG || {};
    if (window.supabase && cfg.url && cfg.key) sb = window.supabase.createClient(cfg.url, cfg.key);
    if (sb) {
      timeout(fetch(cfg.url + '/auth/v1/settings', { headers: { apikey: cfg.key } }).then(r => r.json()), 6000).then(s => { gOK = !!(s && s.external && s.external.google); if (gOK && ['join', 'signin'].includes(st.route.split('-')[0])) render(); }).catch(() => {});
      sb.auth.onAuthStateChange((ev) => {
        if (ev === 'PASSWORD_RECOVERY') { location.hash = 'reset'; return; }
        if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT') setTimeout(async () => { await loadAccount(); render(); }, 0);
      });
      const [ps, pj] = (await timeout(Promise.all([sb.from('settings').select('value').eq('key', 'pricing').maybeSingle(), sb.from('projects').select('id,title,host,area,weeks,students,sample').eq('status', 'open').order('created_at')]), 8000)) || [];
      if (ps && ps.data) P = Object.assign(P, ps.data.value);
      if (pj && pj.data) projects = pj.data;
    }
  } catch (e) {}
  await timeout(loadAccount(), 8000);
  acctReady = true;
  if (authReturn) {
    const ret = authReturn; authReturn = null;
    if (ret.get('error_description')) { notice = 'That link has expired or was already used. Sign in below, or use "Forgot your password?" to get a new link.'; location.hash = 'signin'; }
    else if (ret.get('type') === 'recovery') location.hash = 'reset';
    else location.hash = me ? 'account' : user ? 'join' : 'signin';
    history.replaceState(null, '', location.pathname + location.hash);
    return;
  }
  render();
})();
}
