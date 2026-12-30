// Hub members: every account, its profile and review status. Approve, request changes, take offline, view as.
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { Dl, HubHead, KindTag, ListRow, ProfilePill, Split, fmt } from '@/components/hub-ui';
import { Button, Chips, Field, Notice, Txt } from '@/components/ui';
import { EXTRA_LABEL, KIND_LABEL, useHub, type HubMember } from '@/lib/hub';
import { supabase } from '@/lib/supabase';
import { C, F } from '@/lib/theme';

const KINDS: [string, string][] = [['', 'All types'], ...(Object.entries(KIND_LABEL).map(([k, [l]]) => [k, l]) as [string, string][])];

export default function HubMembers() {
  const h = useHub();
  const [kind, setKind] = useState('');
  const [status, setStatus] = useState('submitted');
  const [openId, setOpenId] = useState<string | null>(null);
  const cnt = (s: string) => h.members.filter((m) => m.profile_status === s).length;
  const STAT: [string, string][] = [['submitted', `Needs review (${cnt('submitted')})`], ['live', `Live (${cnt('live')})`], ['changes', 'Changes requested'], ['draft', 'Draft'], ['', 'All']];
  const list = h.members.filter((m) => (!kind || m.type === kind) && (!status || m.profile_status === status));
  const m = openId ? h.members.find((x) => x.id === openId) : null;
  const lab = (o: [string, string][], v: string) => o.find(([x]) => x === v)?.[1] || o[0][1];
  const from = (o: [string, string][], l: string) => o.find(([, x]) => x === l)?.[0] ?? '';

  return (
    <View style={{ gap: 16 }}>
      <HubHead title="Members" sub={`Every account, its public profile and its review status. ${list.length} shown.`} />
      <Chips options={KINDS.map(([, l]) => l)} value={lab(KINDS, kind)} onChange={(v) => { setKind(from(KINDS, v as string)); setOpenId(null); }} />
      <Chips options={STAT.map(([, l]) => l)} value={lab(STAT, status)} onChange={(v) => { setStatus(from(STAT, v as string)); setOpenId(null); }} testID="mf-status" />
      <Split
        onBack={() => setOpenId(null)}
        list={list.length ? list.map((x) => (
          <ListRow key={x.id} on={x.id === openId} title={x.org} sub={`${x.name} · joined ${fmt(x.created_at)}`} testID="mem-row"
            right={<><KindTag kind={x.type} /><ProfilePill status={x.profile_status} /></>} onPress={() => setOpenId(x.id)} />
        )) : <Txt k="muted" style={{ padding: 16 }}>No members match these filters.</Txt>}
        detail={m ? <Detail key={m.id} m={m} /> : null}
      />
    </View>
  );
}

function Detail({ m }: { m: HubMember }) {
  const h = useHub();
  const [note, setNote] = useState(m.review_note || '');
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState('');
  const ex = m.extra || {}, ob = (m.onboarding || {}) as Record<string, unknown>;
  const rows = ([['About', m.bio], ['Focus areas', (m.tags || []).join(', ')], ['Website', m.website], ['LinkedIn', m.linkedin]] as [string, string][])
    .concat(Object.keys(ex).map((k) => [EXTRA_LABEL[k] || k, ex[k]] as [string, string])).filter(([, v]) => v);
  const setup = Object.keys(ob).filter((k) => k !== 'skipped').map((k) => ([] as unknown[]).concat(ob[k]).join(', ')).join(' · ');
  const napps = h.apps.filter((a) => a.profiles?.email === m.email).length;

  const set = async (to: 'live' | 'changes' | 'draft') => {
    setMsg(null);
    if (to === 'changes' && !note.trim()) { setMsg({ t: 'Add a note so they know what to change.', ok: false }); return; }
    setBusy(to);
    const up = { profile_status: to, reviewed_at: new Date().toISOString(), review_note: to === 'changes' ? note.trim() : null };
    const r = await supabase.from('profiles').update(up).eq('id', m.id).select('id').maybeSingle();
    setBusy('');
    if (r.error || !r.data) { setMsg({ t: r.error ? r.error.message : 'Not saved.', ok: false }); return; }
    h.setMembers((list) => list.map((x) => (x.id === m.id ? { ...x, ...up } : x)));
    setMsg({ t: to === 'live' ? 'Approved. The profile is live in the directory.' : to === 'changes' ? 'Changes requested. They’ll see your note.' : 'Taken offline.', ok: true });
  };

  return (
    <View style={{ gap: 14 }}>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}><KindTag kind={m.type} /><ProfilePill status={m.profile_status} /></View>
        <Txt k="h2">{m.org}</Txt>
        <Txt k="small">{m.name}{m.title ? ' · ' + m.title : ''}</Txt>
      </View>
      <View style={{ gap: 2 }}>
        <Pressable onPress={() => Linking.openURL('mailto:' + m.email)}><Text style={{ fontFamily: F.medium, fontSize: 14, color: C.teal, textDecorationLine: 'underline' }}>{m.email}</Text></Pressable>
        <Txt k="small">{napps} application{napps === 1 ? '' : 's'}{m.type === 'student' && !m.show_in_directory ? ' · hidden from the directory by choice' : ''}</Txt>
      </View>
      {rows.length ? <Dl rows={rows} /> : <Txt k="muted">No public profile yet.</Txt>}
      {setup ? <Txt k="small"><Text style={{ fontFamily: F.bold }}>Setup answers:</Text> {setup}</Txt> : null}
      <Field label="Note to the member (shown if you request changes)" multiline value={note} onChangeText={setNote} testID="mb-note" />
      {msg ? <Notice text={msg.t} tone={msg.ok ? 'ok' : 'err'} /> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {m.profile_status !== 'live'
          ? <Button label="Approve and make live" kind="dark" small busy={busy === 'live'} onPress={() => set('live')} testID="mb-live" />
          : <Button label="Take offline" kind="ghost" small busy={busy === 'draft'} onPress={() => set('draft')} />}
        <Button label="Request changes" kind="ghost" small busy={busy === 'changes'} onPress={() => set('changes')} testID="mb-changes" />
        <Button label="View as this member" kind="ghost" small icon="eye" onPress={() => router.push({ pathname: '/hub/as/[id]', params: { id: m.id } })} testID="mb-viewas" />
      </View>
    </View>
  );
}
