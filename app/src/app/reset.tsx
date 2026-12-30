// Opened from the password reset email. The link signs the person in for this one step.
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { AuthShell } from '@/components/auth-shell';
import { Button, Field, Notice, Txt } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { supabase } from '@/lib/supabase';

export default function Reset() {
  const { ready, session } = useAccount();
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (pw.length < 8) { setErr('Use at least 8 characters.'); return; }
    setErr(''); setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) { setMsg(error.message); return; }
    router.replace('/');
  };
  return (
    <AuthShell>
      <View style={{ gap: 6 }}>
        <Txt k="h1" accessibilityRole="header">Choose a new password</Txt>
        {ready && !session ? <Txt k="muted">This reset link has expired or was already used. Ask for a new one.</Txt> : null}
      </View>
      {ready && !session ? (
        <Button label="Send a new link" kind="dark" href="/forgot" />
      ) : (
        <>
          <Field label="New password" required password value={pw} onChangeText={setPw} autoComplete="new-password" hint="At least 8 characters." error={err} onSubmitEditing={submit} />
          <Notice text={msg} />
          <Button label="Save password" kind="dark" onPress={submit} busy={busy} />
        </>
      )}
    </AuthShell>
  );
}
