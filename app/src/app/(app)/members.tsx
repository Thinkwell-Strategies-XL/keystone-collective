// Member directory: everyone with a live profile. Opens once your own profile is live.
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, TextInput, View } from 'react-native';
import { Icon } from '@/components/icon';
import { MemberCard } from '@/components/member-card';
import { Button, Chips, Empty, Loading, Txt } from '@/components/ui';
import { useAccount } from '@/lib/account';
import type { MemberType } from '@/lib/data';
import type { DirEntry } from '@/lib/profile';
import { supabase } from '@/lib/supabase';
import { C, F, R } from '@/lib/theme';

const KINDS: [MemberType | '', string][] = [['', 'Everyone'], ['company', 'Companies'], ['university', 'Universities'], ['community', 'Community groups'], ['student', 'Students']];

export default function Members() {
  const { me, isHub } = useAccount();
  const [dir, setDir] = useState<DirEntry[] | null>(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [k, setK] = useState<MemberType | ''>('');
  const open = me?.pstatus === 'live' || isHub;

  useEffect(() => {
    if (!open) return;
    supabase.from('directory').select('*').order('org').then(({ data, error }) => {
      if (error) setErr('Couldn’t load the directory. Try again in a moment.');
      setDir((data as DirEntry[]) || []);
    });
  }, [open]);

  if (!me) return null;
  if (!open) {
    return (
      <View style={{ gap: 20 }}>
        <Txt k="h1" accessibilityRole="header">Members</Txt>
        <Empty title="The directory opens once your profile is live." text="Finish your profile and submit it. Once the Hub team approves it, you can see everyone else in Keystone.">
          <Button label="Finish my profile" href="/profile" icon="arrow" />
        </Empty>
      </View>
    );
  }
  if (!dir) return <View style={{ minHeight: 300 }}><Loading /></View>;

  const qq = q.trim().toLowerCase();
  const list = dir.filter((p) => (!k || p.type === k) && (!qq || [p.org, p.name, p.bio, (p.tags || []).join(' ')].join(' ').toLowerCase().includes(qq)));
  const label = (v: string) => KINDS.find(([x]) => x === v)?.[1] || 'Everyone';

  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 6 }}>
        <Txt k="h1" accessibilityRole="header">Members</Txt>
        <Txt k="muted">Everyone in Keystone with a live profile. Students can choose to stay hidden.</Txt>
      </View>
      <View style={st.search}>
        <Icon name="users" size={18} color={C.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search by name, organization or focus" placeholderTextColor="#9AA0AA"
          accessibilityLabel="Search members" style={[st.input, Platform.OS === 'web' && ({ outlineStyle: 'none' } as any)]} testID="dir-q" />
      </View>
      <Chips options={KINDS.map(([, l]) => l)} value={label(k)} onChange={(v) => setK((KINDS.find(([, l]) => l === v)?.[0] || '') as MemberType | '')} testID="dir-k" />
      {err ? <Txt k="small" style={{ color: C.err }}>{err}</Txt> : null}
      <Txt k="small" accessibilityLiveRegion="polite">{list.length} {list.length === 1 ? 'member' : 'members'}</Txt>
      {list.length ? (
        <View style={st.grid}>{list.map((p) => <MemberCard key={p.id} p={p} />)}</View>
      ) : (
        <Empty title={dir.length ? 'No one matches that yet.' : 'No live profiles yet.'} text={dir.length ? 'Try a different search.' : 'Profiles show here as the Hub team approves them.'} />
      )}
    </View>
  );
}

const st = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: R.md, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#FFFFFF' },
  input: { flex: 1, minHeight: 48, fontFamily: F.regular, fontSize: 16, color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
});
