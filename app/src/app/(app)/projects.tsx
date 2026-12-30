// Open projects (project bank for community groups). Companies can pick one to sponsor.
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/icon';
import { Button, Empty, Pill, Txt } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { TYPES } from '@/lib/data';
import { loadDraft, saveDraft } from '@/lib/drafts';
import { FORMS } from '@/lib/forms';
import { useSite } from '@/lib/site';
import { C, F, R } from '@/lib/theme';

const LEAD = {
  company: 'Every project here was vetted and scored by the Hub team. Pick one when you send your sponsor application, or ask us to match you.',
  community: 'These are the projects waiting for a sponsor and a team. Yours joins them once the Hub team approves it.',
  student: 'These are the kinds of projects student teams build. You’re matched to one after you’re Hub Ready.',
  university: 'These are the projects your students could join this term.',
};

export default function Projects() {
  const { me, viewing } = useAccount();
  const { projects } = useSite();
  if (!me) return null;
  const t = TYPES[me.type];

  const pick = (id: string) => {
    const d = loadDraft(me.id, 'company');
    const step = FORMS.company.steps.findIndex((s) => s.fields?.some((f) => f.id === 'project'));
    saveDraft(me.id, 'company', { answers: { ...d.answers, project: id }, step: Math.max(d.step, step) });
    router.push('/application');
  };

  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 6 }}>
        <Txt k="h1" accessibilityRole="header">{me.type === 'community' ? 'Project bank' : 'Open projects'}</Txt>
        <Txt k="muted">{LEAD[me.type]}</Txt>
      </View>
      {projects.length ? (
        <>
          <View style={st.grid}>
            {projects.map((p) => (
              <View key={p.id} style={st.card}>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <Pill label={p.area} bg={C.canvas} />
                  {p.sample ? <Pill label="Sample" bg={C.sunS} /> : null}
                </View>
                <Text style={st.title}>{p.title}</Text>
                <Txt k="muted">{p.host}</Txt>
                <View style={st.facts}>
                  <View style={st.fact}><Icon name="clock" size={16} color={C.muted} /><Txt k="small">{p.weeks} weeks</Txt></View>
                  <View style={st.fact}><Icon name="users" size={16} color={C.muted} /><Txt k="small">{p.students} students</Txt></View>
                </View>
                {me.type === 'company' && !viewing ? <Button label="Sponsor this project" small acc={t.acc} onAcc={t.onAcc} onPress={() => pick(p.id)} style={{ alignSelf: 'flex-start' }} testID="pick" /> : null}
              </View>
            ))}
          </View>
          {projects.some((p) => p.sample) ? <Txt k="small">Projects marked Sample show how the bank works. Real projects are added as community groups are approved.</Txt> : null}
        </>
      ) : (
        <Empty title="No open projects right now." text="New ones are added as community groups are approved." />
      )}
    </View>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  card: { flexGrow: 1, flexBasis: 280, backgroundColor: '#FFFFFF', borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 18, gap: 10 },
  title: { fontFamily: F.bold, fontSize: 17, lineHeight: 23, color: C.ink },
  facts: { flexDirection: 'row', gap: 16 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
