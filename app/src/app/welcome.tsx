// Three setup questions, asked once after the account is made. Answers shape the home screen.
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '@/components/icon';
import { Button, Choice, Loading, Logo, Txt } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { PLAN, SETUP, TYPES, firstName } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import { C, F, R } from '@/lib/theme';

type Answers = Record<string, string | string[]>;

export default function Welcome() {
  const { ready, session, me, patchMe } = useAccount();
  const [i, setI] = useState(0);
  const prev = me?.onboarding && !me.onboarding.skipped ? (me.onboarding as Answers) : {};
  const [a, setA] = useState<Answers>(prev);
  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/sign-in" />;
  if (!me) return <Redirect href="/join" />;

  const qs = SETUP[me.type], n = qs.length, t = TYPES[me.type];
  const acc = me.type === 'student' ? '#C98A12' : t.acc;

  const save = async (skipped: boolean) => {
    const data = { ...a, ...(skipped ? { skipped: true } : {}) };
    patchMe({ onboarding: data });
    try { await supabase.from('profiles').update({ onboarding: data, onboarded_at: new Date().toISOString() }).eq('id', me.id); } catch {}
  };
  const skip = async () => { await save(true); router.replace('/'); };
  const next = async () => { if (i === n) await save(false); setI(i + 1); };

  let body;
  if (i === 0) {
    body = (
      <>
        <Txt k="eyebrow" style={{ color: acc }}>Welcome to Keystone</Txt>
        <Txt k="h1" accessibilityRole="header">Hi {firstName(me.name)}, let’s set up {me.org}.</Txt>
        <Txt k="body">Three quick questions, under a minute. Your answers shape your home screen and help the Hub team prepare.</Txt>
        <View style={st.acts}>
          <Button label="Let’s go" icon="arrow" acc={t.acc} onAcc={t.onAcc} onPress={() => setI(1)} testID="ob-next" />
          <Button label="Skip for now" kind="link" onPress={skip} testID="ob-skip" />
        </View>
      </>
    );
  } else if (i <= n) {
    const q = qs[i - 1], v = a[q.id];
    const sel = (x: string) => (q.multi ? ((v as string[]) || []).includes(x) : v === x);
    const ok = q.multi ? ((v as string[]) || []).length > 0 : !!v;
    const pick = (x: string) => setA((cur) => {
      if (!q.multi) return { ...cur, [q.id]: x };
      const list = (cur[q.id] as string[]) || [];
      return { ...cur, [q.id]: list.includes(x) ? list.filter((y) => y !== x) : [...list, x] };
    });
    body = (
      <>
        <Txt k="eyebrow" style={{ color: acc }}>Question {i} of {n}</Txt>
        <Txt k="h1" accessibilityRole="header">{q.q}</Txt>
        {q.multi ? <Txt k="muted">Pick as many as you like.</Txt> : null}
        <View style={st.opts} accessibilityRole={q.multi ? undefined : 'radiogroup'}>
          {q.o.map((x) => <Choice key={x} label={x} on={sel(x)} multi={q.multi} acc={acc} onPress={() => pick(x)} testID={'ob-o'} />)}
        </View>
        <View style={st.acts}>
          <Button label={i === n ? 'Finish' : 'Continue'} icon="arrow" acc={t.acc} onAcc={t.onAcc} disabled={!ok} onPress={next} testID="ob-next" />
          <Button label="Back" kind="link" onPress={() => setI(i - 1)} />
        </View>
      </>
    );
  } else {
    body = (
      <>
        <View style={[st.done, { backgroundColor: t.accS }]}><Icon name="check" size={30} color={acc} /></View>
        <Txt k="eyebrow" style={{ color: acc }}>You’re set up</Txt>
        <Txt k="h1" accessibilityRole="header">Here’s your path, {firstName(me.name)}.</Txt>
        <View style={{ gap: 12 }}>
          {PLAN[me.type].map((p, j) => (
            <View key={p} style={st.planRow}>
              <View style={[st.planN, { backgroundColor: t.accS }]}><Text style={st.planNT}>{j + 1}</Text></View>
              <Txt k="body" style={{ flex: 1, color: C.ink }}>{p}</Txt>
            </View>
          ))}
        </View>
        <Txt k="muted">Timing varies by term and by project. The Hub team keeps you posted at every step.</Txt>
        <View style={st.acts}>
          <Button label="Go to my home" icon="arrow" acc={t.acc} onAcc={t.onAcc} onPress={() => router.replace('/')} testID="ob-home" />
        </View>
      </>
    );
  }

  return (
    <SafeAreaView style={st.root}>
      <View style={st.top}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Logo size={26} /><Text style={st.topT}>Account setup</Text></View>
        {i <= n ? (
          <Pressable onPress={skip} accessibilityRole="button" hitSlop={8}><Text style={st.exit}>Skip setup</Text></Pressable>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={st.scroll}>
        <View style={st.dots} accessibilityElementsHidden>
          {Array.from({ length: n + 2 }).map((_, j) => (
            <View key={j} style={[st.dot, j < i && { backgroundColor: acc }, j === i && { backgroundColor: acc, width: 28 }]} />
          ))}
        </View>
        <View style={st.card}>{body}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.canvas },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
  topT: { fontFamily: F.semi, fontSize: 15, color: C.ink },
  exit: { fontFamily: F.semi, fontSize: 14, color: C.ink2, textDecorationLine: 'underline' },
  scroll: { flexGrow: 1, alignItems: 'center', padding: 20, paddingTop: 36, paddingBottom: 48 },
  dots: { flexDirection: 'row', gap: 6, marginBottom: 20 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.line },
  card: { width: '100%', maxWidth: 640, backgroundColor: C.card, borderRadius: R.xl, borderWidth: 1, borderColor: C.line, padding: 28, gap: 16 },
  opts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  acts: { flexDirection: 'row', alignItems: 'center', gap: 16, flexWrap: 'wrap', marginTop: 6 },
  done: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  planN: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  planNT: { fontFamily: F.bold, fontSize: 14, color: C.ink },
});
