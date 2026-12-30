import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { AuthShell } from '@/components/auth-shell';
import { Icon } from '@/components/icon';
import { Button, Txt } from '@/components/ui';
import { C, F } from '@/lib/theme';

export default function CheckEmail() {
  const { email } = useLocalSearchParams<{ email?: string }>();
  return (
    <AuthShell>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.tealS, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="mail" size={26} color={C.teal} />
      </View>
      <Txt k="h1" accessibilityRole="header">Check your email</Txt>
      <Txt k="body">
        We sent a confirmation link to {email ? <Text style={{ fontFamily: F.bold, color: C.ink }}>{email}</Text> : 'your email'}. Open it to confirm your account, and you’ll land back here, signed in.
      </Txt>
      <Txt k="muted">Nothing yet? Check your spam folder, or try again.</Txt>
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
        <Button label="Back to sign in" kind="dark" href="/sign-in" />
        <Button label="Try again" kind="ghost" href="/join" />
      </View>
    </AuthShell>
  );
}
