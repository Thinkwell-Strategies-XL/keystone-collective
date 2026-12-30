// Home: one clear next step, where they are on the path, and the cards that matter for their type.
import { Fragment, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Icon } from '@/components/icon';
import { Button, Card, Pill, Txt } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { SUPPORT_EMAIL } from '@/lib/config';
import { FLOWS, PROFILE_STATUS, SETUP, STATUS, TYPES, UPDATE_PREFS, firstName, fmtDate, greet } from '@/lib/data';
import { loadDraft } from '@/lib/drafts';
import { FORMS } from '@/lib/forms';
import { nextStep } from '@/lib/next-step';
import { supabase } from '@/lib/supabase';
import { C, F, R, WIDE } from '@/lib/theme';

export default function Home() {
  const { me, apps, patchMe, viewing, spaces } = useAccount();
  const { width } = useWindowDimensions();
  const [later, setLater] = useState(false);
  const [updMsg, setUpdMsg] = useState('');
  if (!me) return null;
  const t = TYPES[me.type], fl = FLOWS[me.type];
  const draft = loadDraft(me.id, me.type);
  const n = nextStep(me, apps, later, draft.step, FORMS[me.type].steps.length, spaces.length > 0);
  const steps = ['Create your account', 'Finish setup', ...fl.next.slice(1)];
  const mine = apps.filter((a) => a.kind === me.type);
  const ob = me.onboarding && !me.onboarding.skipped ? SETUP[me.type].flatMap((q) => me.onboarding![q.id] as string | string[]).filter(Boolean) as string[] : [];
  const accText = me.type === 'student' ? '#8A5A00' : t.acc;
  const wide = width >= WIDE;

  const setPref = async (v: string) => {
    if (viewing) return;
    const prefs = { ...me.prefs, updates: v };
    patchMe({ prefs });
    const { error } = await supabase.from('profiles').update({ prefs }).eq('id', me.id);
    setUpdMsg(error ? 'Couldn’t save that. Try again.' : 'Saved.');
  };

  return (
    <View style={{ gap: 24 }}>
      <View style={{ gap: 8 }}>
        <Txt k="muted">{greet()}</Txt>
        <Txt k="h1" accessibilityRole="header">{firstName(me.name)}, here’s where things stand</Txt>
        <Pill label={`${t.label} · ${me.org}`} bg={t.accS} />
      </View>

      <View style={[st.hero, { borderLeftColor: t.acc }]}>
        <View style={st.tag}>
          {n.icon ? <Icon name={n.icon} size={16} color={accText} /> : null}
          <Text style={[st.tagT, { color: accText }]}>{n.tag}</Text>
        </View>
        <Txt k="h2">{n.h}</Txt>
        <Txt k="body">{n.p}</Txt>
        {n.bar != null ? (
          <View style={st.hbar} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: n.bar }} accessibilityLabel="Application progress">
            <View style={[st.hbarIn, { width: `${n.bar}%`, backgroundColor: t.acc }]} />
          </View>
        ) : null}
        {n.ctas.length ? (
          <View style={st.ctas}>
            {n.ctas.map((c) => (
              <Button key={c.label} label={c.label} href={c.href} kind={c.kind || 'primary'} acc={t.acc} onAcc={t.onAcc}
                icon={c.kind ? undefined : 'arrow'} onPress={c.action === 'later' ? () => setLater(true) : undefined} testID={c.action === 'later' ? 'pf-later' : undefined} />
            ))}
          </View>
        ) : null}
      </View>

      <Card>
        <Txt k="h3">Your progress</Txt>
        <View style={[st.trk, wide && { flexDirection: 'row' }]} accessibilityLabel="Your progress">
          {steps.map((s, i) => {
            const done = i < n.stage, cur = i === n.stage;
            return (
              <Fragment key={s}>
                <View style={[st.step, wide && st.stepWide]}>
                  <View style={[st.dot, done && { backgroundColor: C.teal, borderColor: C.teal }, cur && { borderColor: t.acc, backgroundColor: t.accS }]}>
                    {done ? <Icon name="check" size={14} color="#FFFFFF" /> : <Text style={st.dotT}>{i + 1}</Text>}
                  </View>
                  <View style={wide ? { alignItems: 'center' } : { flex: 1 }}>
                    <Text style={[st.stepT, wide && { textAlign: 'center' }, (done || cur) && { color: C.ink }, cur && { fontFamily: F.bold }]}>{s}</Text>
                    {cur ? <Text style={[st.now, { color: accText }]}>You’re here</Text> : null}
                  </View>
                </View>
              </Fragment>
            );
          })}
        </View>
      </Card>

      <View style={st.cards}>
        <Card style={st.cardBox}>
          <CardHead icon="app" title="Your application" />
          {mine.length ? mine.map((x) => (
            <View key={x.ref} style={st.appRow}>
              <View style={{ flex: 1 }}>
                <Text style={st.appT}>{fl.title}</Text>
                <Txt k="small">Ref {x.ref} · sent {fmtDate(x.ts)}</Txt>
              </View>
              <Pill label={STATUS[x.status] || x.status} bg={x.status === 'approved' || x.status === 'matched' ? C.tealS : C.sunS} />
            </View>
          )) : (
            <>
              <Txt k="muted">{n.bar != null ? `In progress: ${n.bar}% done.` : 'Not started yet.'}</Txt>
              <Button label={n.bar != null ? 'Continue' : 'Start'} kind="link" icon="arrow" href="/application" />
            </>
          )}
        </Card>

        <Card style={st.cardBox}>
          <CardHead icon="user" title="Your profile" />
          <Pill label={(PROFILE_STATUS[me.pstatus] || PROFILE_STATUS.draft)[0]} bg={me.pstatus === 'live' ? C.tealS : me.pstatus === 'changes' ? C.clayS : C.sunS} />
          <Txt k="muted">
            {me.pstatus === 'live'
              ? (me.type === 'student' && !me.show ? 'Approved. Hidden from the directory by your choice.' : 'Members can find you in the directory.')
              : 'Other members see you once the Hub team approves it.'}
          </Txt>
          <Button label={me.pstatus === 'draft' ? 'Create profile' : 'Edit profile'} kind="link" icon="arrow" href="/profile" />
        </Card>

        {me.type === 'company' ? (
          <Card style={st.cardBox}>
            <CardHead icon="mail" title="Project updates" />
            <Txt k="muted">Once you’re matched, how often should we send updates? You’re always invited to the end-of-term showcase.</Txt>
            <View style={st.chips} accessibilityRole="radiogroup" accessibilityLabel="Project updates">
              {UPDATE_PREFS.map(([v, l]) => {
                const on = (me.prefs.updates || 'milestones') === v;
                return (
                  <Pressable key={v} onPress={() => setPref(v)} accessibilityRole="radio" accessibilityState={{ checked: on }} testID={'upd-' + v}
                    style={[st.chip, on && { backgroundColor: C.ink, borderColor: C.ink }]}>
                    <Text style={[st.chipT, on && { color: '#FFFFFF' }]}>{l}</Text>
                  </Pressable>
                );
              })}
            </View>
            {updMsg ? <Txt k="small" accessibilityLiveRegion="polite">{updMsg}</Txt> : null}
          </Card>
        ) : null}

        <Card style={st.cardBox}>
          <CardHead icon="check" title="Your setup" />
          {ob.length ? (
            <View style={st.chips}>{ob.map((x) => <Pill key={x} label={x} bg={C.canvas} />)}</View>
          ) : <Txt k="muted">You skipped setup. It takes under a minute.</Txt>}
          <Button label={ob.length ? 'Edit answers' : 'Finish setup'} kind="link" icon="arrow" href="/welcome" />
        </Card>

        <Card style={st.cardBox}>
          <CardHead icon="mail" title="Need a hand?" />
          <Txt k="muted">A person on the Hub team reads every message.</Txt>
          <Button label={SUPPORT_EMAIL} kind="link" onPress={() => Linking.openURL('mailto:' + SUPPORT_EMAIL)} />
        </Card>
      </View>
    </View>
  );
}

function CardHead({ icon, title }: { icon: 'app' | 'user' | 'mail' | 'check'; title: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icon name={icon} size={18} color={C.ink2} />
      <Txt k="h3">{title}</Txt>
    </View>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: '#FFFFFF', borderRadius: R.xl, borderWidth: 1, borderColor: C.line, borderLeftWidth: 5, padding: 24, gap: 10 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tagT: { fontFamily: F.bold, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase' },
  hbar: { height: 8, borderRadius: 4, backgroundColor: C.canvas, overflow: 'hidden', marginTop: 4 },
  hbarIn: { height: 8, borderRadius: 4 },
  ctas: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 },
  trk: { gap: 14, marginTop: 4 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepWide: { flex: 1, flexDirection: 'column', gap: 8 },
  dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  dotT: { fontFamily: F.bold, fontSize: 12, color: C.muted },
  stepT: { fontFamily: F.medium, fontSize: 14, lineHeight: 19, color: C.muted },
  now: { fontFamily: F.bold, fontSize: 12, marginTop: 2 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  cardBox: { flexGrow: 1, flexBasis: 300 },
  appRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  appT: { fontFamily: F.semi, fontSize: 15, color: C.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: R.pill, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#FFFFFF' },
  chipT: { fontFamily: F.semi, fontSize: 14, color: C.ink },
});
