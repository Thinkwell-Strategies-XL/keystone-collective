// Hub only: who is on a project's team. People are added by email; they get in once they sign up with it.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useHub } from '@/lib/hub';
import { ROLE_LABEL, type Role } from '@/lib/space';
import { supabase } from '@/lib/supabase';
import { C, F, R } from '@/lib/theme';
import { Icon } from './icon';
import { Button, Chips, Field, Notice, Txt } from './ui';

type Row = { id: string; email: string; name: string | null; role: Role };
type Suggest = { email: string; name: string; role: Role; why: string };
const ROLES: Role[] = ['student', 'host', 'mentor', 'sponsor'];

export function TeamEditor({ projectId }: { projectId: string }) {
  const h = useHub();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('student');
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [confirm, setConfirm] = useState('');

  useEffect(() => {
    supabase.from('project_people').select('id,email,name,role').eq('project_id', projectId).order('created_at')
      .then(({ data }) => setRows((data as Row[]) || []));
  }, [projectId]);

  // People the matched applications already name: the host, the sponsor contact, the sponsor's mentors, matched students.
  const p = h.projects.find((x) => x.id === projectId);
  const matched = h.apps.filter((a) => a.project_id === projectId || (p?.source_ref && a.ref === p.source_ref));
  const sugg: Suggest[] = [];
  for (const a of matched) {
    const who = a.profiles;
    const ans = (a.answers || {}) as Record<string, string>;
    if (a.kind === 'community' && who?.email) sugg.push({ email: who.email, name: who.name, role: 'host', why: 'Host contact' });
    if (a.kind === 'company') {
      if (who?.email) sugg.push({ email: who.email, name: who.name, role: 'sponsor', why: 'Sponsor contact' });
      if (ans.m1email) sugg.push({ email: ans.m1email, name: ans.m1name || '', role: 'mentor', why: 'Mentor named by ' + a.org });
      if (ans.m2email) sugg.push({ email: ans.m2email, name: ans.m2name || '', role: 'mentor', why: 'Mentor named by ' + a.org });
    }
    if (a.kind === 'student' && who?.email) sugg.push({ email: who.email, name: who.name, role: 'student', why: 'Matched student' });
  }
  const have = new Set((rows || []).map((r) => r.email));
  const todo = sugg.filter((x, i) => !have.has(x.email.toLowerCase()) && sugg.findIndex((y) => y.email.toLowerCase() === x.email.toLowerCase()) === i);

  const add = async (s: { email: string; name: string; role: Role }) => {
    setMsg(null);
    const em = s.email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { setMsg({ t: 'Enter a valid email.', ok: false }); return; }
    if (have.has(em)) { setMsg({ t: 'That person is already on this team.', ok: false }); return; }
    const r = await supabase.from('project_people').insert({ project_id: projectId, email: em, name: s.name.trim() || null, role: s.role, added_by: h.myEmail })
      .select('id,email,name,role').maybeSingle();
    if (r.error || !r.data) { setMsg({ t: r.error?.message || 'Not added.', ok: false }); return; }
    setRows((x) => [...(x || []), r.data as Row]);
    setEmail(''); setName('');
    setMsg({ t: `Added. ${s.name || em} sees this project once they sign in with ${em}.`, ok: true });
  };
  const remove = async (r: Row) => {
    if (confirm !== r.id) { setConfirm(r.id); return; }
    const d = await supabase.from('project_people').delete().eq('id', r.id).select('id');
    setConfirm('');
    if (!d.error && d.data?.length) setRows((x) => (x || []).filter((y) => y.id !== r.id));
  };

  if (!rows) return <Txt k="small">Loading the team…</Txt>;
  return (
    <View style={{ gap: 14 }}>
      {rows.length ? rows.map((r) => (
        <View key={r.id} style={st.row}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={st.n} numberOfLines={1}>{r.name || r.email.split('@')[0]}</Text>
            <Txt k="small" numberOfLines={1}>{ROLE_LABEL[r.role][0]} · {r.email}</Txt>
          </View>
          <Button label={confirm === r.id ? 'Confirm remove' : 'Remove'} kind="link" onPress={() => remove(r)} />
        </View>
      )) : <Txt k="muted">No one on this team yet.</Txt>}

      {todo.length ? (
        <View style={{ gap: 8 }}>
          <Txt k="label">From the matched applications</Txt>
          {todo.map((s) => (
            <View key={s.email} style={[st.row, { backgroundColor: C.canvas }]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={st.n} numberOfLines={1}>{s.name || s.email}</Text>
                <Txt k="small" numberOfLines={1}>{s.why} · {ROLE_LABEL[s.role][0]}</Txt>
              </View>
              <Pressable onPress={() => add(s)} accessibilityRole="button" accessibilityLabel={'Add ' + (s.name || s.email)} style={st.add} testID="tm-suggest">
                <Icon name="plus" size={16} color="#FFFFFF" /><Text style={st.addT}>Add</Text>
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        <Txt k="label">Add someone else</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          <Field half label="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} testID="tm-email" />
          <Field half label="Name" value={name} onChangeText={setName} testID="tm-name" />
        </View>
        <Chips label="Role" options={ROLES.map((r) => ROLE_LABEL[r][0])} value={ROLE_LABEL[role][0]} onChange={(l) => setRole(ROLES.find((r) => ROLE_LABEL[r][0] === l) || 'student')} testID="tm-role" />
        {msg ? <Notice text={msg.t} tone={msg.ok ? 'ok' : 'err'} /> : null}
        <Button label="Add to team" kind="dark" small onPress={() => add({ email, name, role })} style={{ alignSelf: 'flex-start' }} testID="tm-add" />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: R.md, borderWidth: 1, borderColor: C.line },
  n: { fontFamily: F.semi, fontSize: 14, color: C.ink },
  add: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.ink, borderRadius: R.pill, paddingHorizontal: 12, paddingVertical: 7 },
  addT: { fontFamily: F.bold, fontSize: 13, color: '#FFFFFF' },
});
