// Hub workspace frame: only Hub team members get in. Tabs across the top.
import { Link, Redirect, Slot, usePathname, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Loading, Txt } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { HubProvider, isOpen, useHub } from '@/lib/hub';
import { C, F, R } from '@/lib/theme';

export default function HubLayout() {
  const { isHub, viewing } = useAccount();
  const path = usePathname();
  if (path.startsWith('/hub/as/')) return <HubProvider><Slot /></HubProvider>;
  if (!isHub || viewing) return <Redirect href="/" />;
  return <HubProvider><Frame /></HubProvider>;
}

const TABS: [Href, string, string][] = [
  ['/hub', '/hub', 'Overview'], ['/hub/applications', '/hub/applications', 'Applications'], ['/hub/members', '/hub/members', 'Members'],
  ['/hub/teams', '/hub/teams', 'Teams'], ['/hub/projects', '/hub/projects', 'Project bank'], ['/hub/pricing', '/hub/pricing', 'Pricing'], ['/hub/access', '/hub/access', 'Team access'],
];

function Frame() {
  const h = useHub();
  const path = usePathname();
  const waiting = h.apps.filter((a) => isOpen(a.status)).length;
  const toReview = h.members.filter((m) => m.profile_status === 'submitted').length;
  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 2 }}>
        <Txt k="eyebrow">Hub team</Txt>
        <Txt k="small">{h.role === 'owner' ? 'Owner' : 'Regional admin'} · Louisville</Txt>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.tabs} accessibilityRole="tablist">
        {TABS.map(([href, p, l]) => {
          const on = p === '/hub' ? path === '/hub' : path.startsWith(p);
          const n = p === '/hub/applications' ? waiting : p === '/hub/members' ? toReview : 0;
          return (
            <Link key={p} href={href} asChild>
              <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} style={StyleSheet.flatten([st.tab, on && st.tabOn])}>
                <Text style={[st.tabT, on && { color: '#FFFFFF' }]}>{l}</Text>
                {n ? <View style={[st.count, on && { backgroundColor: C.sun }]}><Text style={st.countT}>{n}</Text></View> : null}
              </Pressable>
            </Link>
          );
        })}
      </ScrollView>
      {h.error ? <View style={st.err}><Text style={st.errT}>{h.error}</Text></View> : null}
      {h.loaded ? <Slot /> : <View style={{ minHeight: 300 }}><Loading /></View>}
    </View>
  );
}

const st = StyleSheet.create({
  tabs: { gap: 8, paddingBottom: 2 },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 9, borderRadius: R.pill, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#FFFFFF' },
  tabOn: { backgroundColor: C.ink, borderColor: C.ink },
  tabT: { fontFamily: F.semi, fontSize: 14, color: C.ink },
  count: { minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: C.clayS, alignItems: 'center', justifyContent: 'center' },
  countT: { fontFamily: F.bold, fontSize: 11, color: C.ink },
  err: { backgroundColor: '#FDECEA', borderRadius: R.md, padding: 12 },
  errT: { fontFamily: F.medium, fontSize: 14, color: C.err },
});
