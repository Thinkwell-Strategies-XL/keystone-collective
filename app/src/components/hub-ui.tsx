// Pieces shared by the Hub workspace tabs.
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { TYPES, type MemberType } from '@/lib/data';
import { APP_STATUS, APP_STATUS_COLOR, KIND_LABEL, PROFILE_COLOR } from '@/lib/hub';
import { C, F, R } from '@/lib/theme';
import { Icon } from './icon';
import { Txt } from './ui';

export const fmt = (s: string) => new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export function StatusPill({ status }: { status: string }) {
  const [bg, fg] = APP_STATUS_COLOR[status] || APP_STATUS_COLOR.new;
  return <View style={[s.pill, { backgroundColor: bg }]}><Text style={[s.pillT, { color: fg }]}>{APP_STATUS.find(([v]) => v === status)?.[1] || status}</Text></View>;
}
export function ProfilePill({ status }: { status: string }) {
  const [l, bg, fg] = PROFILE_COLOR[status] || PROFILE_COLOR.draft;
  return <View style={[s.pill, { backgroundColor: bg }]}><Text style={[s.pillT, { color: fg }]}>{l}</Text></View>;
}
export function Pill2({ label, bg, fg = C.ink }: { label: string; bg: string; fg?: string }) {
  return <View style={[s.pill, { backgroundColor: bg }]}><Text style={[s.pillT, { color: fg }]}>{label}</Text></View>;
}
export function KindTag({ kind }: { kind: MemberType }) {
  const t = TYPES[kind];
  return (
    <View style={[s.kind, { backgroundColor: t.accS }]}>
      <View style={[s.kindDot, { backgroundColor: t.acc }]} />
      <Text style={s.kindT}>{KIND_LABEL[kind]?.[0] || kind}</Text>
    </View>
  );
}

export function HubHead({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <View style={s.head}>
      <View style={{ flex: 1, gap: 4, minWidth: 220 }}>
        <Txt k="h1" accessibilityRole="header">{title}</Txt>
        {sub ? <Txt k="muted">{sub}</Txt> : null}
      </View>
      {right}
    </View>
  );
}

export function ListRow({ title, sub, right, onPress, on, testID }: { title: string; sub: string; right?: ReactNode; onPress: () => void; on?: boolean; testID?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" testID={testID} style={StyleSheet.flatten([s.row, on && s.rowOn])}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={s.rowT} numberOfLines={1}>{title}</Text>
        <Txt k="small" numberOfLines={1}>{sub}</Txt>
      </View>
      <View style={s.rowR}>{right}</View>
    </Pressable>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[s.panel, style]}>{children}</View>;
}

// List on the left with the open item on the right on wide screens; one at a time on phones.
export function Split({ list, detail, onBack }: { list: ReactNode; detail: ReactNode | null; onBack: () => void }) {
  const { width } = useWindowDimensions();
  const wide = width >= 1180;
  if (!detail) return <Panel>{list}</Panel>;
  if (wide) return <View style={{ flexDirection: 'row', gap: 18, alignItems: 'flex-start' }}><Panel style={{ flex: 1 }}>{list}</Panel><Panel style={{ width: 460, padding: 20, gap: 14 }}>{detail}</Panel></View>;
  return (
    <View style={{ gap: 12 }}>
      <Pressable onPress={onBack} accessibilityRole="button" style={s.back} testID="hub-back"><View style={{ transform: [{ rotate: '180deg' }] }}><Icon name="arrow" size={16} color={C.ink} /></View><Text style={s.backT}>Back to the list</Text></Pressable>
      <Panel style={{ padding: 18, gap: 14 }}>{detail}</Panel>
    </View>
  );
}

export function Dl({ rows }: { rows: [string, string][] }) {
  return (
    <View style={{ gap: 10 }}>
      {rows.map(([l, v]) => (
        <View key={l} style={{ gap: 2 }}>
          <Text style={s.dt}>{l}</Text>
          <Text style={s.dd}>{v}</Text>
        </View>
      ))}
    </View>
  );
}

export function Note({ text }: { text: string }) {
  return <View style={s.note}><Txt k="body" style={{ fontSize: 14 }}>{text}</Txt></View>;
}

const s = StyleSheet.create({
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: R.pill },
  pillT: { fontFamily: F.semi, fontSize: 12 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, borderRadius: R.pill },
  kindDot: { width: 8, height: 8, borderRadius: 4 },
  kindT: { fontFamily: F.semi, fontSize: 12, color: C.ink },
  head: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: C.line },
  rowOn: { backgroundColor: C.canvas },
  rowT: { fontFamily: F.semi, fontSize: 15, color: C.ink },
  rowR: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end', maxWidth: '55%' },
  panel: { backgroundColor: '#FFFFFF', borderRadius: R.lg, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  back: { flexDirection: 'row', alignSelf: 'flex-start', alignItems: 'center', gap: 6 },
  backT: { fontFamily: F.semi, fontSize: 14, color: C.ink, textDecorationLine: 'underline' },
  dt: { fontFamily: F.semi, fontSize: 13, color: C.muted },
  dd: { fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: C.ink },
  note: { backgroundColor: C.sunS, borderRadius: R.md, padding: 12 },
});
