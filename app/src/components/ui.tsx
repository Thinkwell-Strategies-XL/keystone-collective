// Small building blocks used on every screen.
import { Image } from 'expo-image';
import { Link, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator, Platform, Pressable, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { C, F, R } from '@/lib/theme';
import { Icon, type IconName } from './icon';

type TxtKind = 'body' | 'muted' | 'small' | 'eyebrow' | 'h1' | 'h2' | 'h3' | 'label';
export function Txt({ k = 'body', style, children, ...rest }: { k?: TxtKind; style?: StyleProp<TextStyle>; children: ReactNode } & React.ComponentProps<typeof Text>) {
  return <Text {...rest} style={[s.t, s[k], style]}>{children}</Text>;
}

export function Logo({ size = 30, light }: { size?: number; light?: boolean }) {
  return (
    <Image
      source={light ? require('@/assets/images/keystone-k-light.svg') : require('@/assets/images/keystone-k.svg')}
      style={{ width: size, height: size * 1.06 }}
      contentFit="contain"
      accessibilityIgnoresInvertColors
    />
  );
}

type BtnKind = 'primary' | 'dark' | 'ghost' | 'link';
type BtnProps = {
  label: string; onPress?: () => void; href?: Href; kind?: BtnKind; acc?: string; onAcc?: string;
  icon?: IconName; disabled?: boolean; busy?: boolean; small?: boolean; style?: StyleProp<ViewStyle>; testID?: string;
};
export function Button({ label, onPress, href, kind = 'primary', acc = C.clay, onAcc = '#FFFFFF', icon, disabled, busy, small, style, testID }: BtnProps) {
  const bg = kind === 'primary' ? acc : kind === 'dark' ? C.ink : 'transparent';
  const fg = kind === 'primary' ? onAcc : kind === 'dark' ? '#FFFFFF' : C.ink;
  const inner = (pressed: boolean) => (
    <View style={[
      kind === 'link' ? s.linkBtn : s.btn, small && s.btnSm,
      { backgroundColor: bg, borderColor: kind === 'ghost' ? C.line : bg },
      (disabled || busy) && { opacity: 0.5 }, pressed && { opacity: 0.85 }, style,
    ]}>
      {busy ? <ActivityIndicator size="small" color={fg} /> : null}
      <Text style={[s.btnT, small && { fontSize: 14 }, { color: kind === 'link' ? C.ink : fg }, kind === 'link' && s.linkT]}>{label}</Text>
      {icon && !busy ? <Icon name={icon} size={small ? 16 : 18} color={kind === 'link' ? C.ink : fg} /> : null}
    </View>
  );
  if (href && !disabled) {
    return (
      <Link href={href} asChild>
        <Pressable accessibilityRole="link" testID={testID}>{({ pressed }) => inner(pressed)}</Pressable>
      </Link>
    );
  }
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled || busy} accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }} testID={testID}>
      {({ pressed }) => inner(pressed)}
    </Pressable>
  );
}

type FieldProps = Omit<TextInputProps, 'style'> & { label: string; required?: boolean; hint?: string; error?: string; password?: boolean; testID?: string; half?: boolean };
// half: sits two to a row on wide screens (put it inside a wrapping row).
export function Field({ label, required, hint, error, password, testID, half, ...input }: FieldProps) {
  const [show, setShow] = useState(false);
  const [focus, setFocus] = useState(false);
  return (
    <View style={[s.fld, half && s.half]}>
      <Txt k="label">{label}{required ? <Text style={{ color: C.clay }}> *</Text> : null}</Txt>
      <View style={[s.inWrap, focus && s.inFocus, !!error && { borderColor: C.err }]}>
        <TextInput
          {...input}
          testID={testID}
          accessibilityLabel={label}
          secureTextEntry={password && !show}
          placeholderTextColor="#9AA0AA"
          onFocus={(e) => { setFocus(true); input.onFocus?.(e); }}
          onBlur={(e) => { setFocus(false); input.onBlur?.(e); }}
          style={[s.input, input.multiline && s.area, Platform.OS === 'web' && ({ outlineStyle: 'none' } as any)]}
          textAlignVertical={input.multiline ? 'top' : undefined}
        />
        {password ? (
          <Pressable onPress={() => setShow(!show)} accessibilityRole="button" accessibilityLabel={show ? 'Hide password' : 'Show password'} hitSlop={8} style={s.pwT}>
            <Text style={s.pwTT}>{show ? 'Hide' : 'Show'}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? <Txt k="small" style={{ color: C.err }} accessibilityLiveRegion="polite">{error}</Txt> : hint ? <Txt k="small">{hint}</Txt> : null}
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Pill({ label, bg = C.canvas, fg = C.ink }: { label: string; bg?: string; fg?: string }) {
  return <View style={[s.pill, { backgroundColor: bg }]}><Text style={[s.pillT, { color: fg }]}>{label}</Text></View>;
}

// A tappable option: a card for single choice, a checkbox-like card for many.
export function Choice({ label, sub, kicker, price, on, onPress, acc = C.clay, multi, full, testID }: { label: string; sub?: string; kicker?: string; price?: string; on: boolean; onPress: () => void; acc?: string; multi?: boolean; full?: boolean; testID?: string }) {
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: on } : { selected: on }}
      style={({ pressed }) => [s.choice, full && { flexBasis: '100%' }, on && { borderColor: acc, backgroundColor: '#FFFFFF' }, pressed && { opacity: 0.9 }]}
    >
      <View style={{ flex: 1 }}>
        {kicker ? <Text style={s.kicker}>{kicker}</Text> : null}
        <Text style={s.choiceT}>{label}</Text>
        {price ? <Text style={s.price}>{price}</Text> : null}
        {sub ? <Txt k="small" style={{ marginTop: 2 }}>{sub}</Txt> : null}
      </View>
      <View style={[s.tick, multi && { borderRadius: 6 }, on && { backgroundColor: acc, borderColor: acc }]}>
        {on ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
      </View>
    </Pressable>
  );
}

export function Notice({ text, tone = 'err' }: { text: string; tone?: 'err' | 'ok' }) {
  if (!text) return null;
  return (
    <View style={[s.notice, tone === 'ok' ? { backgroundColor: C.tealS } : { backgroundColor: '#FDECEA' }]} accessibilityLiveRegion="polite" accessibilityRole="alert">
      <Text style={[s.noticeT, { color: tone === 'ok' ? C.teal : C.err }]}>{text}</Text>
    </View>
  );
}

export function Loading() {
  return (
    <View style={s.loading} accessibilityRole="progressbar" accessibilityLabel="Loading">
      <Logo size={48} />
      <ActivityIndicator color={C.clay} />
    </View>
  );
}

const s = StyleSheet.create({
  t: { fontFamily: F.regular, color: C.ink },
  body: { fontSize: 16, lineHeight: 24, color: C.ink2 },
  muted: { fontSize: 15, lineHeight: 22, color: C.muted },
  small: { fontSize: 13, lineHeight: 18, color: C.muted },
  eyebrow: { fontFamily: F.bold, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: C.clay },
  h1: { fontFamily: F.xbold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6 },
  h2: { fontFamily: F.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  h3: { fontFamily: F.bold, fontSize: 16, lineHeight: 22 },
  label: { fontFamily: F.semi, fontSize: 14, color: C.ink },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingHorizontal: 20, borderRadius: R.md, borderWidth: 1.5 },
  btnSm: { minHeight: 38, paddingHorizontal: 14 },
  btnT: { fontFamily: F.bold, fontSize: 15 },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 },
  linkT: { textDecorationLine: 'underline', textDecorationColor: C.line },
  fld: { gap: 6 },
  half: { flexGrow: 1, flexBasis: 240 },
  inWrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: C.line, borderRadius: R.md, backgroundColor: '#FFFFFF' },
  inFocus: { borderColor: C.ink },
  area: { minHeight: 110, paddingTop: 12, paddingBottom: 12, lineHeight: 22 },
  input: { flex: 1, minHeight: 48, paddingHorizontal: 14, fontFamily: F.regular, fontSize: 16, color: C.ink },
  pwT: { paddingHorizontal: 14, paddingVertical: 8 },
  pwTT: { fontFamily: F.semi, fontSize: 13, color: C.ink2 },
  card: { backgroundColor: C.card, borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 20, gap: 10 },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: R.pill },
  pillT: { fontFamily: F.semi, fontSize: 13 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: R.md, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.canvas, flexGrow: 1, flexBasis: 240 },
  kicker: { fontFamily: F.bold, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase', color: C.muted, marginBottom: 2 },
  price: { fontFamily: F.xbold, fontSize: 18, color: C.ink, marginTop: 2 },
  choiceT: { fontFamily: F.semi, fontSize: 15, color: C.ink },
  tick: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  notice: { padding: 12, borderRadius: R.md },
  noticeT: { fontFamily: F.medium, fontSize: 14, lineHeight: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: R.pill, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#FFFFFF' },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipT: { fontFamily: F.semi, fontSize: 14, color: C.ink },
  empty: { alignItems: 'center', gap: 10, padding: 40, borderRadius: R.lg, borderWidth: 1, borderStyle: 'dashed', borderColor: C.line, backgroundColor: '#FFFFFF' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, backgroundColor: C.canvas },
});

// A row of tappable pills: pick one (radio) or several (checkbox).
export function Chips({ options, value, onChange, multi, label, required, error, testID }: {
  options: string[]; value: string | string[] | undefined; onChange: (v: string | string[]) => void;
  multi?: boolean; label?: string; required?: boolean; error?: string; testID?: string;
}) {
  const list = Array.isArray(value) ? value : [];
  const on = (o: string) => (multi ? list.includes(o) : value === o);
  const tap = (o: string) => onChange(multi ? (list.includes(o) ? list.filter((x) => x !== o) : [...list, o]) : o);
  return (
    <View style={{ gap: 8 }} accessibilityRole={multi ? undefined : 'radiogroup'} accessibilityLabel={label}>
      {label ? <Txt k="label">{label}{required ? <Text style={{ color: C.clay }}> *</Text> : null}</Txt> : null}
      <View style={s.chips}>
        {options.map((o) => (
          <Pressable key={o} onPress={() => tap(o)} accessibilityRole={multi ? 'checkbox' : 'radio'} accessibilityState={multi ? { checked: on(o) } : { selected: on(o) }}
            testID={testID} style={StyleSheet.flatten([s.chip, on(o) && s.chipOn])}>
            {multi && on(o) ? <Icon name="check" size={14} color="#FFFFFF" /> : null}
            <Text style={[s.chipT, on(o) && { color: '#FFFFFF' }]}>{o}</Text>
          </Pressable>
        ))}
      </View>
      {error ? <Txt k="small" style={{ color: C.err }} accessibilityLiveRegion="polite">{error}</Txt> : null}
    </View>
  );
}

export function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <View style={s.empty}>
      <Txt k="h3" style={{ textAlign: 'center' }}>{title}</Txt>
      {text ? <Txt k="muted" style={{ textAlign: 'center', maxWidth: 420 }}>{text}</Txt> : null}
      {children}
    </View>
  );
}
