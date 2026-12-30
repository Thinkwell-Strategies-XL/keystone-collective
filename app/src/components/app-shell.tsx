// Signed-in frame: a sidebar on wide screens; a top bar, bottom tabs and an account sheet on phones.
import { Link, router, usePathname, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAccount } from '@/lib/account';
import { SUPPORT_EMAIL } from '@/lib/config';
import { TYPES } from '@/lib/data';
import { C, F, R, WIDE } from '@/lib/theme';
import { Icon, type IconName } from './icon';
import { Logo } from './ui';

type Item = { href: Href; path: string; label: string; short: string; icon: IconName };

function useItems(wide: boolean): Item[] {
  const { me, spaces } = useAccount();
  const team: Item = { href: '/spaces', path: '/spaces', label: 'My project', short: 'Team', icon: 'flag' };
  const apply: Item = { href: '/application', path: '/application', label: 'My application', short: 'Apply', icon: 'app' };
  // On phones there's room for five tabs: once someone is on a team, Team takes Apply's place.
  const lead = wide ? (spaces.length ? [team, apply] : [apply]) : [spaces.length ? team : apply];
  return [
    { href: '/', path: '/', label: 'Home', short: 'Home', icon: 'home' },
    ...lead,
    { href: '/projects', path: '/projects', label: me?.type === 'community' ? 'Project bank' : 'Open projects', short: 'Projects', icon: 'folder' },
    { href: '/members', path: '/members', label: 'Members', short: 'Members', icon: 'users' },
    { href: '/profile', path: '/profile', label: 'Profile', short: 'Profile', icon: 'user' },
  ];
}

export function AppShell({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const { me, isHub: hub, signOut, viewing, endViewAs } = useAccount();
  const isHub = hub && !viewing;
  const path = usePathname();
  const items = useItems(width >= WIDE);
  const [sheet, setSheet] = useState(false);
  const t = me ? TYPES[me.type] : TYPES.company;
  const on = (p: string) => (p === '/' ? path === '/' : path.startsWith(p));
  const out = async () => { setSheet(false); await signOut(); router.replace({ pathname: '/sign-in', params: { out: '1' } }); };
  const exitView = () => { endViewAs(); router.replace('/hub/members'); };
  const banner = viewing ? (
    <View style={st.va} accessibilityRole="alert">
      <Icon name="eye" size={18} color={C.ink} />
      <Text style={st.vaT} numberOfLines={2}>Viewing as {me?.name} ({me?.org}). Nothing can be changed.</Text>
      <Pressable onPress={exitView} accessibilityRole="button" style={st.vaB} testID="va-exit"><Text style={st.vaBT}>Exit</Text></Pressable>
    </View>
  ) : null;
  const initials = (me?.name || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  if (width >= WIDE) {
    return (
      <View style={st.wide}>
        <View style={st.side}>
          <View style={st.brand}><Logo size={30} /><Text style={st.brandT}>Keystone Collective</Text></View>
          <View style={{ gap: 4, flex: 1 }} accessibilityRole="menu">
            {items.map((it) => <SideLink key={it.path} it={it} on={on(it.path)} acc={t.acc} />)}
            {isHub ? (
              <>
                <View style={st.sep} />
                <SideLink it={{ href: '/hub', path: '/hub', label: 'Hub workspace', short: 'Hub', icon: 'hub' }} on={on('/hub')} acc={t.acc} />
              </>
            ) : null}
          </View>
          <View style={st.who}>
            <View style={[st.av, { backgroundColor: t.accS }]}><Text style={st.avT}>{initials}</Text></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={st.whoN} numberOfLines={1}>{me?.name}</Text>
              <Text style={st.whoO} numberOfLines={1}>{t.label} · {me?.org}</Text>
            </View>
            {!viewing ? (
              <Pressable onPress={out} accessibilityRole="button" accessibilityLabel="Sign out" hitSlop={8} style={st.outBtn} testID="signout">
                <Icon name="out" size={20} color={C.ink2} />
              </Pressable>
            ) : null}
          </View>
        </View>
        <View style={{ flex: 1 }}>
          {banner}
          <ScrollView style={{ flex: 1 }} contentContainerStyle={st.main}>{children}</ScrollView>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.canvas }} edges={['top']}>
      <View style={st.bar}>
        <View style={st.brand}><Logo size={26} /><Text style={st.brandT}>Keystone</Text></View>
        <Pressable onPress={() => setSheet(true)} accessibilityRole="button" accessibilityLabel="Account menu" style={[st.av, { backgroundColor: t.accS }]} testID="acct-menu">
          <Text style={st.avT}>{initials}</Text>
        </Pressable>
      </View>
      {banner}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[st.main, { padding: 20 }]}>{children}</ScrollView>
      <SafeAreaView edges={['bottom']} style={st.tabs}>
        <View style={{ flexDirection: 'row' }} accessibilityRole="tablist">
          {items.map((it) => {
            const a = on(it.path);
            return (
              <Link key={it.path} href={it.href} asChild>
                <Pressable style={st.tab} accessibilityRole="tab" accessibilityState={{ selected: a }} accessibilityLabel={it.label}>
                  <Icon name={it.icon} size={22} color={a ? C.ink : C.muted} />
                  <Text style={[st.tabT, a && { color: C.ink, fontFamily: F.bold }]}>{it.short}</Text>
                  {a ? <View style={[st.tabBar, { backgroundColor: t.acc }]} /> : null}
                </Pressable>
              </Link>
            );
          })}
        </View>
      </SafeAreaView>
      <Modal visible={sheet} transparent animationType="fade" onRequestClose={() => setSheet(false)}>
        <Pressable style={st.scrim} onPress={() => setSheet(false)} accessibilityLabel="Close menu" testID="scrim">
          <Pressable style={st.sheet} onPress={() => {}}>
            <View style={st.whoRow}>
              <View style={[st.av, { backgroundColor: t.accS, width: 44, height: 44, borderRadius: 22 }]}><Text style={st.avT}>{initials}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={st.whoN}>{me?.name}</Text>
                <Text style={st.whoO}>{t.label} · {me?.org}</Text>
              </View>
            </View>
            {isHub ? <SheetRow icon="hub" label="Hub workspace" onPress={() => { setSheet(false); router.push('/hub'); }} /> : null}
            <SheetRow icon="mail" label="Email the Hub team" onPress={() => Linking.openURL('mailto:' + SUPPORT_EMAIL)} />
            {viewing ? <SheetRow icon="close" label="Exit member view" onPress={() => { setSheet(false); exitView(); }} /> : <SheetRow icon="out" label="Sign out" onPress={out} testID="signout" />}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function SideLink({ it, on, acc }: { it: Item; on: boolean; acc: string }) {
  return (
    <Link href={it.href} asChild>
      <Pressable accessibilityRole="menuitem" accessibilityState={{ selected: on }} style={StyleSheet.flatten([st.link, on && st.linkOn])}>
        {on ? <View style={[st.linkBar, { backgroundColor: acc }]} /> : null}
        <Icon name={it.icon} size={20} color={on ? C.ink : C.ink2} />
        <Text style={[st.linkT, on && { fontFamily: F.bold, color: C.ink }]}>{it.label}</Text>
      </Pressable>
    </Link>
  );
}

function SheetRow({ icon, label, onPress, testID }: { icon: IconName; label: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" testID={testID} style={({ pressed }) => [st.sRow, pressed && { backgroundColor: C.canvas }]}>
      <Icon name={icon} size={20} color={C.ink2} />
      <Text style={st.sRowT}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  wide: { flex: 1, flexDirection: 'row', backgroundColor: C.canvas },
  side: { width: 264, borderRightWidth: 1, borderRightColor: C.line, backgroundColor: '#FCFAF6', padding: 18, gap: 24 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 6 },
  brandT: { fontFamily: F.bold, fontSize: 16, color: C.ink },
  sep: { height: 1, backgroundColor: C.line, marginVertical: 10, marginHorizontal: 8 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12, borderRadius: R.md, overflow: 'hidden' },
  linkOn: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: C.line },
  linkBar: { position: 'absolute', left: 0, top: 8, bottom: 8, width: 3, borderRadius: 2 },
  linkT: { fontFamily: F.medium, fontSize: 15, color: C.ink2 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: '#FFFFFF' },
  av: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  avT: { fontFamily: F.bold, fontSize: 13, color: C.ink },
  whoN: { fontFamily: F.bold, fontSize: 14, color: C.ink },
  whoO: { fontFamily: F.regular, fontSize: 12, color: C.muted },
  outBtn: { padding: 6, borderRadius: R.sm },
  main: { padding: 40, paddingBottom: 64, width: '100%', maxWidth: 1120, alignSelf: 'center', gap: 24 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line, backgroundColor: C.canvas },
  tabs: { borderTopWidth: 1, borderTopColor: C.line, backgroundColor: '#FFFFFF' },
  tab: { flex: 1, alignItems: 'center', paddingTop: 8, paddingBottom: 6, gap: 3 },
  tabT: { fontFamily: F.medium, fontSize: 11, color: C.muted },
  tabBar: { position: 'absolute', top: 0, height: 3, width: 28, borderRadius: 2 },
  va: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: C.sun },
  vaT: { flex: 1, fontFamily: F.semi, fontSize: 14, color: C.ink },
  vaB: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: R.pill, backgroundColor: C.ink },
  vaBT: { fontFamily: F.bold, fontSize: 13, color: '#FFFFFF' },
  scrim: { flex: 1, backgroundColor: 'rgba(29,36,51,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl, padding: 20, paddingBottom: 36, gap: 4 },
  whoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 14, marginBottom: 6, borderBottomWidth: 1, borderBottomColor: C.line },
  sRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 8, borderRadius: R.md },
  sRowT: { fontFamily: F.semi, fontSize: 16, color: C.ink },
});
