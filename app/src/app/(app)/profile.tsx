// Member profile: edit, see the live preview, save a draft or submit it for Hub review.
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import { MemberCard } from '@/components/member-card';
import { Button, Chips, Field, Notice, Txt } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { TYPES } from '@/lib/data';
import { FOCUS, PROFILE_PAGE_STATUS, PX, isUrl, profileReady } from '@/lib/profile';
import { supabase } from '@/lib/supabase';
import { C, F, R } from '@/lib/theme';

export default function Profile() {
  const { me, patchMe, viewing } = useAccount();
  const { width } = useWindowDimensions();
  const [p, setP] = useState(() => ({
    bio: me?.bio || '', website: me?.website || '', linkedin: me?.linkedin || '', tags: [...(me?.tags || [])],
    extra: { ...(me?.extra || {}) } as Record<string, string>, show: me?.show ?? true,
  }));
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState<'' | 'save' | 'submit'>('');
  if (!me) return null;
  const t = TYPES[me.type];
  const live = me.pstatus === 'live';
  const s = PROFILE_PAGE_STATUS[me.pstatus] || PROFILE_PAGE_STATUS.draft;
  const two = width >= 1180;

  const save = async (submit: boolean) => {
    setMsg(null);
    if (submit && !profileReady(p)) { setMsg({ t: 'Add an “About” of at least a sentence or two, and pick at least one focus area.', ok: false }); return; }
    for (const u of [p.website, p.linkedin]) if (u.trim() && !isUrl(u.trim())) { setMsg({ t: 'Links need to start with https:// and be a full web address.', ok: false }); return; }
    setBusy(submit ? 'submit' : 'save');
    const row: Record<string, unknown> = { bio: p.bio.trim(), website: p.website.trim(), linkedin: p.linkedin.trim(), tags: p.tags, extra: p.extra, show_in_directory: p.show };
    if (submit) row.profile_status = 'submitted';
    const { error } = await supabase.from('profiles').update(row).eq('id', me.id);
    setBusy('');
    if (error) { setMsg({ t: error.message, ok: false }); return; }
    patchMe({ bio: p.bio.trim(), website: p.website.trim(), linkedin: p.linkedin.trim(), tags: p.tags, extra: p.extra, show: p.show, ...(submit ? { pstatus: 'submitted' as const } : {}) });
    setMsg({ t: submit ? 'Sent to the Hub team for review. We’ll email you once it’s live.' : live ? 'Saved. Members see the changes now.' : 'Draft saved.', ok: true });
  };

  const tone = me.pstatus === 'live' ? C.tealS : me.pstatus === 'changes' ? C.clayS : C.sunS;
  const form = (
    <View style={{ gap: 20, flex: 1, minWidth: 0 }} pointerEvents={viewing ? 'none' : 'auto'}>
      <Field label={'About ' + (me.type === 'student' ? 'you' : 'your organization')} multiline value={p.bio} onChangeText={(v) => setP({ ...p, bio: v })}
        placeholder={me.type === 'student' ? 'What you study, what you like building, and what you want to learn.' : 'What you do, who you serve, and why you joined Keystone.'}
        hint="At least a sentence or two." testID="pf-bio" />
      <Chips label="Focus areas" required multi options={FOCUS} value={p.tags} onChange={(v) => setP({ ...p, tags: v as string[] })} testID="pf-tag" />
      <View style={st.row}>
        {PX[me.type].map(([k, l, ph]) => (
          <Field key={k} half label={l} placeholder={ph} value={p.extra[k] || ''} onChangeText={(v) => setP({ ...p, extra: { ...p.extra, [k]: v } })} />
        ))}
      </View>
      <View style={st.row}>
        <Field half label="Website" placeholder="https://" autoCapitalize="none" keyboardType="url" value={p.website} onChangeText={(v) => setP({ ...p, website: v })} />
        <Field half label="LinkedIn" placeholder="https://linkedin.com/…" autoCapitalize="none" keyboardType="url" value={p.linkedin} onChangeText={(v) => setP({ ...p, linkedin: v })} />
      </View>
      {me.type === 'student' ? (
        <Pressable style={st.toggle} onPress={() => setP({ ...p, show: !p.show })} accessibilityRole="switch" accessibilityState={{ checked: p.show }} testID="pf-show">
          <View style={{ flex: 1 }}>
            <Text style={st.toggleT}>Show me in the member directory</Text>
            <Txt k="small">Turn this off to stay hidden. The Hub team and your project team can still see you.</Txt>
          </View>
          <Switch value={p.show} onValueChange={(v) => setP({ ...p, show: v })} trackColor={{ true: C.teal, false: C.line }} thumbColor="#FFFFFF" />
        </Pressable>
      ) : null}
      <Txt k="small">Name, organization and role come from your account.</Txt>
      {msg ? <Notice text={msg.t} tone={msg.ok ? 'ok' : 'err'} /> : null}
      {viewing ? null : <View style={st.acts}>
        <Button label={live ? 'Save changes' : 'Save draft'} kind={live ? 'primary' : 'ghost'} acc={t.acc} onAcc={t.onAcc} busy={busy === 'save'} onPress={() => save(false)} testID="pf-save" />
        {!live ? <Button label={me.pstatus === 'submitted' ? 'Save and keep in review' : 'Submit for review'} acc={t.acc} onAcc={t.onAcc} icon="arrow" busy={busy === 'submit'} onPress={() => save(true)} testID="pf-submit" /> : null}
      </View>}
    </View>
  );

  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 6 }}>
        <Txt k="h1" accessibilityRole="header">Your profile</Txt>
        <Txt k="muted">This is how other Keystone members see {me.org} once the Hub team approves it.</Txt>
      </View>
      <View style={[st.status, { backgroundColor: tone }]}>
        <Text style={st.statusH}>{s[0]}</Text>
        <Text style={st.statusP}>{me.pstatus === 'changes' ? 'The Hub team asked for a few changes: ' + (me.note || 'see your email.') : s[1]}</Text>
      </View>
      <View style={[{ gap: 28 }, two && { flexDirection: 'row', alignItems: 'flex-start' }]}>
        {form}
        <View style={[{ gap: 8 }, two && { width: 380 }]}>
          <Txt k="eyebrow" style={{ color: C.muted }}>How members see you</Txt>
          <MemberCard preview p={{ ...me, ...p }} />
        </View>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  status: { borderRadius: R.md, padding: 14, gap: 2 },
  statusH: { fontFamily: F.bold, fontSize: 15, color: C.ink },
  statusP: { fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: C.ink2 },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: R.md, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#FFFFFF' },
  toggleT: { fontFamily: F.semi, fontSize: 15, color: C.ink },
  acts: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
});
