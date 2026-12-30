// Hub teams: each project with its host, sponsor and students, plus students not on a team yet.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HubHead, Panel, Pill2, StatusPill } from '@/components/hub-ui';
import { TeamEditor } from '@/components/team-editor';
import { Button, Txt } from '@/components/ui';
import { TYPES } from '@/lib/data';
import { FORMS, type Opt } from '@/lib/forms';
import { PROJECT_STATUS, useHub, type HubApp } from '@/lib/hub';
import { C, F, R } from '@/lib/theme';

export default function Teams() {
  const h = useHub();
  const [editing, setEditing] = useState<string | null>(null);
  const by = (pid: string, k: string) => h.apps.filter((a) => a.project_id === pid && a.kind === k);
  const live = h.projects.filter((p) => p.status !== 'closed');
  const pool = h.apps.filter((a) => a.kind === 'student' && !a.project_id && a.status !== 'declined' && a.status !== 'withdrawn');
  const tracks = (FORMS.student.steps.flatMap((x) => x.fields || []).find((f) => f.id === 'track')?.opts || []) as Opt[];
  const ans = (a: HubApp, k: string) => { const v = String((a.answers || {})[k] || ''); return k === 'track' ? tracks.find((o) => o.v === v)?.t || v : v; };
  const open = (a: HubApp) => router.push({ pathname: '/hub/applications', params: { open: a.id } });

  return (
    <View style={{ gap: 18 }}>
      <HubHead title="Teams" sub="Every project with its host, sponsor and students from the applications. Add people to a project space so they can work in it." />
      {live.length ? live.map((p) => {
        const host = h.apps.find((a) => a.ref === p.source_ref) || by(p.id, 'community')[0];
        const spons = by(p.id, 'company'), studs = by(p.id, 'student'), need = p.students || 3;
        return (
          <Panel key={p.id} style={{ padding: 18, gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
              <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
                <Txt k="h3">{p.title}</Txt>
                <Txt k="small">{p.area} · {p.weeks} weeks</Txt>
              </View>
              {p.sample ? <Pill2 label="Sample" bg={C.sunS} /> : null}
              <Pill2 label={PROJECT_STATUS.find(([v]) => v === p.status)?.[1] || p.status} bg={p.status === 'funded' ? C.teal : C.tealS} fg={p.status === 'funded' ? '#FFFFFF' : C.teal} />
            </View>
            <View style={st.cols}>
              <Col title="Host">{host ? <Person a={host} sub={host.org} onPress={() => open(host)} /> : <Slot text={p.host} />}</Col>
              <Col title="Sponsor">{spons.length ? spons.map((a) => <Person key={a.id} a={a} sub={a.org} onPress={() => open(a)} />) : <Slot text="No sponsor yet" />}</Col>
              <Col title={`Students · ${studs.length} of ${need}`}>
                {studs.map((a) => <Person key={a.id} a={a} sub={[ans(a, 'major'), ans(a, 'hours')].filter(Boolean).join(' · ') || a.org} onPress={() => open(a)} />)}
                {Array.from({ length: Math.max(0, need - studs.length) }).map((_, i) => <Slot key={i} text="Open student seat" />)}
              </Col>
            </View>
            <View style={st.acts}>
              <Button label={editing === p.id ? 'Done' : 'Manage project space team'} kind="ghost" small onPress={() => setEditing(editing === p.id ? null : p.id)} testID="tm-open" />
              <Button label="Open project space" kind="link" icon="arrow" onPress={() => router.push({ pathname: '/spaces/[id]', params: { id: p.id } })} testID="sp-open" />
            </View>
            {editing === p.id ? <View style={st.editor}><TeamEditor projectId={p.id} /></View> : null}
          </Panel>
        );
      }) : <Txt k="muted">No projects yet. Add one in the project bank.</Txt>}
      <Panel style={{ padding: 18, gap: 12 }}>
        <View><Txt k="h3">Student pool</Txt><Txt k="small">{pool.length} not on a team yet</Txt></View>
        <View style={{ gap: 8 }}>
          {pool.length ? pool.map((a) => <Person key={a.id} a={a} sub={[a.org, ans(a, 'track')].filter(Boolean).join(' · ')} onPress={() => open(a)} />) : <Txt k="muted">Every active student is on a team.</Txt>}
        </View>
      </Panel>
    </View>
  );
}

function Col({ title, children }: { title: string; children: React.ReactNode }) {
  return <View style={st.col}><Text style={st.colT}>{title}</Text><View style={{ gap: 8 }}>{children}</View></View>;
}
function Slot({ text }: { text: string }) {
  return <View style={st.slot}><Txt k="small">{text}</Txt></View>;
}
function Person({ a, sub, onPress }: { a: HubApp; sub: string; onPress: () => void }) {
  const t = TYPES[a.kind];
  const name = a.profiles?.name || a.org;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={st.person}>
      <View style={[st.av, { backgroundColor: t.accS }]}><Text style={st.avT}>{(name || '?').trim().charAt(0).toUpperCase()}</Text></View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={st.pn} numberOfLines={1}>{name}</Text>
        <Txt k="small" numberOfLines={1}>{sub}</Txt>
      </View>
      <StatusPill status={a.status} />
    </Pressable>
  );
}

const st = StyleSheet.create({
  acts: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 14, borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 },
  editor: { borderTopWidth: 1, borderTopColor: C.line, paddingTop: 14 },
  cols: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  col: { flexGrow: 1, flexBasis: 240, gap: 8 },
  colT: { fontFamily: F.bold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: C.muted },
  slot: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.line, borderRadius: R.md, padding: 12 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: '#FFFFFF' },
  av: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avT: { fontFamily: F.bold, fontSize: 13, color: C.ink },
  pn: { fontFamily: F.semi, fontSize: 14, color: C.ink },
});
