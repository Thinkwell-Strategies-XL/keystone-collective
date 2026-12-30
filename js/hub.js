/* Keystone Collective: Hub team workspace (#hub). Only Hub team members can load its data; the database rules enforce that. */
(function () {
  'use strict';
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var money = function (n) { return '$' + Number(n || 0).toLocaleString('en-US'); };
  var fmtDate = function (s) { return new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };

  var KIND = { company: ['Company', 'var(--clay)', 'var(--clays)', 'Companies'], university: ['University', 'var(--ink)', 'var(--sky)', 'Universities'], community: ['Community group', 'var(--teal)', 'var(--teals)', 'Community groups'], student: ['Student', '#A86F00', 'var(--suns)', 'Students'] };
  var STATUS = [['new', 'New'], ['in_review', 'In review'], ['approved', 'Approved'], ['matched', 'Matched'], ['declined', 'Declined'], ['withdrawn', 'Withdrawn']];
  var STATUS_L = {}; STATUS.forEach(function (s) { STATUS_L[s[0]] = s[1]; });
  var STATUS_C = { new: ['#FDF1D6', '#7A5A10'], in_review: ['#DCE9F4', '#1D2433'], approved: ['#DFF0EC', '#1F6F6A'], matched: ['#1F6F6A', '#fff'], declined: ['#EFE9DF', '#596070'], withdrawn: ['#EFE9DF', '#596070'] };
  var RUBRIC = [['problem', 'Clear problem'], ['need', 'Real community need'], ['contact', 'Weekly contact named'], ['safe', 'Safe setting'], ['finish', 'Finishable in one term']];
  var PRICING = [['projectFee', 'Project membership, per year', 'money'], ['anchorFee', 'Anchor membership, per year', 'money'], ['coordFee', 'Coordination fee, per project', 'money'], ['stipend', 'Stipend, per student', 'money'], ['foundingSlots', 'Founding partner spots', 'int'], ['foundingTaken', 'Founding spots taken', 'int']];

  var H = { sb: null, tab: 'overview', apps: [], projects: [], pricing: {}, team: [], members: [], mf: { status: 'submitted', kind: '' }, mopen: null, me: '', role: 'regional', filter: { kind: '', status: 'open' }, open: null, loaded: false, msg: '' };

  function pill(st) { var c = STATUS_C[st] || STATUS_C.new; return '<span class="hpill" style="background:' + c[0] + ';color:' + c[1] + '">' + esc(STATUS_L[st] || st) + '</span>'; }
  function kindTag(k) { var d = KIND[k] || ['?', 'var(--ink)', 'var(--mist)']; return '<span class="hkind" style="--c:' + d[1] + ';--t:' + d[2] + '">' + esc(d[0]) + '</span>'; }

  async function load() {
    var sb = H.sb;
    var r = await Promise.all([
      sb.from('applications').select('id,ref,kind,status,org,answers,pricing,score,rubric,hub_notes,project_id,created_at,updated_at,profiles(name,email,title)').order('created_at', { ascending: false }),
      sb.from('projects').select('*').order('created_at'),
      sb.from('settings').select('value').eq('key', 'pricing').maybeSingle(),
      sb.from('admin_emails').select('email,role,name,region,added_at').order('added_at'),
      sb.auth.getUser(),
      sb.from('profiles').select('id,type,name,email,org,title,bio,website,linkedin,tags,extra,show_in_directory,profile_status,review_note,reviewed_at,onboarding,created_at').order('created_at', { ascending: false })
    ]);
    H.members = (r[5] && r[5].data) || [];
    H.team = r[3].data || [];
    H.me = ((r[4].data && r[4].data.user && r[4].data.user.email) || '').toLowerCase();
    var mine = H.team.find(function (x) { return x.email === H.me; });
    H.role = mine ? mine.role : 'regional';
    if (r[0].error) { H.msg = r[0].error.message; }
    H.apps = r[0].data || []; H.projects = r[1].data || []; H.pricing = (r[2].data && r[2].data.value) || {};
    H.loaded = true;
  }

  /* ---------- Views ---------- */
  function overview() {
    var open = H.apps.filter(function (a) { return a.status === 'new' || a.status === 'in_review'; });
    var by = function (k) { return H.apps.filter(function (a) { return a.kind === k; }); };
    var cards = Object.keys(KIND).map(function (k) {
      var all = by(k), waiting = all.filter(function (a) { return a.status === 'new' || a.status === 'in_review'; }).length;
      return '<button type="button" class="hstat" data-go-kind="' + k + '" style="--c:' + KIND[k][1] + ';--t:' + KIND[k][2] + '"><span>' + esc(KIND[k][3]) + '</span><b>' + all.length + '</b><small>' + waiting + ' waiting for review</small></button>';
    }).join('');
    var openProjects = H.projects.filter(function (p) { return p.status === 'open'; }).length;
    var funded = H.projects.filter(function (p) { return p.status === 'funded'; }).length;
    var recent = open.slice(0, 6).map(row).join('');
    return '<div class="hhead"><div><h1>Overview</h1><p class="muted">Spring 2027 pilot</p></div></div>' +
      '<div class="hstats">' + cards + '</div>' +
      '<div class="hgrid2"><section class="hcard"><div class="hcard-h"><h2>Needs review</h2><button type="button" class="link" data-tab="apps">See all</button></div>' +
      (recent ? '<div class="htable">' + recent + '</div>' : '<p class="muted pad">Nothing waiting. New applications land here.</p>') + '</section>' +
      '<section class="hcard"><div class="hcard-h"><h2>Projects and teams</h2><button type="button" class="link" data-tab="projects">Manage</button></div><div class="hbig"><div><b>' + openProjects + '</b><span>open for sponsors</span></div><div><b>' + funded + '</b><span>funded</span></div><div><b>' + H.apps.filter(function (a) { return a.kind === 'student' && a.project_id; }).length + '</b><span>students on teams</span></div><div><b>' + H.apps.filter(function (a) { return a.kind === 'student' && !a.project_id && a.status !== 'declined' && a.status !== 'withdrawn'; }).length + '</b><span>in the student pool</span></div></div><button type="button" class="link pad" data-tab="teams">See teams</button></section></div>';
  }

  function row(a) {
    var who = a.profiles ? a.profiles.name : '';
    return '<button type="button" class="hrow' + (H.open === a.id ? ' on' : '') + '" data-open="' + a.id + '"><span class="hr-main"><b>' + esc(a.org) + '</b><small>' + esc(who) + ' · ' + esc(a.ref) + ' · ' + fmtDate(a.created_at) + '</small></span>' + kindTag(a.kind) + (a.score != null ? '<span class="hscore">' + a.score + '/20</span>' : '<span class="hscore none">–</span>') + pill(a.status) + '</button>';
  }

  function appsView() {
    var f = H.filter;
    var list = H.apps.filter(function (a) {
      if (f.kind && a.kind !== f.kind) return false;
      if (f.status === 'open') return a.status === 'new' || a.status === 'in_review';
      if (f.status && a.status !== f.status) return false;
      return true;
    });
    var chip = function (key, val, label) { return '<button type="button" class="hchip' + (f[key] === val ? ' on' : '') + '" data-f="' + key + '" data-v="' + val + '">' + esc(label) + '</button>'; };
    var filters = '<div class="hfilters"><div>' + chip('kind', '', 'All types') + Object.keys(KIND).map(function (k) { return chip('kind', k, KIND[k][0]); }).join('') + '</div><div>' + chip('status', 'open', 'Needs review') + chip('status', '', 'All') + STATUS.slice(2).map(function (s) { return chip('status', s[0], s[1]); }).join('') + '</div></div>';
    var detail = H.open ? detailView(H.apps.find(function (a) { return a.id === H.open; })) : '';
    return '<div class="hhead"><div><h1>Applications</h1><p class="muted">' + list.length + ' shown</p></div></div>' + filters +
      '<div class="hsplit' + (detail ? ' has' : '') + '"><section class="hcard"><div class="htable">' + (list.map(row).join('') || '<p class="muted pad">No applications match these filters.</p>') + '</div></section>' + detail + '</div>';
  }

  function labelFor(kind, id) {
    var F = window.KC_FLOWS || {}, fl = F[kind];
    if (fl) for (var i = 0; i < fl.steps.length; i++) { var fs = fl.steps[i].fields || []; for (var j = 0; j < fs.length; j++) if (fs[j].id === id) return fs[j].label; }
    return id;
  }
  function detailView(a) {
    if (!a) return '';
    var ans = a.answers || {};
    var rows = Object.keys(ans).filter(function (k) { return k !== 'agree' && ans[k] !== '' && !(Array.isArray(ans[k]) && !ans[k].length); }).map(function (k) {
      var v = ans[k];
      if (k === 'tier') v = { project: 'Project', founding: 'Founding partner', anchor: 'Anchor' }[v] || v;
      if (k === 'project') { var pr = H.projects.find(function (p) { return p.id === v; }); v = pr ? pr.title : (v === 'match' ? 'Match us' : v); }
      return '<div><dt>' + esc(labelFor(a.kind, k)) + '</dt><dd>' + esc(Array.isArray(v) ? v.join('\n') : v) + '</dd></div>';
    }).join('');
    var rub = a.rubric || {};
    var rubric = a.kind === 'community' ? '<fieldset class="hrub"><legend>Score: five parts, 0 to 4 each</legend>' + RUBRIC.map(function (r) {
      var v = rub[r[0]] != null ? rub[r[0]] : '';
      return '<label><span>' + esc(r[1]) + '</span><span class="hdots">' + [0, 1, 2, 3, 4].map(function (n) { return '<input type="radio" name="rb-' + r[0] + '" value="' + n + '" aria-label="' + esc(r[1]) + ' ' + n + '"' + (String(v) === String(n) ? ' checked' : '') + '>'; }).join('') + '</span></label>';
    }).join('') + '<p class="hsum">Total <b id="rb-total">' + (a.score != null ? a.score : 0) + '</b>/20 · 12 or more adds it to the bank</p></fieldset>' : '';
    var projOpts = '<option value="">Not matched yet</option>' + H.projects.map(function (p) { return '<option value="' + esc(p.id) + '"' + (a.project_id === p.id ? ' selected' : '') + '>' + esc(p.title) + ' · ' + esc(p.host) + '</option>'; }).join('');
    var price = a.pricing ? '<div class="hprice">' + esc({ project: 'Project', founding: 'Founding partner', anchor: 'Anchor' }[a.pricing.tier] || '') + ' · membership ' + money(a.pricing.fee) + ' · coordination ' + money(a.pricing.coordFee) + ' · stipend ' + money(a.pricing.stipend) + ' each</div>' : '';
    var addBank = a.kind === 'community' ? '<div class="hbank"><label class="fld"><span>Project title for the bank</span><input id="hd-ptitle" value="' + esc(H.projects.some(function (p) { return p.source_ref === a.ref; }) ? '' : '') + '" placeholder="e.g. Donation inventory tracker"></label><button type="button" class="btn sm" id="hd-bank"' + (H.projects.some(function (p) { return p.source_ref === a.ref; }) ? ' disabled' : '') + '>' + (H.projects.some(function (p) { return p.source_ref === a.ref; }) ? 'Already in the bank' : 'Add to project bank') + '</button></div>' : '';
    var who = a.profiles || {};
    return '<aside class="hcard hdetail" aria-label="Application ' + esc(a.ref) + '"><div class="hcard-h"><div>' + kindTag(a.kind) + '<h2 style="margin-top:8px">' + esc(a.org) + '</h2><p class="muted" style="margin:2px 0 0">' + esc(a.ref) + ' · sent ' + fmtDate(a.created_at) + '</p></div><button type="button" class="x" data-close aria-label="Close">×</button></div>' +
      '<div class="hcontact"><b>' + esc(who.name || '') + '</b>' + (who.title ? ' · ' + esc(who.title) : '') + '<br>' + (who.email ? '<a href="mailto:' + esc(who.email) + '">' + esc(who.email) + '</a>' : '') + '</div>' + price +
      '<dl class="rev hans">' + rows + '</dl>' + rubric +
      '<div class="hctl"><label class="fld"><span>Status</span><select id="hd-status">' + STATUS.map(function (s) { return '<option value="' + s[0] + '"' + (a.status === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('') + '</select></label>' +
      (a.kind !== 'university' ? '<label class="fld"><span>Matched project</span><select id="hd-project">' + projOpts + '</select></label>' : '') + '</div>' +
      '<label class="fld"><span>Hub notes (only the Hub team sees these)</span><textarea id="hd-notes" rows="3">' + esc(a.hub_notes || '') + '</textarea></label>' +
      '<div class="hsave"><button type="button" class="btn dark" id="hd-save" data-id="' + a.id + '">Save changes</button><span class="status" id="hd-msg" role="status"></span></div>' + addBank + '</aside>';
  }

  var PST = { draft: ['Draft', '#EFE9DF', '#596070'], submitted: ['Waiting for review', '#FDF1D6', '#7A5A10'], live: ['Live', '#DFF0EC', '#1F6F6A'], changes: ['Changes requested', '#F7E3DA', '#B94A2A'] };
  function ppill(s) { var c = PST[s] || PST.draft; return '<span class="hpill" style="background:' + c[1] + ';color:' + c[2] + '">' + esc(c[0]) + '</span>'; }
  function membersView() {
    var f = H.mf;
    var list = H.members.filter(function (m) { return (!f.kind || m.type === f.kind) && (!f.status || m.profile_status === f.status); });
    var chip = function (key, val, label) { return '<button type="button" class="hchip' + (f[key] === val ? ' on' : '') + '" data-mf="' + key + '" data-v="' + val + '">' + esc(label) + '</button>'; };
    var cnt = function (s) { return H.members.filter(function (m) { return m.profile_status === s; }).length; };
    var filters = '<div class="hfilters"><div>' + chip('kind', '', 'All types') + Object.keys(KIND).map(function (k) { return chip('kind', k, KIND[k][0]); }).join('') + '</div><div>' + chip('status', 'submitted', 'Needs review (' + cnt('submitted') + ')') + chip('status', 'live', 'Live (' + cnt('live') + ')') + chip('status', 'changes', 'Changes requested') + chip('status', 'draft', 'Draft') + chip('status', '', 'All') + '</div></div>';
    var rows = list.map(function (m) {
      return '<button type="button" class="hrow' + (H.mopen === m.id ? ' on' : '') + '" data-mopen="' + m.id + '"><span class="hr-main"><b>' + esc(m.org) + '</b><small>' + esc(m.name) + ' · joined ' + fmtDate(m.created_at) + '</small></span>' + kindTag(m.type) + ppill(m.profile_status) + '</button>';
    }).join('');
    var m = H.mopen && H.members.find(function (x) { return x.id === H.mopen; });
    var detail = '';
    if (m) {
      var ex = m.extra || {}, ob = m.onboarding || {};
      var dl = [['About', m.bio], ['Focus areas', (m.tags || []).join(', ')], ['Website', m.website], ['LinkedIn', m.linkedin]].concat(Object.keys(ex).map(function (k) { return [({ industry: 'Industry', hires: 'Hires for', programs: 'Programs or offices', serves: 'Who they serve', hoods: 'Neighborhoods', major: 'Major', grad: 'Graduation', skills: 'Skills' })[k] || k, ex[k]]; }))
        .filter(function (x) { return x[1]; }).map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('');
      var obl = Object.keys(ob).filter(function (k) { return k !== 'skipped'; }).map(function (k) { return [].concat(ob[k]).join(', '); }).join(' · ');
      var napps = H.apps.filter(function (a) { return a.profiles && a.profiles.email === m.email; }).length;
      detail = '<aside class="hcard hdetail" aria-label="Member ' + esc(m.org) + '"><div class="hcard-h"><div>' + kindTag(m.type) + '<h2 style="margin-top:8px">' + esc(m.org) + '</h2><p class="muted" style="margin:2px 0 0">' + esc(m.name) + (m.title ? ' · ' + esc(m.title) : '') + '</p></div>' + ppill(m.profile_status) + '</div>' +
        '<div class="hcontact"><a href="mailto:' + esc(m.email) + '">' + esc(m.email) + '</a><br><span class="muted">' + napps + ' application' + (napps === 1 ? '' : 's') + (m.type === 'student' && !m.show_in_directory ? ' · hidden from the directory by choice' : '') + '</span></div>' +
        (dl ? '<dl class="rev hans">' + dl + '</dl>' : '<p class="muted pad">No public profile yet.</p>') +
        (obl ? '<p class="muted" style="margin:0 22px 14px;font-size:14px"><b>Setup answers:</b> ' + esc(obl) + '</p>' : '') +
        '<label class="fld" style="margin:0 22px"><span>Note to the member (shown if you request changes)</span><textarea id="mb-note" rows="3">' + esc(m.review_note || '') + '</textarea></label>' +
        '<div class="hsave">' + (m.profile_status !== 'live' ? '<button type="button" class="btn dark" data-mset="live" data-id="' + m.id + '">Approve and make live</button>' : '<button type="button" class="btn ghost" data-mset="draft" data-id="' + m.id + '">Take offline</button>') +
        '<button type="button" class="btn ghost" data-mset="changes" data-id="' + m.id + '">Request changes</button><a class="btn ghost" href="#as-' + m.id + '">View as this member</a><span class="status" id="mb-msg" role="status"></span></div></aside>';
    }
    return '<div class="hhead"><div><h1>Members</h1><p class="muted">Every account, its public profile and its review status. ' + list.length + ' shown.</p></div></div>' + filters +
      '<div class="hsplit' + (detail ? ' has' : '') + '"><section class="hcard"><div class="htable">' + (rows || '<p class="muted pad">No members match these filters.</p>') + '</div></section>' + detail + '</div>';
  }

  function projectsView() {
    var used = {}; H.apps.forEach(function (a) { if (a.project_id) used[a.project_id] = (used[a.project_id] || 0) + 1; });
    var rows = H.projects.map(function (p) {
      return '<tr><td class="name"><b>' + esc(p.title) + '</b>' + (p.sample ? ' <span class="hsample">Sample</span>' : '') + '<br><small>' + esc(p.host) + '</small></td><td data-l="Area">' + esc(p.area) + '</td><td data-l="Size">' + p.weeks + ' wk · ' + p.students + ' students</td><td data-l="Matched">' + (used[p.id] || 0) + '</td><td class="st">' + pill({ open: 'approved', funded: 'matched', draft: 'new', closed: 'declined' }[p.status] || 'new').replace(/>[^<]*</, '>' + esc({ open: 'Open', funded: 'Funded', draft: 'Draft', closed: 'Closed' }[p.status]) + '<') + '</td><td class="ed"><button type="button" class="link" data-edit-project="' + esc(p.id) + '">Edit</button></td></tr>';
    }).join('');
    var p = H.editProject;
    var form = p ? '<section class="hcard hpform"><div class="hcard-h"><h2>' + (p.id ? 'Edit project' : 'New project') + '</h2><button type="button" class="x" data-close-project aria-label="Close">×</button></div><div class="row">' +
      '<label class="fld"><span>Title</span><input id="pf-title" value="' + esc(p.title || '') + '"></label>' +
      '<label class="fld"><span>Host organization</span><input id="pf-host" value="' + esc(p.host || '') + '"></label>' +
      '<label class="fld"><span>Area</span><select id="pf-area">' + ['Software and data', 'Engineering and making', 'Business and operations', 'Design and media'].map(function (x) { return '<option' + (p.area === x ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label>' +
      '<label class="fld"><span>Status</span><select id="pf-status">' + [['draft', 'Draft'], ['open', 'Open for sponsors'], ['funded', 'Funded'], ['closed', 'Closed']].map(function (x) { return '<option value="' + x[0] + '"' + (p.status === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="fld"><span>Weeks</span><input id="pf-weeks" type="number" min="4" max="20" value="' + (p.weeks || 14) + '"></label>' +
      '<label class="fld"><span>Students</span><input id="pf-students" type="number" min="1" max="6" value="' + (p.students || 3) + '"></label></div>' +
      '<label class="chk" style="margin-top:12px"><input type="checkbox" id="pf-sample"' + (p.sample ? ' checked' : '') + '>Mark as a sample (shows "Sample" to sponsors)</label>' +
      '<div class="hsave"><button type="button" class="btn dark" id="pf-save">Save project</button><span class="status" id="pf-msg" role="status"></span></div></section>' : '';
    return '<div class="hhead"><div><h1>Project bank</h1><p class="muted">Open projects show to companies in their application.</p></div><button type="button" class="btn sm" id="pf-new">Add a project</button></div>' + form +
      '<section class="hcard"><div class="scroll"><table class="ht"><thead><tr><th>Project</th><th>Area</th><th>Size</th><th>Matched</th><th>Status</th><th></th></tr></thead><tbody>' + (rows || '<tr><td colspan="6" class="muted">No projects yet.</td></tr>') + '</tbody></table></div></section>';
  }

  function pricingView() {
    var P = H.pricing, own = H.role === 'owner';
    return '<div class="hhead"><div><h1>Pricing</h1><p class="muted">Every price on the site and in the company application comes from here.' + (own ? ' Changes show right away.' : '') + '</p></div></div>' +
      (own ? '' : '<p class="hnote">View only. Pricing changes go through Jayden or Jon.</p>') +
      '<section class="hcard pad2"><div class="row">' + PRICING.map(function (f) {
        return '<label class="fld"><span>' + esc(f[1]) + '</span><input id="pr-' + f[0] + '" type="number" min="0" step="' + (f[2] === 'money' ? '50' : '1') + '" value="' + esc(P[f[0]] != null ? P[f[0]] : '') + '"' + (own ? '' : ' disabled') + '></label>';
      }).join('') + '</div>' + (own ? '<div class="hsave"><button type="button" class="btn dark" id="pr-save">Save pricing</button><span class="status" id="pr-msg" role="status"></span></div>' : '') + '</section>';
  }

  function person(a, sub) {
    var w = a.profiles || {};
    return '<button type="button" class="hperson" data-open="' + a.id + '"><span class="hav" style="--c:' + KIND[a.kind][1] + ';--t:' + KIND[a.kind][2] + '">' + esc((w.name || a.org || '?').trim().charAt(0).toUpperCase()) + '</span><span><b>' + esc(w.name || a.org) + '</b><small>' + esc(sub) + '</small></span>' + pill(a.status) + '</button>';
  }
  function teamsView() {
    var by = function (pid, k) { return H.apps.filter(function (a) { return a.project_id === pid && a.kind === k; }); };
    var live = H.projects.filter(function (p) { return p.status !== 'closed'; });
    var cards = live.map(function (p) {
      var host = H.apps.find(function (a) { return a.ref === p.source_ref; }) || by(p.id, 'community')[0];
      var spons = by(p.id, 'company'), studs = by(p.id, 'student'), need = p.students || 3;
      var ans = function (a, k) { return (a.answers || {})[k] || ''; };
      var slots = ''; for (var i = studs.length; i < need; i++) slots += '<div class="hslot">Open student seat</div>';
      return '<section class="hcard hteam"><div class="hcard-h"><div><h2>' + esc(p.title) + (p.sample ? ' <span class="hsample">Sample</span>' : '') + '</h2><p class="muted" style="margin:2px 0 0">' + esc(p.area) + ' · ' + p.weeks + ' weeks</p></div>' + pill({ open: 'approved', funded: 'matched', draft: 'new' }[p.status] || 'new').replace(/>[^<]*</, '>' + esc({ open: 'Open', funded: 'Funded', draft: 'Draft' }[p.status] || p.status) + '<') + '</div>' +
        '<div class="hteam-b"><div><h3>Host</h3>' + (host ? person(host, host.org) : '<div class="hslot">' + esc(p.host) + '</div>') + '</div>' +
        '<div><h3>Sponsor</h3>' + (spons.length ? spons.map(function (a) { return person(a, a.org); }).join('') : '<div class="hslot">No sponsor yet</div>') + '</div>' +
        '<div><h3>Students <span class="muted">' + studs.length + ' of ' + need + '</span></h3>' + studs.map(function (a) { return person(a, [ans(a, 'major'), ans(a, 'hours')].filter(Boolean).join(' · ') || a.org); }).join('') + slots + '</div></div></section>';
    }).join('');
    var free = H.apps.filter(function (a) { return a.kind === 'student' && !a.project_id && a.status !== 'declined' && a.status !== 'withdrawn'; });
    var pool = '<section class="hcard"><div class="hcard-h"><div><h2>Student pool</h2><p class="muted" style="margin:2px 0 0">' + free.length + ' not on a team yet</p></div></div><div class="hpool">' + (free.map(function (a) { return person(a, [a.org, (a.answers || {}).track].filter(Boolean).join(' · ')); }).join('') || '<p class="muted pad">Every active student is on a team.</p>') + '</div></section>';
    return '<div class="hhead"><div><h1>Teams</h1><p class="muted">Every project with its host, sponsor and students. Open a person to review or match them.</p></div></div>' + (cards || '<p class="muted">No projects yet. Add one in the project bank.</p>') + pool;
  }

  function accessView() {
    var own = H.role === 'owner';
    var rows = H.team.map(function (m) {
      var self = m.email === H.me;
      return '<tr><td class="name"><b>' + esc(m.name || m.email.split('@')[0]) + (self ? ' <span class="muted">(you)</span>' : '') + '</b><br><small>' + esc(m.email) + '</small></td><td data-l="Role">' + (m.role === 'owner' ? 'Owner' : 'Regional admin') + '</td><td data-l="Region">' + esc(m.region === 'louisville' ? 'Louisville' : m.region) + '</td><td class="ed">' +
        (own && !self ? '<button type="button" class="link" data-role="' + esc(m.email) + '" data-to="' + (m.role === 'owner' ? 'regional' : 'owner') + '">' + (m.role === 'owner' ? 'Make regional' : 'Make owner') + '</button> <button type="button" class="link danger" data-remove="' + esc(m.email) + '">Remove</button>' : '') + '</td></tr>';
    }).join('');
    var add = own ? '<section class="hcard hpform"><div class="hcard-h"><h2>Add someone</h2></div><div class="row">' +
      '<label class="fld"><span>Name</span><input id="ta-name" autocomplete="off" placeholder="e.g. Sam Rivera"></label>' +
      '<label class="fld"><span>Email</span><input id="ta-email" type="email" autocomplete="off" placeholder="name@example.org"></label>' +
      '<label class="fld"><span>Role</span><select id="ta-role"><option value="regional">Regional admin</option><option value="owner">Owner</option></select></label></div>' +
      '<p class="hint">They get access once they sign up on the site with this email and confirm it.</p>' +
      '<div class="hsave"><button type="button" class="btn dark" id="ta-add">Add to the Hub team</button><span class="status" id="ta-msg" role="status"></span></div></section>' : '<p class="hnote">Only owners can add or remove people.</p>';
    return '<div class="hhead"><div><h1>Team access</h1><p class="muted"><b>Regional admins</b> can review, score, approve and match applications, and manage projects and teams. <b>Owners</b> can also change pricing and who has access.</p></div></div>' + add +
      '<section class="hcard"><div class="scroll"><table class="ht"><thead><tr><th>Person</th><th>Role</th><th>Region</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div></section>';
  }

  /* ---------- Shell ---------- */
  var TABS = [['overview', 'Overview'], ['apps', 'Applications'], ['members', 'Members'], ['teams', 'Teams'], ['projects', 'Project bank'], ['pricing', 'Pricing'], ['access', 'Team access']];
  function shell(inner) {
    var waiting = H.apps.filter(function (a) { return a.status === 'new' || a.status === 'in_review'; }).length;
    return '<div class="hub"><nav class="hnav" aria-label="Hub team">' + '<p class="hnav-h">Hub team<span>' + (H.role === 'owner' ? 'Owner' : 'Regional admin') + ' · Louisville</span></p>' + TABS.map(function (t) {
      return '<button type="button" data-tab="' + t[0] + '"' + (H.tab === t[0] ? ' aria-current="page"' : '') + '>' + t[1] + (t[0] === 'apps' && waiting ? '<span class="hcount">' + waiting + '</span>' : '') + (t[0] === 'members' && H.members.some(function (m) { return m.profile_status === 'submitted'; }) ? '<span class="hcount">' + H.members.filter(function (m) { return m.profile_status === 'submitted'; }).length + '</span>' : '') + '</button>';
    }).join('') + '<a class="hback" href="#account">← My account</a></nav><div class="hmain">' + (H.msg ? '<p class="note">' + esc(H.msg) + '</p>' : '') + inner + '</div></div>';
  }
  function paint() {
    var el = document.getElementById('app'); if (!el || location.hash !== '#hub') return;
    var v = H.tab === 'members' ? membersView() : H.tab === 'apps' ? appsView() : H.tab === 'teams' ? teamsView() : H.tab === 'projects' ? projectsView() : H.tab === 'pricing' ? pricingView() : H.tab === 'access' ? accessView() : overview();
    el.innerHTML = shell(v);
  }

  /* ---------- Actions ---------- */
  function rubricTotal() {
    var t = 0, any = false;
    RUBRIC.forEach(function (r) { var c = document.querySelector('input[name="rb-' + r[0] + '"]:checked'); if (c) { t += +c.value; any = true; } });
    return any ? t : null;
  }
  document.addEventListener('change', function (e) {
    if (e.target.name && e.target.name.indexOf('rb-') === 0) { var t = document.getElementById('rb-total'); if (t) t.textContent = rubricTotal() || 0; }
  });
  document.addEventListener('click', async function (e) {
    if (location.hash !== '#hub') return;
    var t = e.target.closest('button'); if (!t) return;
    var sb = H.sb;
    if (t.dataset.tab) { H.tab = t.dataset.tab; H.open = null; H.editProject = null; paint(); window.scrollTo(0, 0); return; }
    if (t.dataset.goKind) { H.tab = 'apps'; H.filter = { kind: t.dataset.goKind, status: 'open' }; paint(); return; }
    if (t.dataset.f) { H.filter[t.dataset.f] = t.dataset.v; H.open = null; paint(); return; }
    if (t.dataset.mf) { H.mf[t.dataset.mf] = t.dataset.v; paint(); return; }
    if (t.dataset.mopen) { H.mopen = t.dataset.mopen; paint(); var md = document.querySelector('.hdetail'); if (md && window.innerWidth <= 1100) md.scrollIntoView({ block: 'start' }); return; }
    if (t.dataset.mset) {
      var mm = H.members.find(function (x) { return x.id === t.dataset.id; }), to = t.dataset.mset, note = (document.getElementById('mb-note') || {}).value || '', mmsg = document.getElementById('mb-msg');
      if (to === 'changes' && !note.trim()) { mmsg.style.color = 'var(--err)'; mmsg.textContent = 'Add a note so they know what to change.'; return; }
      t.disabled = true;
      var up = { profile_status: to, reviewed_at: new Date().toISOString(), review_note: to === 'changes' ? note.trim() : null };
      var ru = await sb.from('profiles').update(up).eq('id', mm.id).select('id').maybeSingle();
      t.disabled = false;
      if (ru.error || !ru.data) { mmsg.style.color = 'var(--err)'; mmsg.textContent = ru.error ? ru.error.message : 'Not saved.'; return; }
      Object.assign(mm, up); paint(); return;
    }
    if (t.dataset.open) { if (H.tab !== 'apps' && H.tab !== 'overview') H.filter = { kind: '', status: '' }; H.tab = 'apps'; H.open = t.dataset.open; paint(); var d = document.querySelector('.hdetail'); if (d && window.innerWidth <= 1100) d.scrollIntoView({ block: 'start' }); return; }
    if (t.hasAttribute('data-close')) { H.open = null; paint(); return; }
    if (t.id === 'hd-save') {
      var a = H.apps.find(function (x) { return x.id === t.dataset.id; }), m = document.getElementById('hd-msg');
      var patch = { status: document.getElementById('hd-status').value, hub_notes: document.getElementById('hd-notes').value.trim() || null };
      var pj = document.getElementById('hd-project'); if (pj) patch.project_id = pj.value || null;
      if (a.kind === 'community') { var rb = {}; RUBRIC.forEach(function (r) { var c = document.querySelector('input[name="rb-' + r[0] + '"]:checked'); if (c) rb[r[0]] = +c.value; }); patch.rubric = rb; patch.score = rubricTotal(); }
      t.disabled = true; m.textContent = 'Saving…';
      var r = await sb.from('applications').update(patch).eq('id', a.id).select('id').maybeSingle();
      t.disabled = false;
      if (r.error || !r.data) { m.style.color = 'var(--err)'; m.textContent = r.error ? r.error.message : 'Not saved. Check that you are signed in as a Hub team member.'; return; }
      Object.assign(a, patch); m.style.color = 'var(--teal)'; m.textContent = 'Saved.'; setTimeout(paint, 700); return;
    }
    if (t.id === 'hd-bank') {
      var app = H.apps.find(function (x) { return x.id === H.open; }), title = document.getElementById('hd-ptitle').value.trim();
      if (!title) { document.getElementById('hd-ptitle').focus(); return; }
      var ans = app.answers || {}, areaMap = { 'Software or data': 'Software and data', 'Engineering or making': 'Engineering and making', 'Business or operations': 'Business and operations', 'Design or marketing': 'Design and media' };
      var id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '-' + Date.now().toString(36).slice(-4);
      var row = { id: id, title: title, host: app.org, area: areaMap[ans.area] || 'Business and operations', weeks: 14, students: 3, status: 'open', source_ref: app.ref };
      t.disabled = true;
      var res = await sb.from('projects').insert(row).select('*').maybeSingle();
      if (res.error) { t.disabled = false; document.getElementById('hd-msg').textContent = res.error.message; return; }
      H.projects.push(res.data);
      await sb.from('applications').update({ status: 'approved' }).eq('id', app.id); app.status = 'approved';
      paint(); return;
    }
    if (t.id === 'pf-new') { H.editProject = { status: 'draft', weeks: 14, students: 3, area: 'Software and data' }; paint(); return; }
    if (t.dataset.editProject) { H.editProject = Object.assign({}, H.projects.find(function (p) { return p.id === t.dataset.editProject; })); paint(); return; }
    if (t.hasAttribute('data-close-project')) { H.editProject = null; paint(); return; }
    if (t.id === 'pf-save') {
      var p = H.editProject, mm = document.getElementById('pf-msg');
      var vals = { title: document.getElementById('pf-title').value.trim(), host: document.getElementById('pf-host').value.trim(), area: document.getElementById('pf-area').value, status: document.getElementById('pf-status').value, weeks: +document.getElementById('pf-weeks').value || 14, students: +document.getElementById('pf-students').value || 3, sample: document.getElementById('pf-sample').checked };
      if (!vals.title || !vals.host) { mm.style.color = 'var(--err)'; mm.textContent = 'Add a title and a host.'; return; }
      var q = p.id ? sb.from('projects').update(vals).eq('id', p.id) : sb.from('projects').insert(Object.assign({ id: vals.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) + '-' + Date.now().toString(36).slice(-4) }, vals));
      var rr = await q.select('*').maybeSingle();
      if (rr.error || !rr.data) { mm.style.color = 'var(--err)'; mm.textContent = rr.error ? rr.error.message : 'Not saved.'; return; }
      if (p.id) Object.assign(H.projects.find(function (x) { return x.id === p.id; }), rr.data); else H.projects.push(rr.data);
      H.editProject = null; paint(); return;
    }
    if (t.id === 'ta-add') {
      var tm = document.getElementById('ta-msg'), em = document.getElementById('ta-email').value.trim().toLowerCase(), nm = document.getElementById('ta-name').value.trim(), rl = document.getElementById('ta-role').value;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { tm.style.color = 'var(--err)'; tm.textContent = 'Enter a valid email.'; return; }
      if (H.team.some(function (x) { return x.email === em; })) { tm.style.color = 'var(--err)'; tm.textContent = 'That email is already on the Hub team.'; return; }
      t.disabled = true;
      var ra = await sb.from('admin_emails').insert({ email: em, name: nm, role: rl, region: 'louisville', added_by: H.me }).select('email,role,name,region,added_at').maybeSingle();
      t.disabled = false;
      if (ra.error || !ra.data) { tm.style.color = 'var(--err)'; tm.textContent = ra.error ? ra.error.message : 'Not added.'; return; }
      H.team.push(ra.data); paint(); return;
    }
    if (t.dataset.role) {
      var rr2 = await sb.from('admin_emails').update({ role: t.dataset.to }).eq('email', t.dataset.role).select('email').maybeSingle();
      if (!rr2.error && rr2.data) H.team.find(function (x) { return x.email === t.dataset.role; }).role = t.dataset.to;
      paint(); return;
    }
    if (t.dataset.remove) {
      if (t.dataset.confirm !== '1') { t.dataset.confirm = '1'; t.textContent = 'Confirm remove'; return; }
      var rd = await sb.from('admin_emails').delete().eq('email', t.dataset.remove).select('email');
      if (!rd.error && rd.data && rd.data.length) H.team = H.team.filter(function (x) { return x.email !== t.dataset.remove; });
      paint(); return;
    }
    if (t.id === 'pr-save') {
      var v = Object.assign({}, H.pricing), mmm = document.getElementById('pr-msg');
      PRICING.forEach(function (f) { var x = document.getElementById('pr-' + f[0]).value; if (x !== '') v[f[0]] = Math.max(0, Math.round(+x)); });
      var r2 = await sb.from('settings').update({ value: v, updated_at: new Date().toISOString() }).eq('key', 'pricing').select('key').maybeSingle();
      if (r2.error || !r2.data) { mmm.style.color = 'var(--err)'; mmm.textContent = r2.error ? r2.error.message : 'Not saved.'; return; }
      H.pricing = v; mmm.style.color = 'var(--teal)'; mmm.textContent = 'Saved. New prices show on the site now.'; return;
    }
  });

  /* Called by app.js when the route is #hub */
  window.KCHub = {
    render: async function (el, sb) {
      H.sb = sb;
      if (!H.loaded) { el.innerHTML = '<div class="wrap"><div class="panel"><p class="status">Loading the Hub workspace…</p></div></div>'; await load(); }
      paint();
    },
    refresh: async function () { H.loaded = false; }
  };
})();
