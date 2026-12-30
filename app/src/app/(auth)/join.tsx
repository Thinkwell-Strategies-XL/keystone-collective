import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { AuthShell } from '@/components/auth-shell';
import { GoogleButton } from '@/components/google';
import { Button, Card, Choice, Field, Notice, Txt } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { TYPES, TYPE_CHOICES, type MemberType } from '@/lib/data';
import { redirectTo, supabase } from '@/lib/supabase';
import { C, F } from '@/lib/theme';

type Form = { type?: MemberType; name: string; email: string; org: string; title: string; password: string };
type Errs = Partial<Record<keyof Form, string>>;

const HOW = [
  ['Create your account', 'About a minute.'],
  ['Send your application', '5 to 10 minutes. It saves as you go.'],
  ['Hear from a person', 'The Hub team replies in 3 to 10 business days.'],
];

export default function Join() {
  const { session, reload } = useAccount();
  const params = useLocalSearchParams<{ type?: string }>();
  const finishing = !!session; // signed in with Google, profile not made yet
  const meta = (session?.user.user_metadata || {}) as Record<string, string>;
  const [f, setF] = useState<Form>({
    type: params.type && params.type in TYPES ? (params.type as MemberType) : undefined,
    name: meta.full_name || meta.name || '', email: '', org: '', title: '', password: '',
  });
  const [errs, setErrs] = useState<Errs>({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Form) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const acc = f.type ? TYPES[f.type].acc : C.clay;

  const validate = () => {
    const e: Errs = {};
    if (!f.type) e.type = 'Choose who you’re signing up for.';
    if (f.name.trim().length < 2) e.name = 'Enter your full name.';
    if (!f.org.trim()) e.org = 'Enter your organization or school.';
    if (!finishing) {
      if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Enter a valid email.';
      if (f.password.length < 8) e.password = 'Use at least 8 characters.';
    }
    setErrs(e);
    return !Object.keys(e).length;
  };

  const submit = async () => {
    setMsg('');
    if (!validate()) return;
    setBusy(true);
    const row = { type: f.type!, name: f.name.trim(), org: f.org.trim(), title: f.title.trim() };
    if (!finishing) {
      const { data, error } = await supabase.auth.signUp({
        email: f.email.trim(), password: f.password, options: { data: row, emailRedirectTo: redirectTo() },
      });
      setBusy(false);
      if (error) { setMsg(error.message); return; }
      if (data.session) { await reload(); router.replace('/welcome'); }
      else router.replace({ pathname: '/check-email', params: { email: f.email.trim() } });
      return;
    }
    const u = session!.user;
    const { error } = await supabase.from('profiles').upsert({ id: u.id, email: u.email, ...row });
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    await reload();
    router.replace('/welcome');
  };

  return (
    <AuthShell phoneSide={false} side={
      <Card style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.12)' }}>
        {HOW.map(([h, p], i) => (
          <View key={h} style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: i === 0 ? C.sun : 'transparent', borderWidth: 1.5, borderColor: C.sun, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: F.bold, fontSize: 13, color: i === 0 ? C.ink : C.sun }}>{i + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.bold, fontSize: 15, color: '#FFFFFF' }}>{h}</Text>
              <Text style={{ fontFamily: F.regular, fontSize: 14, color: '#B8BDC8' }}>{p}</Text>
            </View>
          </View>
        ))}
      </Card>
    }>
      <View style={{ gap: 6 }}>
        <Txt k="eyebrow">Step 1 of 2{finishing ? ' · Almost done' : ''}</Txt>
        <Txt k="h1" accessibilityRole="header">{finishing ? 'Finish your account' : 'Create your account'}</Txt>
        <Txt k="muted">{finishing ? 'Two quick details, then we open the right application for you.' : 'Takes about a minute. Then we open the right application for you.'}</Txt>
      </View>
      {!finishing ? <GoogleButton verb="Sign up" onError={setMsg} /> : null}
      <View style={{ gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel="I am signing up for">
        <Txt k="label">I am signing up for<Text style={{ color: C.clay }}> *</Text></Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {TYPE_CHOICES.map((c) => (
            <Choice key={c.v} label={c.t} sub={TYPES[c.v].blurb} on={f.type === c.v} acc={TYPES[c.v].acc === C.sun ? '#C98A12' : TYPES[c.v].acc} onPress={() => setF((x) => ({ ...x, type: c.v }))} testID={'type-' + c.v} />
          ))}
        </View>
        {errs.type ? <Txt k="small" style={{ color: C.err }}>{errs.type}</Txt> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        <Field label="Your full name" required value={f.name} onChangeText={set('name')} autoComplete="name" error={errs.name} testID="j-name" half />
        {!finishing ? <Field label="Email" required value={f.email} onChangeText={set('email')} autoCapitalize="none" autoComplete="email" keyboardType="email-address" error={errs.email} testID="j-email" half /> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        <Field label={f.type ? TYPES[f.type].org : 'Organization or school'} required value={f.org} onChangeText={set('org')} placeholder="e.g. Westside Community Pantry" error={errs.org} testID="j-org" half />
        <Field label="Your role or title" value={f.title} onChangeText={set('title')} placeholder="e.g. Program director, or Junior" testID="j-title" half />
      </View>
      {!finishing ? <Field label="Choose a password" required password value={f.password} onChangeText={set('password')} autoComplete="new-password" textContentType="newPassword" hint="At least 8 characters." error={errs.password} testID="j-pw" /> : null}
      <Notice text={msg} />
      <Button label={finishing ? 'Save and continue' : 'Create account'} kind="primary" acc={acc} onAcc={f.type ? TYPES[f.type].onAcc : '#FFFFFF'} onPress={submit} busy={busy} icon="arrow" testID="j-go" />
      {finishing
        ? <Txt k="small">Signed in as <Text style={{ fontFamily: F.bold }}>{session!.user.email}</Text></Txt>
        : <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}><Txt k="muted">Already have an account?</Txt><Button label="Sign in" kind="link" href="/sign-in" /></View>}
    </AuthShell>
  );
}
