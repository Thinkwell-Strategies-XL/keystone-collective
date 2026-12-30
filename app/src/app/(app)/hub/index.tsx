// Hub overview: counts by member type, what needs review, and the project picture.
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HubHead, KindTag, ListRow, Panel, StatusPill, fmt } from '@/components/hub-ui';
import { Button, Txt } from '@/components/ui';
import { TYPES, type MemberType } from '@/lib/data';
import { KIND_LABEL, isOpen, useHub } from '@/lib/hub';
import { C, F, R } from '@/lib/theme';

export default function Overview() {
  const h = useHub();
  const open = h.apps.filter((a) => isOpen(a.status));
  const kinds = Object.keys(KIND_LABEL) as MemberType[];
  const big: [number, string][] = [
    [h.projects.filter((p) => p.status === 'open').length, 'open for sponsors'],
    [h.projects.filter((p) => p.status === 'funded').length, 'funded'],
    [h.apps.filter((a) => a.kind === 'student' && a.project_id).length, 'students on teams'],
  ];
  return (
    <View style={{ gap: 20 }}>
      <HubHead title="Overview" sub="Spring 2027 pilot" />
      <View style={st.stats}>
        {kinds.map((k) => {
          const all = h.apps.filter((a) => a.kind === k);
          const w = all.filter((a) => isOpen(a.status)).length;
          return (
            <Pressable key={k} onPress={() => router.push({ pathname: '/hub/applications', params: { kind: k } })} accessibilityRole="button" style={StyleSheet.flatten([st.stat, { borderTopColor: TYPES[k].acc }])} testID={'stat-' + k}>
              <Txt k="small">{KIND_LABEL[k][1]}</Txt>
              <Text style={st.statN}>{all.length}</Text>
              <Txt k="small">{w} waiting for review</Txt>
            </Pressable>
          );
        })}
      </View>
      <View style={st.two}>
        <Panel style={{ flexGrow: 1, flexBasis: 420 }}>
          <View style={st.ph}><Txt k="h3">Needs review</Txt><Button label="See all" kind="link" href="/hub/applications" /></View>
          {open.length ? open.slice(0, 6).map((a) => (
            <ListRow key={a.id} title={a.org} sub={`${a.profiles?.name || ''} · ${a.ref} · ${fmt(a.created_at)}`}
              right={<><KindTag kind={a.kind} /><StatusPill status={a.status} /></>}
              onPress={() => router.push({ pathname: '/hub/applications', params: { open: a.id } })} />
          )) : <Txt k="muted" style={{ padding: 16 }}>Nothing waiting. New applications land here.</Txt>}
        </Panel>
        <Panel style={{ flexGrow: 1, flexBasis: 320 }}>
          <View style={st.ph}><Txt k="h3">Projects and teams</Txt><Button label="Manage" kind="link" href="/hub/projects" /></View>
          <View style={st.big}>
            {big.map(([n, l]) => <View key={l} style={{ flex: 1, minWidth: 90 }}><Text style={st.bigN}>{n}</Text><Txt k="small">{l}</Txt></View>)}
          </View>
          <View style={{ padding: 16, paddingTop: 0 }}><Button label="See teams" kind="ghost" small href="/hub/teams" style={{ alignSelf: 'flex-start' }} /></View>
        </Panel>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  stat: { flexGrow: 1, flexBasis: 180, backgroundColor: '#FFFFFF', borderRadius: R.lg, borderWidth: 1, borderColor: C.line, borderTopWidth: 4, padding: 16, gap: 2 },
  statN: { fontFamily: F.xbold, fontSize: 32, color: C.ink },
  two: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 },
  ph: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: C.line },
  big: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, padding: 16 },
  bigN: { fontFamily: F.xbold, fontSize: 30, color: C.ink },
});
