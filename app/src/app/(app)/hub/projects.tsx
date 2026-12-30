// Hub project bank: add and edit projects. Open ones show to companies in their application.
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { HubHead, ListRow, Panel, Pill2 } from '@/components/hub-ui';
import { Button, Chips, Field, Notice, Txt } from '@/components/ui';
import { PROJECT_STATUS, slugId, useHub, type HubProject } from '@/lib/hub';
import { useSite } from '@/lib/site';
import { supabase } from '@/lib/supabase';
import { C, F } from '@/lib/theme';

const AREAS = ['Software and data', 'Engineering and making', 'Business and operations', 'Design and media'];
type Draft = Partial<HubProject>;

export default function HubProjects() {
  const h = useHub();
  const site = useSite();
  const [edit, setEdit] = useState<Draft | null>(null);
  const used: Record<string, number> = {};
  h.apps.forEach((a) => { if (a.project_id) used[a.project_id] = (used[a.project_id] || 0) + 1; });

  return (
    <View style={{ gap: 16 }}>
      <HubHead title="Project bank" sub="Open projects show to companies in their application."
        right={<Button label="Add a project" small onPress={() => setEdit({ status: 'draft', weeks: 14, students: 3, area: AREAS[0], sample: false })} testID="pj-new" />} />
      {edit ? <Editor key={edit.id || 'new'} p={edit} onDone={() => { setEdit(null); site.refresh(); }} /> : null}
      <Panel>
        {h.projects.length ? h.projects.map((p) => (
          <ListRow key={p.id} title={p.title} sub={`${p.host} · ${p.area} · ${p.weeks} wk · ${p.students} students · ${used[p.id] || 0} matched`}
            right={<>{p.sample ? <Pill2 label="Sample" bg={C.sunS} /> : null}<Pill2 label={PROJECT_STATUS.find(([v]) => v === p.status)?.[1] || p.status} bg={p.status === 'open' ? C.tealS : p.status === 'funded' ? C.teal : '#EFE9DF'} fg={p.status === 'funded' ? '#FFFFFF' : C.ink} /></>}
            onPress={() => setEdit({ ...p })} testID="pj-row" />
        )) : <Txt k="muted" style={{ padding: 16 }}>No projects yet.</Txt>}
      </Panel>
    </View>
  );
}

function Editor({ p, onDone }: { p: Draft; onDone: () => void }) {
  const h = useHub();
  const [v, setV] = useState<Draft>(p);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!v.title?.trim() || !v.host?.trim()) { setMsg('Add a title and a host.'); return; }
    const vals = { title: v.title.trim(), host: v.host.trim(), area: v.area || AREAS[0], status: v.status || 'draft', weeks: Number(v.weeks) || 14, students: Number(v.students) || 3, sample: !!v.sample };
    setBusy(true);
    const q = p.id ? supabase.from('projects').update(vals).eq('id', p.id) : supabase.from('projects').insert({ id: slugId(vals.title), ...vals });
    const r = await q.select('*').maybeSingle();
    setBusy(false);
    if (r.error || !r.data) { setMsg(r.error ? r.error.message : 'Not saved.'); return; }
    h.setProjects((list) => (p.id ? list.map((x) => (x.id === p.id ? r.data : x)) : [...list, r.data]));
    onDone();
  };
  return (
    <Panel style={{ padding: 18, gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Txt k="h3">{p.id ? 'Edit project' : 'New project'}</Txt>
        <Button label="Close" kind="link" onPress={onDone} />
      </View>
      <View style={st.row}>
        <Field half label="Title" value={v.title || ''} onChangeText={(x) => setV({ ...v, title: x })} testID="pj-title" />
        <Field half label="Host organization" value={v.host || ''} onChangeText={(x) => setV({ ...v, host: x })} testID="pj-host" />
      </View>
      <Chips label="Area" options={AREAS} value={v.area} onChange={(x) => setV({ ...v, area: x as string })} />
      <Chips label="Status" options={PROJECT_STATUS.map(([, l]) => l)} value={PROJECT_STATUS.find(([k]) => k === v.status)?.[1]} onChange={(l) => setV({ ...v, status: PROJECT_STATUS.find(([, x]) => x === l)?.[0] })} testID="pj-status" />
      <View style={st.row}>
        <Field half label="Weeks" keyboardType="number-pad" value={String(v.weeks ?? '')} onChangeText={(x) => setV({ ...v, weeks: Number(x.replace(/\D/g, '')) || 0 })} />
        <Field half label="Students" keyboardType="number-pad" value={String(v.students ?? '')} onChangeText={(x) => setV({ ...v, students: Number(x.replace(/\D/g, '')) || 0 })} />
      </View>
      <Pressable onPress={() => setV({ ...v, sample: !v.sample })} accessibilityRole="switch" accessibilityState={{ checked: !!v.sample }} style={st.tog}>
        <Text style={st.togT}>Mark as a sample (shows “Sample” to sponsors)</Text>
        <Switch value={!!v.sample} onValueChange={(x) => setV({ ...v, sample: x })} trackColor={{ true: C.teal, false: C.line }} thumbColor="#FFFFFF" />
      </Pressable>
      <Notice text={msg} />
      <Button label="Save project" kind="dark" busy={busy} onPress={save} style={{ alignSelf: 'flex-start' }} testID="pj-save" />
    </Panel>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  tog: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  togT: { fontFamily: F.medium, fontSize: 14, color: C.ink, flex: 1 },
});
