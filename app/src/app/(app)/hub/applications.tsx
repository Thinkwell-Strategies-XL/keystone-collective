// Hub applications: filter, open one, score community projects, set status and match, add to the bank.
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Dl, HubHead, KindTag, ListRow, Split, StatusPill, fmt } from '@/components/hub-ui';
import { Button, Chips, Field, Notice, Txt } from '@/components/ui';
import type { MemberType } from '@/lib/data';
import { FORMS } from '@/lib/forms';
import { APP_STATUS, KIND_LABEL, RUBRIC, TIER_LABEL, isOpen, slugId, useHub, type HubApp } from '@/lib/hub';
import { money } from '@/lib/site';
import { supabase } from '@/lib/supabase';
import { C, F, R } from '@/lib/theme';

const KINDS: [string, string][] = [['', 'All types'], ...(Object.entries(KIND_LABEL).map(([k, [l]]) => [k, l]) as [string, string][])];
const STATUSES: [string, string][] = [['open', 'Needs review'], ['', 'All'], ...APP_STATUS.slice(2)];

const labelFor = (kind: MemberType, id: string) => {
  for (const s of FORMS[kind].steps) for (const f of s.fields || []) if (f.id === id) return f.label;
  return id;
};

export default function Applications() {
  const h = useHub();
  const params = useLocalSearchParams<{ kind?: string; open?: string }>();
  const [kind, setKind] = useState(params.kind || '');
  const [status, setStatus] = useState(params.open ? '' : 'open');
  const [openId, setOpenId] = useState<string | null>(params.open || null);
  useEffect(() => { if (params.open) { setOpenId(params.open); setStatus(''); } if (params.kind) setKind(params.kind); }, [params.open, params.kind]);

  const list = h.apps.filter((a) => (!kind || a.kind === kind) && (status === 'open' ? isOpen(a.status) : !status || a.status === status));
  const a = openId ? h.apps.find((x) => x.id === openId) : null;
  const lab = (opts: [string, string][], v: string) => opts.find(([x]) => x === v)?.[1] || opts[0][1];
  const from = (opts: [string, string][], l: string) => opts.find(([, x]) => x === l)?.[0] ?? '';

  return (
    <View style={{ gap: 16 }}>
      <HubHead title="Applications" sub={`${list.length} shown`} />
      <Chips options={KINDS.map(([, l]) => l)} value={lab(KINDS, kind)} onChange={(v) => { setKind(from(KINDS, v as string)); setOpenId(null); }} testID="af-kind" />
      <Chips options={STATUSES.map(([, l]) => l)} value={lab(STATUSES, status)} onChange={(v) => { setStatus(from(STATUSES, v as string)); setOpenId(null); }} testID="af-status" />
      <Split
        onBack={() => setOpenId(null)}
        list={list.length ? list.map((x) => (
          <ListRow key={x.id} on={x.id === openId} title={x.org} sub={`${x.profiles?.name || ''} · ${x.ref} · ${fmt(x.created_at)}`} testID="app-row"
            right={<><KindTag kind={x.kind} /><Text style={st.score}>{x.score != null ? `${x.score}/20` : '–'}</Text><StatusPill status={x.status} /></>}
            onPress={() => setOpenId(x.id)} />
        )) : <Txt k="muted" style={{ padding: 16 }}>No applications match these filters.</Txt>}
        detail={a ? <Detail key={a.id} a={a} onClose={() => setOpenId(null)} /> : null}
      />
    </View>
  );
}

function Detail({ a, onClose }: { a: HubApp; onClose: () => void }) {
  const h = useHub();
  const [st8, setSt] = useState(a.status);
  const [pid, setPid] = useState(a.project_id || '');
  const [notes, setNotes] = useState(a.hub_notes || '');
  const [rub, setRub] = useState<Record<string, number>>(a.rubric || {});
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [ptitle, setPtitle] = useState('');
  const inBank = h.projects.some((p) => p.source_ref === a.ref);
  const total = Object.values(rub).length ? Object.values(rub).reduce((x, y) => x + y, 0) : null;
  const who = a.profiles;

  const ans = a.answers || {};
  const rows: [string, string][] = Object.keys(ans).filter((k) => k !== 'agree').map((k) => {
    let v = ans[k] as string | string[];
    if (v === '' || (Array.isArray(v) && !v.length)) return null;
    if (k === 'tier') v = TIER_LABEL[v as string] || (v as string);
    if (k === 'project') v = h.projects.find((p) => p.id === v)?.title || (v === 'match' ? 'Match us' : (v as string));
    return [labelFor(a.kind, k), Array.isArray(v) ? v.join('\n') : String(v)] as [string, string];
  }).filter(Boolean) as [string, string][];

  const save = async () => {
    setBusy(true); setMsg(null);
    const patch: Partial<HubApp> = { status: st8, hub_notes: notes.trim() || null };
    if (a.kind !== 'university') patch.project_id = pid || null;
    if (a.kind === 'community') { patch.rubric = rub; patch.score = total; }
    const r = await supabase.from('applications').update(patch).eq('id', a.id).select('id').maybeSingle();
    setBusy(false);
    if (r.error || !r.data) { setMsg({ t: r.error ? r.error.message : 'Not saved. Check that you are signed in as a Hub team member.', ok: false }); return; }
    h.setApps((list) => list.map((x) => (x.id === a.id ? { ...x, ...patch } : x)));
    setMsg({ t: 'Saved.', ok: true });
  };

  const addToBank = async () => {
    if (!ptitle.trim()) { setMsg({ t: 'Add a project title first.', ok: false }); return; }
    const areaMap: Record<string, string> = { 'Software or data': 'Software and data', 'Engineering or making': 'Engineering and making', 'Business or operations': 'Business and operations', 'Design or marketing': 'Design and media' };
    const row = { id: slugId(ptitle), title: ptitle.trim(), host: a.org, area: areaMap[ans.area as string] || 'Business and operations', weeks: 14, students: 3, status: 'open', source_ref: a.ref };
    setBusy(true);
    const res = await supabase.from('projects').insert(row).select('*').maybeSingle();
    if (res.error || !res.data) { setBusy(false); setMsg({ t: res.error?.message || 'Not added.', ok: false }); return; }
    await supabase.from('applications').update({ status: 'approved' }).eq('id', a.id);
    setBusy(false);
    h.setProjects((p) => [...p, res.data]);
    h.setApps((list) => list.map((x) => (x.id === a.id ? { ...x, status: 'approved' } : x)));
    setSt('approved');
    setMsg({ t: 'Added to the project bank and marked approved.', ok: true });
  };

  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <KindTag kind={a.kind} />
          <Txt k="h2">{a.org}</Txt>
          <Txt k="small">{a.ref} · sent {fmt(a.created_at)}</Txt>
        </View>
        <Button label="Close" kind="link" onPress={onClose} />
      </View>
      {who ? (
        <View style={st.contact}>
          <Text style={st.contactN}>{who.name}{who.title ? ' · ' + who.title : ''}</Text>
          {who.email ? <Pressable onPress={() => Linking.openURL('mailto:' + who.email)}><Text style={st.mail}>{who.email}</Text></Pressable> : null}
        </View>
      ) : null}
      {a.pricing ? <Txt k="small">{TIER_LABEL[a.pricing.tier || ''] || ''} · membership {money(a.pricing.fee || 0)} · coordination {money(a.pricing.coordFee || 0)} · stipend {money(a.pricing.stipend || 0)} each</Txt> : null}
      <Dl rows={rows} />

      {a.kind === 'community' ? (
        <View style={st.rub}>
          <Txt k="h3">Score: five parts, 0 to 4 each</Txt>
          {RUBRIC.map(([k, l]) => (
            <View key={k} style={st.rubRow}>
              <Text style={st.rubL}>{l}</Text>
              <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel={l}>
                {[0, 1, 2, 3, 4].map((n) => (
                  <Pressable key={n} onPress={() => setRub({ ...rub, [k]: n })} accessibilityRole="radio" accessibilityState={{ selected: rub[k] === n }} accessibilityLabel={`${l} ${n}`}
                    style={StyleSheet.flatten([st.dot, rub[k] === n && st.dotOn])} testID={`rb-${k}-${n}`}>
                    <Text style={[st.dotT, rub[k] === n && { color: '#FFFFFF' }]}>{n}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))}
          <Txt k="small">Total <Text style={{ fontFamily: F.bold, color: C.ink }}>{total ?? 0}</Text>/20 · 12 or more adds it to the bank</Txt>
        </View>
      ) : null}

      <Chips label="Status" options={APP_STATUS.map(([, l]) => l)} value={APP_STATUS.find(([v]) => v === st8)?.[1]} onChange={(l) => setSt(APP_STATUS.find(([, x]) => x === l)?.[0] || st8)} testID="hd-status" />
      {a.kind !== 'university' ? (
        <Chips label="Matched project" options={['Not matched yet', ...h.projects.map((p) => p.title)]} value={h.projects.find((p) => p.id === pid)?.title || 'Not matched yet'}
          onChange={(l) => setPid(h.projects.find((p) => p.title === l)?.id || '')} testID="hd-project" />
      ) : null}
      <Field label="Hub notes (only the Hub team sees these)" multiline value={notes} onChangeText={setNotes} testID="hd-notes" />
      {msg ? <Notice text={msg.t} tone={msg.ok ? 'ok' : 'err'} /> : null}
      <Button label="Save changes" kind="dark" busy={busy} onPress={save} testID="hd-save" />

      {a.kind === 'community' ? (
        <View style={st.bank}>
          <Txt k="h3">Project bank</Txt>
          {inBank ? <Txt k="muted">Already in the bank.</Txt> : (
            <>
              <Field label="Project title for the bank" placeholder="e.g. Donation inventory tracker" value={ptitle} onChangeText={setPtitle} testID="hd-ptitle" />
              <Button label="Add to project bank" kind="ghost" busy={busy} onPress={addToBank} testID="hd-bank" />
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}

const st = StyleSheet.create({
  score: { fontFamily: F.semi, fontSize: 13, color: C.muted, minWidth: 36, textAlign: 'right' },
  contact: { backgroundColor: C.canvas, borderRadius: R.md, padding: 12, gap: 2 },
  contactN: { fontFamily: F.semi, fontSize: 15, color: C.ink },
  mail: { fontFamily: F.medium, fontSize: 14, color: C.teal, textDecorationLine: 'underline' },
  rub: { gap: 10, borderWidth: 1, borderColor: C.line, borderRadius: R.md, padding: 14 },
  rubRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
  rubL: { fontFamily: F.medium, fontSize: 14, color: C.ink, flex: 1, minWidth: 150 },
  dot: { width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  dotOn: { backgroundColor: C.teal, borderColor: C.teal },
  dotT: { fontFamily: F.bold, fontSize: 13, color: C.ink },
  bank: { gap: 10, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14 },
});
