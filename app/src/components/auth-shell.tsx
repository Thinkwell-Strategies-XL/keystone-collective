// Sign-in and sign-up frame: brand panel beside the form on wide screens, a slim header on phones.
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, F, WIDE } from '@/lib/theme';
import { Icon } from './icon';
import { Logo, Txt } from './ui';

const POINTS = [
  'Companies sponsor real projects in Louisville.',
  'Community groups host them, free.',
  'Trained student teams build them over a semester.',
];

export function AuthShell({ children, side, phoneSide = true }: { children: ReactNode; side?: ReactNode; phoneSide?: boolean }) {
  const { width } = useWindowDimensions();
  const wide = width >= WIDE;
  return (
    <View style={[st.root, wide && { flexDirection: 'row' }]}>
      {wide ? (
        <View style={st.brand}>
          <View style={st.brandTop}><Logo size={34} light /><Txt style={st.brandName}>Keystone Collective</Txt></View>
          <View style={{ gap: 18 }}>
            <Txt style={st.brandH}>Real projects. Real teams. Right here in Louisville.</Txt>
            {POINTS.map((p) => (
              <View key={p} style={st.point}><Icon name="check" size={18} color={C.sun} /><Txt style={st.pointT}>{p}</Txt></View>
            ))}
          </View>
          {side ? <View>{side}</View> : <View />}
        </View>
      ) : null}
      <SafeAreaView style={{ flex: 1 }} edges={['top', 'bottom']}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={st.scroll} keyboardShouldPersistTaps="handled">
            {!wide ? <View style={st.phoneTop}><Logo size={28} /><Txt style={st.phoneName}>Keystone Collective</Txt></View> : null}
            <View style={st.form}>{children}</View>
            {!wide && side && phoneSide ? <View style={{ marginTop: 24, width: '100%', maxWidth: 520 }}>{side}</View> : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.canvas },
  brand: { width: '40%', maxWidth: 520, backgroundColor: C.ink, padding: 48, justifyContent: 'space-between' },
  brandTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandName: { fontFamily: F.bold, fontSize: 17, color: '#FFFFFF' },
  brandH: { fontFamily: F.xbold, fontSize: 34, lineHeight: 40, color: '#FFFFFF', letterSpacing: -0.6, marginBottom: 8 },
  point: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  pointT: { color: '#D9DCE3', fontSize: 16, lineHeight: 22, flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, paddingVertical: 40 },
  phoneTop: { flexDirection: 'row', alignItems: 'center', gap: 10, alignSelf: 'flex-start', marginBottom: 28 },
  phoneName: { fontFamily: F.bold, fontSize: 16, color: C.ink },
  form: { width: '100%', maxWidth: 520, gap: 18 },
});
