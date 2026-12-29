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
    { l: 'Problem', h: 'The problem', sub: 'Plain words are best. We help you shape it into a project.', fields: [['problem', 'What is the problem?', 'textarea', 1, 'e.g. We track donations on paper and run out of the wrong things.'], ['result', 'What would a good result look like by the end of the term?', 'textarea', 1, 'e.g. A simple tracker our volunteers can use on a phone.'], ['area', 'Closest area', 'select', 1, '', ['Software or data', 'Engineering or making', 'Business or operations', 'Design or marketing', 'Not sure']]] },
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

async function loadAccount() {
  me = null; apps = {}; user = null; isHub = false;
  if (sb) {
    try {
      const { data } = await sb.auth.getSession();
      user = data && data.session ? data.session.user : null;
      if (user) {
        const { data: p } = await sb.from('profiles').select('type,name,email,org,title').eq('id', user.id).maybeSingle();
        if (p) me = { type: p.type, name: p.name, email: p.email, org: p.org, title: p.title || '' };
        const { data: rows } = await sb.from('applications').select('ref,kind,status,created_at').eq('user_id', user.id).order('created_at', { ascending: false });
        (rows || []).forEach(r => { apps[r.ref] = { ref: r.ref, kind: r.kind, status: r.status, ts: Date.parse(r.created_at) }; });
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
const setAcc = (el, t) => { const c = TYPES[t] || { acc: 'var(--clay)', accs: 'var(--clays)' }; el.style.setProperty('--acc', c.acc); el.style.setProperty('--accs', c.accs); };
const shell = (inner, side) => `<div class="wrap"><div class="fgrid"><div>${inner}</div><aside class="side">${side || ''}</aside></div></div>`;
const loading = () => `<div class="wrap"><div class="panel"><p class="status">Loading your account…</p></div></div>`;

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
    <p class="status" id="err" role="alert" style="margin:10px 0 0;color:var(--err)">${notice ? esc(notice) : ''}</p></form>`,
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

function renderDash() {
  const t = TYPES[me.type], fl = F[me.type];
  const mine = Object.values(apps).filter(a => a.kind === me.type).sort((a, b) => b.ts - a.ts);
  const draftStep = st.step[me.type] || 0;
  const hasDraft = draftStep > 0 && draftStep < fl.steps.length - 1;
  const doneN = mine.length ? 2 : 1;
  const rows = mine.map(a => `<div class="app-row"><div><b>${esc(fl.title)}</b><div class="status">Reference ${esc(a.ref)} · sent ${esc(new Date(a.ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }))}</div></div><span class="pill" style="background:var(--suns);color:var(--sunk)">${esc(STATUS[a.status] || a.status)}</span></div>`).join('');
  return `<div class="wrap"><div class="dash"><div class="panel">
    <h1 id="fh" tabindex="-1">Welcome, ${esc(me.name.split(' ')[0])}</h1>
    <div class="who-card"><span class="sq"></span><div><b>${esc(me.org)}</b><div class="status">${esc(t.label)} account · ${esc(me.email)}</div></div><span class="who-links">${isHub ? '<a class="link" href="#hub">Hub workspace</a>' : ''}<a class="link" href="#join">Edit</a><button type="button" class="link" id="signout">Sign out</button></span></div>
    <h2 style="font-size:22px;margin:30px 0 6px">Your application</h2>
    ${rows || `<p class="status" style="margin:0 0 16px">${hasDraft ? `You are on step ${draftStep + 1} of ${fl.steps.length}.` : 'Not started yet. It takes about 5 minutes.'}</p>`}
    <div class="ctas" style="margin-top:18px"><a class="btn" style="background:var(--acc)${t.dark ? ';color:var(--ink)' : ''}" href="#${me.type}" id="startapp">${mine.length ? 'Start another' : hasDraft ? 'Continue application' : 'Start application'}</a></div>
  </div><aside class="side"><div class="tip"><b>Your next steps</b><ol class="next">${fl.next.map((n, i) => `<li class="${i < doneN ? 'ok' : ''}">${esc(n)}</li>`).join('')}</ol></div></aside></div></div>`;
}

function renderFlow(key) {
  const fl = F[key], c = TYPES[key];
  const i = Math.min(st.step[key] || 0, fl.steps.length - 1), s = fl.steps[i], n = fl.steps.length;
  let body = '';
  if (s.kind === 'intro') body = `<ul class="bens">${s.bens.map(([b, t]) => `<li><i>${tick(c.dark ? '#1D2433' : '#fff')}</i><div><b>${esc(b)}</b><span>${esc(t)}</span></div></li>`).join('')}</ul>`;
  else if (s.kind === 'review') body = (s.invoice ? invoiceHTML() : '') + reviewHTML(key) + s.fields.map(f => fieldHTML(key, f)).join('');
  else if (s.kind === 'done') { const r = st.sent; body = `<div class="okmark">${tick(c.dark ? '#7A5A10' : c.acc)}</div><p class="status">${r ? (r.saved ? `Reference <b>${esc(r.id)}</b>. Saved to your account and sent to the Hub team.` : `Something went wrong and this was not sent: ${esc(r.err || 'please try again')}. Your answers are still saved on this device.`) : ''}</p><div class="ctas"><a class="btn dark" href="#account">Go to my account</a></div>`; }
  else body = fieldsBlock(key, s.fields);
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
  $('#acct').textContent = me ? 'My account' : user ? 'Finish account' : 'Create account';
  $('#acct').setAttribute('href', me ? '#account' : '#join');
  const sl = $('#signinL'); if (sl) sl.hidden = !!user;
  if (r === 'home') return;
  const needs = r === 'account' || F[r] || r.startsWith('join') || r === 'signin' || r === 'hub';
  if (needs && !acctReady) { app.innerHTML = loading(); return; }
  if (r === 'hub') { if (!user) { location.hash = 'signin'; return; } if (!isHub) { app.innerHTML = shell('<div class="panel"><h1 id="fh" tabindex="-1">Hub team only</h1><p class="sub">This workspace is for the Keystone Collective Hub team.</p></div>'); return; } app.innerHTML = ''; window.KCHub && window.KCHub.render(app, sb); return; }
  else if (r === 'check') { app.innerHTML = renderCheck(st.checkEmail || 'your email'); }
  else if (r === 'reset') { app.innerHTML = renderReset(); }
  else if (r === 'signin') { if (me) { location.hash = 'account'; return; } app.innerHTML = renderSignin(); }
  else if (r.startsWith('join')) { const pre = r.split('-')[1]; if (me && pre && me.type === pre && !st.a.join._edit) { location.hash = pre; return; } setAcc(app, st.a.join.type || pre || (me && me.type)); app.innerHTML = renderJoin(TYPES[pre] ? pre : ''); }
  else if (r === 'account') { if (!me) { location.hash = user ? 'join' : 'signin'; return; } setAcc(app, me.type); app.innerHTML = renderDash(); }
  else if (F[r]) { setAcc(app, r); app.innerHTML = me && me.type === r ? renderFlow(r) : gate(r); }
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
    me = { type: j.type, name: j.name, email: user.email, org: j.org, title: j.title || '' };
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
  const t = e.target.closest('button,a'); if (!t) return;
  if (t.dataset.pw) { const i = document.getElementById(t.dataset.pw); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; t.textContent = show ? 'Hide' : 'Show'; t.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); return; }
  if (t.id === 'google' && sb) { const f = $('#form'); if (f) readStep(f.dataset.k); saveDraft(); t.disabled = true; const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }); if (error) { t.disabled = false; const e = $('#err'); if (e) e.textContent = error.message; } return; }
  if (t.id === 'signout' && sb) { await sb.auth.signOut(); me = null; user = null; apps = {}; location.hash = 'main'; render(); return; }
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
addEventListener('input', e => { const f = e.target.closest('#form'); if (!f) return; readStep(f.dataset.k); const box = e.target.closest('.bad'); if (box) { box.classList.remove('bad'); const m = box.querySelector('.msg'); if (m) m.textContent = ''; } });
addEventListener('change', e => { const f = e.target.closest('#form'); if (!f) return; readStep(f.dataset.k); if (f.dataset.k === 'join' && e.target.type === 'radio') { setAcc($('#app'), st.a.join.type); const l = document.querySelector('[data-f="org"] > span'); if (l) l.innerHTML = esc(TYPES[st.a.join.type].org) + ' <span class="req" aria-hidden="true">*</span>'; } });

const AUTH_RE = /(^|&)(access_token|error_description|error_code)=/;
let authReturn = AUTH_RE.test(location.hash.slice(1)) ? new URLSearchParams(location.hash.slice(1)) : null;
function route() {
  const h = location.hash.slice(1);
  if (AUTH_RE.test(h)) { if (!authReturn) authReturn = new URLSearchParams(h); st.route = 'account'; render(); return; }
  const app = ['account', 'join', 'signin', 'check', 'reset', 'hub'].includes(h) || h.startsWith('join-') || F[h];
  if (!h.startsWith('join') && st.a.join._edit) { st.a.join = {}; }
  if (app) { st.route = h; go(); }
  else { st.route = 'home'; render(); if (h && h !== 'home') { const el = document.getElementById(h); el && el.scrollIntoView(); } else scrollTo({ top: 0 }); }
}
addEventListener('hashchange', route);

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
