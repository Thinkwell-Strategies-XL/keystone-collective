// How a member appears in the directory. Also used as the live preview on the profile screen.
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { TYPES, type MemberType } from '@/lib/data';
import { PX } from '@/lib/profile';
import { C, F, R } from '@/lib/theme';
import { Icon } from './icon';
import { Pill, Txt } from './ui';

type P = { type: MemberType; name: string; org: string; title?: string; bio: string; website?: string; linkedin?: string; tags: string[]; extra: Record<string, unknown> };

export function MemberCard({ p, preview }: { p: P; preview?: boolean }) {
  const t = TYPES[p.type] || TYPES.company;
  const facts = (PX[p.type] || []).filter(([k]) => p.extra?.[k]);
  return (
    <View style={[st.card, preview && st.prev]}>
      <View style={st.head}>
        <View style={[st.av, { backgroundColor: t.acc }]}><Text style={[st.avT, { color: t.onAcc }]}>{(p.org || p.name || '?').trim().charAt(0).toUpperCase()}</Text></View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={st.org} numberOfLines={2}>{p.org || 'Your organization'}</Text>
          <Txt k="small" numberOfLines={1}>{p.name}{p.title ? ' · ' + p.title : ''}</Txt>
        </View>
      </View>
      <Pill label={t.label} bg={t.accS} />
      {p.bio || preview ? <Txt k="body" style={!p.bio && { color: C.muted, fontStyle: 'italic' }}>{p.bio || 'Your “About” text shows here.'}</Txt> : null}
      {facts.length ? (
        <View style={{ gap: 6 }}>
          {facts.map(([k, l]) => (
            <View key={k} style={st.fact}><Text style={st.factL}>{l}</Text><Text style={st.factV}>{String(p.extra[k])}</Text></View>
          ))}
        </View>
      ) : null}
      {p.tags?.length ? <View style={st.tags}>{p.tags.map((x) => <Pill key={x} label={x} bg={C.canvas} />)}</View> : null}
      {p.website || p.linkedin ? (
        <View style={st.links}>
          {p.website ? <LinkOut label="Website" url={p.website} /> : null}
          {p.linkedin ? <LinkOut label="LinkedIn" url={p.linkedin} /> : null}
        </View>
      ) : null}
    </View>
  );
}

function LinkOut({ label, url }: { label: string; url: string }) {
  return (
    <Pressable onPress={() => Linking.openURL(url)} accessibilityRole="link" accessibilityHint={url} style={st.link}>
      <Icon name="arrow" size={14} color={C.ink} />
      <Text style={st.linkT}>{label}</Text>
    </Pressable>
  );
}

const st = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 18, gap: 12, flexGrow: 1, flexBasis: 300 },
  prev: { flexBasis: 'auto' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  av: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  avT: { fontFamily: F.xbold, fontSize: 18 },
  org: { fontFamily: F.bold, fontSize: 16, color: C.ink },
  fact: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  factL: { fontFamily: F.semi, fontSize: 13, color: C.muted, minWidth: 120 },
  factV: { fontFamily: F.regular, fontSize: 14, color: C.ink, flex: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  links: { flexDirection: 'row', gap: 16 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  linkT: { fontFamily: F.semi, fontSize: 14, color: C.ink, textDecorationLine: 'underline' },
});
