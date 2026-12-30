// My project teams. One team: go straight to its space.
import { Link, Redirect } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/icon';
import { Button, Empty, Pill, Txt } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { ROLE_LABEL } from '@/lib/space';
import { C, F, R } from '@/lib/theme';

export default function Spaces() {
  const { spaces, viewing } = useAccount();
  if (spaces.length === 1) return <Redirect href={{ pathname: '/spaces/[id]', params: { id: spaces[0].project_id } }} />;
  return (
    <View style={{ gap: 20 }}>
      <Txt k="h1" accessibilityRole="header">My project</Txt>
      {spaces.length ? (
        <View style={{ gap: 12 }}>
          {spaces.map((s) => (
            <Link key={s.project_id} href={{ pathname: '/spaces/[id]', params: { id: s.project_id } }} asChild>
              <Pressable accessibilityRole="link" style={st.row}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={st.t}>{s.title}</Text>
                  <Txt k="small">{s.host}</Txt>
                </View>
                <Pill label={ROLE_LABEL[s.role][0]} bg={C.canvas} />
                <Icon name="arrow" size={18} color={C.ink2} />
              </Pressable>
            </Link>
          ))}
        </View>
      ) : (
        <Empty title={viewing ? 'Not on a project team yet.' : 'Your project space opens once you’re on a team.'}
          text="The Hub team adds students, hosts, mentors and sponsors to a project once it’s matched. Timing varies by term.">
          {!viewing ? <Button label="Go to my home" kind="ghost" href="/" /> : null}
        </Empty>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 18 },
  t: { fontFamily: F.bold, fontSize: 17, color: C.ink },
});
