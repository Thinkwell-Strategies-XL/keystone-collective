// "Continue with Google", shown only when Google sign-in is switched on in Supabase.
// Web for now; the phone apps get it with a deep-link sign-in flow before they are published.
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/config';
import { redirectTo, supabase } from '@/lib/supabase';
import { C, F, R } from '@/lib/theme';
import { Txt } from './ui';

let cached: boolean | null = null;
export function useGoogleEnabled() {
  const [on, setOn] = useState(cached ?? false);
  useEffect(() => {
    if (Platform.OS !== 'web' || cached !== null) return;
    fetch(SUPABASE_URL + '/auth/v1/settings', { headers: { apikey: SUPABASE_KEY } })
      .then((r) => r.json()).then((j) => { cached = !!j?.external?.google; setOn(cached); })
      .catch(() => { cached = false; });
  }, []);
  return Platform.OS === 'web' && on;
}

export function GoogleButton({ verb, onError }: { verb: string; onError: (m: string) => void }) {
  const on = useGoogleEnabled();
  const [busy, setBusy] = useState(false);
  if (!on) return null;
  const go = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectTo() } });
    if (error) { setBusy(false); onError(error.message); }
  };
  return (
    <View style={{ gap: 18 }}>
      <Pressable onPress={go} disabled={busy} accessibilityRole="button" style={({ pressed }) => [st.g, (pressed || busy) && { opacity: 0.7 }]}>
        <Svg width={20} height={20} viewBox="0 0 48 48">
          <Path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.2l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z" />
          <Path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z" />
          <Path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l7.9-6.2z" />
          <Path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z" />
        </Svg>
        <Text style={st.gT}>{verb} with Google</Text>
      </Pressable>
      <View style={st.or}><View style={st.line} /><Txt k="small">or use your email</Txt><View style={st.line} /></View>
    </View>
  );
}

const st = StyleSheet.create({
  g: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 48, borderRadius: R.md, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#FFFFFF' },
  gT: { fontFamily: F.semi, fontSize: 15, color: C.ink },
  or: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: 1, backgroundColor: C.line },
});
