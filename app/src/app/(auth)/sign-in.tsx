import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { AuthShell } from '@/components/auth-shell';
import { GoogleButton } from '@/components/google';
import { Button, Card, Field, Notice, Txt } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { supabase } from '@/lib/supabase';

export default function SignIn() {
  const { reload } = useAccount();
  const params = useLocalSearchParams<{ out?: string }>();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [errs, setErrs] = useState<{ email?: string; pw?: string }>({});
  const [msg, setMsg] = useState(params.out ? 'You’re signed out.' : '');
  const [ok, setOk] = useState(!!params.out);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const e: typeof errs = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Enter the email you signed up with.';
    if (!pw) e.pw = 'Enter your password.';
    setErrs(e); setMsg('');
    if (Object.keys(e).length) return;
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: pw });
    setBusy(false);
    if (error) { setOk(false); setMsg(error.message === 'Invalid login credentials' ? 'That email and password don’t match. Try again, or reset your password.' : error.message); return; }
    await reload();
    router.replace('/');
  };

  return (
    <AuthShell side={<Card><Txt k="h3">New here?</Txt><Txt k="muted">Create an account for your organization in about a minute.</Txt><Button label="Create account" kind="ghost" small href="/join" /></Card>}>
      <View style={{ gap: 6 }}>
        <Txt k="h1" accessibilityRole="header">Sign in</Txt>
        <Txt k="muted">Welcome back. Pick up where you left off.</Txt>
      </View>
      <GoogleButton verb="Continue" onError={(m) => { setOk(false); setMsg(m); }} />
      <Field label="Email" required value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" error={errs.email} testID="si-email" />
      <Field label="Password" required password value={pw} onChangeText={setPw} autoComplete="current-password" textContentType="password" error={errs.pw} onSubmitEditing={submit} testID="si-pw" />
      <Notice text={msg} tone={ok ? 'ok' : 'err'} />
      <Button label="Sign in" kind="dark" onPress={submit} busy={busy} testID="si-go" />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Button label="Forgot your password?" kind="link" href="/forgot" />
        <Button label="Create an account" kind="link" href="/join" />
      </View>
    </AuthShell>
  );
}
