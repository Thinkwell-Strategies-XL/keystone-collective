import { useState } from 'react';
import { View } from 'react-native';
import { AuthShell } from '@/components/auth-shell';
import { Button, Field, Notice, Txt } from '@/components/ui';
import { redirectTo, supabase } from '@/lib/supabase';

export default function Forgot() {
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErr('Enter the email you signed up with.'); return; }
    setErr(''); setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: (redirectTo() || '') + 'reset' });
    setBusy(false);
    setMsg(error ? error.message : 'If that email has an account, a reset link is on its way. Check your inbox and spam folder.');
  };
  return (
    <AuthShell>
      <View style={{ gap: 6 }}>
        <Txt k="h1" accessibilityRole="header">Reset your password</Txt>
        <Txt k="muted">We’ll email you a link to choose a new one.</Txt>
      </View>
      <Field label="Email" required value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" error={err} onSubmitEditing={submit} />
      <Notice text={msg} tone="ok" />
      <Button label="Send reset link" kind="dark" onPress={submit} busy={busy} />
      <Button label="Back to sign in" kind="link" href="/sign-in" />
    </AuthShell>
  );
}
