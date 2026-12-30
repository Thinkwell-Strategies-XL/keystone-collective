// A project's space: overview, milestones, weekly updates and the team.
// Students, mentors and the Hub team can change things; hosts and sponsors follow along.
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/icon';
import { Button, Card, Chips, Empty, Field, Loading, Notice, Pill, Txt } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { MS_LABEL, ROLE_LABEL, fmtDay, isDay, useSpace, type Milestone, type Role } from '@/lib/space';
import { supabase } from '@/lib/supabase';
import { C, F, R } from '@/lib/theme';

const TABS = ['Overview', 'Milestones', 'Updates', 'Team'] as const;
type Tab = (typeof TABS)[number];

export default function SpaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sp = useSpace(String(id));
  const [tab, setTab] = useState<Tab>('Overview');
  if (!sp.loaded) return <View style={{ minHeight: 300 }}><Loading /></View>;
  if (!sp.project || !sp.role) {
    return <Empty title="This project space isn’t open to you." text="Only the people on a project and the Hub team can see its space."><Button label="Go to my home" kind="ghost" href="/" /></Empty>;
  }
  const p = sp.project;
  const done = sp.milestones.filter((m) => m.status === 'done').length;
  const pct = sp.milestones.length ? Math.round((done / sp.milestones.length) * 100) : 0;
  const roleLabel = sp.role === 'hub' ? 'Hub team' : ROLE_LABEL[sp.role][0];

  return (
    <View style={{ gap: 18 }}>
      <View style={{ gap: 8 }}>
        <Txt k="eyebrow">Project space</Txt>
        <Txt k="h1" accessibilityRole="header">{p.title}</Txt>
        <Txt k="muted">{p.host} · {p.area} · {p.weeks} weeks</Txt>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Pill label={'You: ' + roleLabel} bg={C.sunS} />
          {!sp.canWork ? <Pill label="Following along" bg={C.sky} /> : null}
        </View>
      </View>
      <Chips options={[...TABS]} value={tab} onChange={(v) => setTab(v as Tab)} testID="sp-tab" />
      {tab === 'Overview' ? <Overview sp={sp} pct={pct} done={done} go={setTab} /> : null}
      {tab === 'Milestones' ? <Milestones sp={sp} /> : null}
      {tab === 'Updates' ? <Updates sp={sp} /> : null}
      {tab === 'Team' ? <Team sp={sp} /> : null}
    </View>
  );
}

type SP = ReturnType<typeof useSpace>;

function Bar({ pct }: { pct: number }) {
  return (
    <View style={st.bar} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }} accessibilityLabel="Milestones done">
      <View style={[st.barIn, { width: `${pct}%` }]} />
    </View>
  );
}

function Overview({ sp, pct, done, go }: { sp: SP; pct: number; done: number; go: (t: Tab) => void }) {
  const next = sp.milestones.find((m) => m.status !== 'done');
  const last = sp.updates[0];
  const count = (r: Role) => sp.people.filter((x) => x.role === r).length;
  return (
    <View style={st.grid}>
      <Card style={st.cell}>
        <Txt k="h3">Progress</Txt>
        {sp.milestones.length ? (
          <>
            <Text style={st.big}>{pct}%</Text>
            <Bar pct={pct} />
            <Txt k="small">{done} of {sp.milestones.length} milestones done</Txt>
          </>
        ) : <Txt k="muted">No milestones yet.{sp.canWork ? ' Add the first few so everyone can see the plan.' : ''}</Txt>}
        <Button label={sp.canWork ? 'Plan milestones' : 'See milestones'} kind="link" icon="arrow" onPress={() => go('Milestones')} />
      </Card>
      <Card style={st.cell}>
        <Txt k="h3">Next up</Txt>
        {next ? (
          <>
            <Text style={st.nextT}>{next.title}</Text>
            <Txt k="small">{MS_LABEL[next.status]}{next.due ? ' · due ' + fmtDay(next.due) : ''}</Txt>
          </>
        ) : <Txt k="muted">{sp.milestones.length ? 'Every milestone is done.' : 'Nothing planned yet.'}</Txt>}
      </Card>
      <Card style={st.cell}>
        <Txt k="h3">Latest update</Txt>
        {last ? (
          <>
            <Txt k="small">{last.author_name || 'Team member'} · {new Date(last.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Txt>
            <Txt k="body" numberOfLines={4}>{last.body}</Txt>
          </>
        ) : <Txt k="muted">No updates yet.</Txt>}
        <Button label={sp.canWork ? 'Post an update' : 'See updates'} kind="link" icon="arrow" onPress={() => go('Updates')} />
      </Card>
      <Card style={st.cell}>
        <Txt k="h3">Team</Txt>
        <Txt k="muted">{count('student')} {count('student') === 1 ? 'student' : 'students'} · {count('mentor')} {count('mentor') === 1 ? 'mentor' : 'mentors'} · {count('host') ? 'host' : 'no host yet'} · {count('sponsor') ? 'sponsor' : 'no sponsor yet'}</Txt>
        <Button label="See the team" kind="link" icon="arrow" onPress={() => go('Team')} />
      </Card>
    </View>
  );
}

function Milestones({ sp }: { sp: SP }) {
  const [title, setTitle] = useState('');
  const [due, setDue] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const add = async () => {
    setMsg('');
    if (!title.trim()) { setMsg('Give the milestone a short name.'); return; }
    if (due.trim() && !isDay(due.trim())) { setMsg('Write the date as YYYY-MM-DD, for example 2027-02-15.'); return; }
    setBusy(true);
    const sort = (sp.milestones.at(-1)?.sort ?? 0) + 10;
    const r = await supabase.from('milestones').insert({ project_id: sp.project!.id, title: title.trim(), due: due.trim() || null, sort }).select('id,title,detail,due,status,sort,done_at').maybeSingle();
    setBusy(false);
    if (r.error || !r.data) { setMsg(r.error?.message || 'Not saved.'); return; }
    sp.setMilestones((m) => [...m, r.data as Milestone]);
    setTitle(''); setDue('');
  };
  const setStatus = async (m: Milestone, status: Milestone['status']) => {
    sp.setMilestones((list) => list.map((x) => (x.id === m.id ? { ...x, status } : x)));
    const r = await supabase.from('milestones').update({ status }).eq('id', m.id).select('id').maybeSingle();
    if (r.error || !r.data) { sp.setMilestones((list) => list.map((x) => (x.id === m.id ? m : x))); setMsg(r.error?.message || 'Couldn’t change that. Try again.'); }
  };
  return (
    <View style={{ gap: 14 }}>
      {sp.milestones.length ? sp.milestones.map((m) => (
        <View key={m.id} style={[st.ms, m.status === 'done' && { backgroundColor: C.canvas }]}>
          <View style={[st.msDot, m.status === 'done' && { backgroundColor: C.teal, borderColor: C.teal }, m.status === 'doing' && { borderColor: C.sun, backgroundColor: C.sunS }]}>
            {m.status === 'done' ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
          </View>
          <View style={{ flex: 1, gap: 2, minWidth: 160 }}>
            <Text style={[st.msT, m.status === 'done' && { color: C.muted }]}>{m.title}</Text>
            <Txt k="small">{MS_LABEL[m.status]}{m.due ? ' · due ' + fmtDay(m.due) : ''}</Txt>
          </View>
          {sp.canWork ? (
            <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel={'Status of ' + m.title}>
              {(['todo', 'doing', 'done'] as const).map((s) => (
                <Pressable key={s} onPress={() => setStatus(m, s)} accessibilityRole="radio" accessibilityState={{ selected: m.status === s }} testID={'ms-' + s}
                  style={StyleSheet.flatten([st.sChip, m.status === s && st.sChipOn])}>
                  <Text style={[st.sChipT, m.status === s && { color: '#FFFFFF' }]}>{MS_LABEL[s]}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      )) : <Empty title="No milestones yet." text={sp.canWork ? 'Break the term into a few checkpoints. Everyone on the project sees them.' : 'The student team and mentors add milestones here.'} />}
      {sp.canWork ? (
        <Card>
          <Txt k="h3">Add a milestone</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            <Field half label="Milestone" placeholder="e.g. First prototype to the host" value={title} onChangeText={setTitle} testID="ms-title" />
            <Field half label="Due date (optional)" placeholder="YYYY-MM-DD" value={due} onChangeText={setDue} keyboardType="numbers-and-punctuation" testID="ms-due" />
          </View>
          <Notice text={msg} />
          <Button label="Add milestone" kind="dark" icon="plus" busy={busy} onPress={add} style={{ alignSelf: 'flex-start' }} testID="ms-add" />
        </Card>
      ) : msg ? <Notice text={msg} /> : null}
    </View>
  );
}

function Updates({ sp }: { sp: SP }) {
  const { me, session } = useAccount();
  const [body, setBody] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const post = async () => {
    setMsg('');
    if (body.trim().length < 10) { setMsg('Write a sentence or two about what happened this week.'); return; }
    setBusy(true);
    const r = await supabase.from('project_updates').insert({
      project_id: sp.project!.id, body: body.trim(), author_name: me?.name || null, author_role: sp.role, author: session!.user.id,
    }).select('id,author,author_name,author_role,body,week_of,created_at').maybeSingle();
    setBusy(false);
    if (r.error || !r.data) { setMsg(r.error?.message || 'Not posted.'); return; }
    sp.setUpdates((u) => [r.data as never, ...u]);
    setBody('');
  };
  const roleL = (r: string | null) => (r === 'hub' ? 'Hub team' : r && r in ROLE_LABEL ? ROLE_LABEL[r as Role][0] : '');
  return (
    <View style={{ gap: 14 }}>
      {sp.canWork ? (
        <Card>
          <Txt k="h3">Post an update</Txt>
          <Field label="What happened, what’s next, anything blocking you" multiline value={body} onChangeText={setBody} placeholder="e.g. We finished the stock-count screen and tested it with two volunteers. Next week: the reorder alert." testID="up-body" />
          <Txt k="small">Everyone on the project sees updates, including the host and the sponsor.</Txt>
          <Notice text={msg} />
          <Button label="Post update" kind="dark" busy={busy} onPress={post} style={{ alignSelf: 'flex-start' }} testID="up-post" />
        </Card>
      ) : null}
      {sp.updates.length ? sp.updates.map((u) => (
        <Card key={u.id} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Text style={st.author}>{u.author_name || 'Team member'}</Text>
            {roleL(u.author_role) ? <Pill label={roleL(u.author_role)} bg={C.canvas} /> : null}
            <Txt k="small">{new Date(u.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</Txt>
          </View>
          <Txt k="body">{u.body}</Txt>
        </Card>
      )) : <Empty title="No updates yet." text={sp.canWork ? 'A short weekly update keeps the host and sponsor in the loop.' : 'The team posts weekly updates here.'} />}
    </View>
  );
}

function Team({ sp }: { sp: SP }) {
  const groups: Role[] = ['host', 'sponsor', 'mentor', 'student'];
  return (
    <View style={st.grid}>
      {groups.map((r) => {
        const list = sp.people.filter((x) => x.role === r);
        return (
          <Card key={r} style={st.cell}>
            <Txt k="h3">{ROLE_LABEL[r][1]}</Txt>
            {list.length ? list.map((x) => (
              <View key={x.id} style={st.person}>
                <View style={st.av}><Text style={st.avT}>{(x.name || '?').charAt(0).toUpperCase()}</Text></View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={st.pn} numberOfLines={1}>{x.name}</Text>
                  {x.email ? <Txt k="small" numberOfLines={1}>{x.email}</Txt> : null}
                </View>
              </View>
            )) : <Txt k="muted">{r === 'student' ? 'No students added yet.' : 'Not added yet.'}</Txt>}
          </Card>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  cell: { flexGrow: 1, flexBasis: 280 },
  big: { fontFamily: F.xbold, fontSize: 34, color: C.ink },
  bar: { height: 8, borderRadius: 4, backgroundColor: C.canvas, overflow: 'hidden' },
  barIn: { height: 8, borderRadius: 4, backgroundColor: C.teal },
  nextT: { fontFamily: F.bold, fontSize: 17, color: C.ink },
  ms: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap', backgroundColor: '#FFFFFF', borderRadius: R.md, borderWidth: 1, borderColor: C.line, padding: 14 },
  msDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  msT: { fontFamily: F.semi, fontSize: 15, color: C.ink },
  sChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: R.pill, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#FFFFFF' },
  sChipOn: { backgroundColor: C.ink, borderColor: C.ink },
  sChipT: { fontFamily: F.semi, fontSize: 12, color: C.ink },
  author: { fontFamily: F.bold, fontSize: 15, color: C.ink },
  person: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  av: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.canvas, alignItems: 'center', justifyContent: 'center' },
  avT: { fontFamily: F.bold, fontSize: 13, color: C.ink },
  pn: { fontFamily: F.semi, fontSize: 14, color: C.ink },
});
