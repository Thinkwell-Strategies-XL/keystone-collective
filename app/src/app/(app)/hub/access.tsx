// Hub team access: owners add, change and remove people. Nobody can remove or demote themselves.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { HubHead, ListRow, Note, Panel } from '@/components/hub-ui';
import { Button, Chips, Field, Notice, Txt } from '@/components/ui';
import { useHub, type TeamMember } from '@/lib/hub';
import { supabase } from '@/lib/supabase';
import { C, F } from '@/lib/theme';

export default function Access() {
  const h = useHub();
  const own = h.role === 'owner';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'regional' | 'owner'>('regional');
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);

  const add = async () => {
    const em = email.trim().toLowerCase();
    setMsg(null);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { setMsg({ t: 'Enter a valid email.', ok: false }); return; }
    if (h.team.some((x) => x.email === em)) { setMsg({ t: 'That email is already on the Hub team.', ok: false }); return; }
    setBusy(true);
    const r = await supabase.from('admin_emails').insert({ email: em, name: name.trim(), role, region: 'louisville', added_by: h.myEmail }).select('email,role,name,region,added_at').maybeSingle();
    setBusy(false);
    if (r.error || !r.data) { setMsg({ t: r.error ? r.error.message : 'Not added.', ok: false }); return; }
    h.setTeam((t) => [...t, r.data as TeamMember]);
    setName(''); setEmail(''); setMsg({ t: 'Added. They get access once they sign up with this email and confirm it.', ok: true });
  };
  const flip = async (em: string, to: 'owner' | 'regional') => {
    const r = await supabase.from('admin_emails').update({ role: to }).eq('email', em).select('email').maybeSingle();
    if (!r.error && r.data) h.setTeam((t) => t.map((x) => (x.email === em ? { ...x, role: to } : x)));
  };
  const remove = async (em: string) => {
    if (confirm !== em) { setConfirm(em); return; }
    const r = await supabase.from('admin_emails').delete().eq('email', em).select('email');
    setConfirm('');
    if (!r.error && r.data?.length) h.setTeam((t) => t.filter((x) => x.email !== em));
  };

  return (
    <View style={{ gap: 16 }}>
      <HubHead title="Team access" sub="Regional admins review, score, approve and match applications, and manage projects and teams. Owners can also change pricing and who has access." />
      {own ? (
        <Panel style={{ padding: 18, gap: 14 }}>
          <Txt k="h3">Add someone</Txt>
          <View style={st.row}>
            <Field half label="Name" placeholder="e.g. Sam Rivera" value={name} onChangeText={setName} />
            <Field half label="Email" placeholder="name@example.org" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} testID="ta-email" />
          </View>
          <Chips label="Role" options={['Regional admin', 'Owner']} value={role === 'owner' ? 'Owner' : 'Regional admin'} onChange={(l) => setRole(l === 'Owner' ? 'owner' : 'regional')} />
          <Txt k="small">They get access once they sign up with this email and confirm it.</Txt>
          {msg ? <Notice text={msg.t} tone={msg.ok ? 'ok' : 'err'} /> : null}
          <Button label="Add to the Hub team" kind="dark" busy={busy} onPress={add} style={{ alignSelf: 'flex-start' }} testID="ta-add" />
        </Panel>
      ) : <Note text="Only owners can add or remove people." />}
      <Panel>
        {h.team.map((m) => {
          const self = m.email === h.myEmail;
          return (
            <ListRow key={m.email} title={(m.name || m.email.split('@')[0]) + (self ? ' (you)' : '')} sub={`${m.email} · ${m.role === 'owner' ? 'Owner' : 'Regional admin'} · ${m.region === 'louisville' ? 'Louisville' : m.region}`}
              onPress={() => {}}
              right={own && !self ? (
                <>
                  <Button label={m.role === 'owner' ? 'Make regional' : 'Make owner'} kind="link" onPress={() => flip(m.email, m.role === 'owner' ? 'regional' : 'owner')} />
                  <Button label={confirm === m.email ? 'Confirm remove' : 'Remove'} kind="link" onPress={() => remove(m.email)} />
                </>
              ) : <Text style={st.role}>{m.role === 'owner' ? 'Owner' : 'Regional'}</Text>} />
          );
        })}
      </Panel>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  role: { fontFamily: F.semi, fontSize: 13, color: C.muted },
});
