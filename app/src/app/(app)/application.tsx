// The member's application: a step-by-step form that saves on this device until sent,
// or, once sent, a read-only view of what they sent and where it stands.
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Icon } from '@/components/icon';
import { Button, Card, Chips, Choice, Field, Notice, Pill, Txt } from '@/components/ui';
import { useAccount } from '@/lib/account';
import { STATUS, TYPES, fmtDate, type MemberType } from '@/lib/data';
import { clearDraft, loadDraft, saveDraft, type Answers } from '@/lib/drafts';
import { FORMS, type FieldDef, type Opt, type StepDef } from '@/lib/forms';
import { money, useSite, type Pricing, type Project } from '@/lib/site';
import { supabase } from '@/lib/supabase';
import { C, F, R } from '@/lib/theme';

const PREFIX: Record<MemberType, string> = { company: 'CP', university: 'UN', community: 'CM', student: 'ST' };
const ALL_BOXES = ['agree', 'commit']; // every box must be checked

function optionsOf(f: FieldDef, P: Pricing, projects: Project[]): Opt[] {
  if (f.opts === 'tiers') {
    return [
      { v: 'project', k: 'Membership', t: 'Project', d: 'One sponsored project a year and your name on the showcase.', p: money(P.projectFee) + ' / yr' },
      { v: 'founding', k: 'First ' + P.foundingSlots + ' companies', t: 'Founding partner', d: 'Same price, locked for as long as you stay a member, plus a seat on the advisory circle. ' + Math.max(0, P.foundingSlots - P.foundingTaken) + ' spots left.', p: money(P.projectFee) + ' / yr' },
      { v: 'anchor', k: 'Membership', t: 'Anchor', d: 'Up to three projects, first look at the student pool, named in the annual report.', p: money(P.anchorFee) + ' / yr' },
    ] as (Opt & { p: string })[];
  }
  if (f.opts === 'projOpts') {
    return [
      ...projects.map((p) => ({ v: p.id, k: (p.sample ? 'Sample · ' : '') + p.area, t: p.title, d: `${p.host} · ${p.weeks} weeks · ${p.students} students` })),
      { v: 'match', k: 'Not sure', t: 'Match us', d: 'Tell us your goals and the Hub team suggests a project within a week.' },
    ];
  }
  const o = f.opts || [];
  return typeof o[0] === 'string' ? (o as string[]).map((x) => ({ v: x, t: x })) : (o as Opt[]);
}

function check(f: FieldDef, v: string | string[] | undefined): string {
  const all = ALL_BOXES.includes(f.id);
  const n = Array.isArray(v) ? v.length : 0;
  const empty = Array.isArray(v) ? (all ? n < ((f.opts as string[]) || []).length : !n) : !String(v || '').trim();
  if (f.req && empty) return f.type === 'checks' ? (all ? 'Please check every box to continue.' : 'Pick at least one.') : f.type === 'cards' || f.type === 'select' ? 'Please choose one.' : 'This is required.';
  const s = typeof v === 'string' ? v.trim() : '';
  if (s && f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return 'That email does not look right.';
  if (s && f.id === 'zip' && !/^\d{5}$/.test(s)) return 'Use a 5-digit ZIP code.';
  if (s && f.type === 'url' && !/^https?:\/\/\S+\.\S+/.test(s)) return 'Start with https://';
  return '';
}

export default function Application() {
  const { me, apps, reload, viewing } = useAccount();
  const { pricing, projects } = useSite();
  const { width } = useWindowDimensions();
  const kind = me?.type || 'company';
  const sent = useMemo(() => apps.filter((a) => a.kind === kind).sort((a, b) => b.ts - a.ts), [apps, kind]);
  const active = sent[0] && !['declined', 'withdrawn'].includes(sent[0].status);
  const [d, setD] = useState(() => (me ? loadDraft(me.id, kind) : { answers: {}, step: 0 }));
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ref: string; ok: boolean; err?: string } | null>(null);
  if (!me) return null;

  const fl = FORMS[kind], t = TYPES[kind];
  const acc = kind === 'student' ? '#C98A12' : t.acc;
  const two = width >= 1180;

  if (viewing) return <Sent kind={kind} list={sent} viewing />;
  if (active && !result) return <Sent kind={kind} list={sent} />;

  const i = Math.min(d.step, fl.steps.length - 1), s = fl.steps[i], n = fl.steps.length;
  const update = (next: { answers?: Answers; step?: number }) => {
    const nd = { answers: next.answers ?? d.answers, step: next.step ?? d.step };
    setD(nd);
    if (s.kind !== 'done') saveDraft(me.id, kind, nd);
  };
  const setA = (id: string, v: string | string[]) => { update({ answers: { ...d.answers, [id]: v } }); if (errs[id]) setErrs({ ...errs, [id]: '' }); };
  const goto = (j: number) => { setErrs({}); update({ step: j }); };

  const next = async () => {
    const e: Record<string, string> = {};
    for (const f of s.fields || []) { const m = check(f, d.answers[f.id]); if (m) e[f.id] = m; }
    setErrs(e);
    if (Object.keys(e).length) return;
    if (s.kind === 'review') {
      setBusy(true);
      const ref = PREFIX[kind] + '-' + Date.now().toString(36).toUpperCase().slice(-6);
      const tier = d.answers.tier as string | undefined;
      const pr = kind === 'company' ? { tier, fee: tier === 'anchor' ? pricing.anchorFee : pricing.projectFee, coordFee: pricing.coordFee, stipend: pricing.stipend } : null;
      const { error } = await supabase.from('applications').insert({ ref, kind, org: me.org, answers: d.answers, pricing: pr });
      setBusy(false);
      if (error) { setResult({ ref, ok: false, err: error.message }); return; }
      clearDraft(me.id, kind);
      setResult({ ref, ok: true });
      setD({ answers: {}, step: n - 1 });
      reload();
      return;
    }
    goto(i + 1);
  };

  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 8 }}>
        <View style={st.bar} accessibilityElementsHidden>
          {fl.steps.map((_, j) => <View key={j} style={[st.seg, j <= i && { backgroundColor: acc }]} />)}
        </View>
        <Txt k="small">Step {i + 1} of {n} · {s.l}</Txt>
      </View>
      <View style={[{ gap: 24 }, two && { flexDirection: 'row', alignItems: 'flex-start' }]}>
        <Card style={[{ gap: 18, padding: 24 }, two && { flex: 1 }]}>
          <Pill label={`${t.label} · ${me.org}`} bg={t.accS} />
          <Txt k="h1" accessibilityRole="header">{s.h}</Txt>
          {s.sub ? <Txt k="body">{s.sub}</Txt> : null}

          {s.kind === 'intro' ? <Benefits step={s} acc={acc} /> : null}
          {s.kind === 'review' ? (
            <>
              {s.invoice ? <Invoice answers={d.answers} P={pricing} projects={projects} /> : null}
              <Review kind={kind} answers={d.answers} me={me} onEdit={goto} P={pricing} projects={projects} />
            </>
          ) : null}
          {s.kind === 'done' ? <Done result={result} acc={acc} /> : null}
          {s.kind !== 'done' && s.kind !== 'intro' ? (
            <Fields step={s} answers={d.answers} errs={errs} set={setA} acc={acc} P={pricing} projects={projects} />
          ) : null}
          {s.note ? <View style={st.note}><Txt k="body" style={{ fontSize: 14, lineHeight: 21 }}>{s.note}</Txt></View> : null}
          {result && !result.ok ? <Notice text={`Something went wrong and this was not sent: ${result.err || 'please try again'}. Your answers are still saved on this device.`} /> : null}

          {s.kind !== 'done' ? (
            <View style={st.foot}>
              {i > 0 ? <Button label="Back" kind="link" onPress={() => goto(i - 1)} /> : <Txt k="small" style={{ flex: 1 }}>Your answers are kept on this device until you send.</Txt>}
              <Button label={s.kind === 'intro' ? 'Get started' : s.kind === 'review' ? 'Send application' : 'Continue'} acc={t.acc} onAcc={t.onAcc} icon="arrow" busy={busy} onPress={next} testID="app-next" />
            </View>
          ) : null}
          {Object.values(errs).some(Boolean) ? <Txt k="small" style={{ color: C.err }} accessibilityLiveRegion="polite">Check the highlighted answers above.</Txt> : null}
        </Card>
        <View style={[{ gap: 12 }, two && { width: 320 }]}>
          {fl.side.map((x) => (
            <View key={x.h} style={[st.tip, x.soft && { backgroundColor: t.accS, borderColor: t.accS }]}>
              <Text style={st.tipH}>{x.h}</Text>
              <Txt k="body" style={{ fontSize: 14, lineHeight: 21 }}>{x.p}</Txt>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function Benefits({ step, acc }: { step: StepDef; acc: string }) {
  return (
    <View style={{ gap: 14 }}>
      {(step.bens || []).map(([b, x]) => (
        <View key={b} style={{ flexDirection: 'row', gap: 12 }}>
          <View style={[st.tick, { backgroundColor: acc }]}><Icon name="check" size={14} color="#FFFFFF" /></View>
          <View style={{ flex: 1 }}><Text style={st.benH}>{b}</Text><Txt k="muted">{x}</Txt></View>
        </View>
      ))}
    </View>
  );
}

function Fields({ step, answers, errs, set, acc, P, projects }: {
  step: StepDef; answers: Answers; errs: Record<string, string>; set: (id: string, v: string | string[]) => void; acc: string; P: Pricing; projects: Project[];
}) {
  const fields = step.fields || [];
  const short = (f: FieldDef) => ['text', 'email', 'tel', 'url', 'select'].includes(f.type);
  // Same order as the web app: option cards first, then short fields side by side, then the rest.
  const ordered = step.keep ? fields : [...fields.filter((f) => f.type === 'cards'), ...fields.filter(short), ...fields.filter((f) => f.type !== 'cards' && !short(f))];
  return (
    <View style={st.fields}>
      {ordered.map((f) => <FieldView key={f.id} f={f} v={answers[f.id]} err={errs[f.id]} set={set} acc={acc} P={P} projects={projects} />)}
    </View>
  );
}

function FieldView({ f, v, err, set, acc, P, projects }: { f: FieldDef; v: string | string[] | undefined; err?: string; set: (id: string, v: string | string[]) => void; acc: string; P: Pricing; projects: Project[] }) {
  if (f.type === 'cards') {
    const opts = optionsOf(f, P, projects) as (Opt & { p?: string })[];
    return (
      <View style={{ gap: 8, flexBasis: '100%' }} accessibilityRole="radiogroup" accessibilityLabel={f.label}>
        <Txt k="label">{f.label}{f.req ? <Text style={{ color: C.clay }}> *</Text> : null}</Txt>
        <View style={st.cards}>
          {opts.map((o) => <Choice key={o.v} label={o.t} sub={o.d} kicker={o.k} price={o.p} on={v === o.v} acc={acc} onPress={() => set(f.id, o.v)} testID={'opt-' + f.id} />)}
        </View>
        {err ? <Txt k="small" style={{ color: C.err }}>{err}</Txt> : null}
      </View>
    );
  }
  if (f.type === 'checks') {
    const list = Array.isArray(v) ? v : [];
    return (
      <View style={{ gap: 8, flexBasis: '100%' }}>
        <Txt k="label">{f.label}{f.req ? <Text style={{ color: C.clay }}> *</Text> : null}</Txt>
        <View style={st.cards}>
          {(f.opts as string[]).map((o) => (
            <Choice key={o} full multi label={o} on={list.includes(o)} acc={acc} testID={'chk-' + f.id}
              onPress={() => set(f.id, list.includes(o) ? list.filter((x) => x !== o) : [...list, o])} />
          ))}
        </View>
        {err ? <Txt k="small" style={{ color: C.err }}>{err}</Txt> : null}
      </View>
    );
  }
  if (f.type === 'select') {
    return <View style={{ flexBasis: '100%' }}><Chips label={f.label} required={f.req} options={f.opts as string[]} value={v} onChange={(x) => set(f.id, x)} error={err} testID={'sel-' + f.id} /></View>;
  }
  const kb = f.type === 'email' ? 'email-address' : f.type === 'tel' ? 'phone-pad' : f.type === 'url' ? 'url' : 'default';
  return (
    <View style={f.type === 'textarea' ? { flexBasis: '100%' } : { flexGrow: 1, flexBasis: 240 }}>
      <Field label={f.label} required={f.req} placeholder={f.ph} value={(v as string) || ''} onChangeText={(x) => set(f.id, x)} error={err}
        multiline={f.type === 'textarea'} keyboardType={kb} autoCapitalize={f.type === 'email' || f.type === 'url' ? 'none' : 'sentences'}
        autoComplete={f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : 'off'} testID={'fld-' + f.id} />
    </View>
  );
}

const labelOf = (f: FieldDef, v: string | string[], P: Pricing, projects: Project[]) => {
  if (f.type === 'cards') return optionsOf(f, P, projects).find((o) => o.v === v)?.t || String(v);
  return Array.isArray(v) ? v.join('\n') : v;
};

function Review({ kind, answers, me, onEdit, P, projects }: { kind: MemberType; answers: Answers; me: { name: string; email: string; org: string }; onEdit: (j: number) => void; P: Pricing; projects: Project[] }) {
  return (
    <View style={st.rev}>
      <View style={st.revH}><Text style={st.revT}>Account</Text></View>
      <Row l="Name" v={me.name} /><Row l="Email" v={me.email} /><Row l={TYPES[kind].org} v={me.org} />
      {FORMS[kind].steps.map((s, j) => {
        if (s.kind) return null;
        const rows = (s.fields || []).filter((f) => { const v = answers[f.id]; return Array.isArray(v) ? v.length : !!v; });
        if (!rows.length) return null;
        return (
          <View key={s.l} style={{ gap: 10 }}>
            <View style={st.revH}><Text style={st.revT}>{s.l}</Text><Button label="Edit" kind="link" onPress={() => onEdit(j)} /></View>
            {rows.map((f) => <Row key={f.id} l={f.label} v={labelOf(f, answers[f.id], P, projects)} />)}
          </View>
        );
      })}
    </View>
  );
}

function Row({ l, v }: { l: string; v: string }) {
  return <View style={st.row}><Text style={st.rowL}>{l}</Text><Text style={st.rowV}>{v}</Text></View>;
}

function Invoice({ answers, P, projects }: { answers: Answers; P: Pricing; projects: Project[] }) {
  const tier = (answers.tier as string) || 'project';
  const fee = tier === 'anchor' ? P.anchorFee : P.projectFee;
  const pr = projects.find((p) => p.id === answers.project);
  const n = pr ? Number(pr.students) || 3 : 3;
  const stip = n * P.stipend;
  const line = (h: string, sub: string, amt: number) => (
    <View style={st.invRow}><View style={{ flex: 1 }}><Text style={st.invH}>{h}</Text><Txt k="small">{sub}</Txt></View><Text style={st.invA}>{money(amt)}</Text></View>
  );
  return (
    <View style={{ gap: 8 }}>
      <View style={st.inv} accessibilityLabel="Estimated first invoice">
        <View style={st.invRow}><Text style={st.invK}>Estimated first invoice</Text><Text style={st.invK}>{tier === 'anchor' ? 'Anchor' : tier === 'founding' ? 'Founding partner' : 'Project'}</Text></View>
        {line('Membership', 'Keystone Collective, annual', fee)}
        {line('Project coordination', 'Matching, weekly check-ins, insurance, impact report', P.coordFee)}
        {line('Student stipends', `${n} students × ${money(P.stipend)}, passed straight to them`, stip)}
        <View style={[st.invRow, st.invTot]}><Text style={st.invTotT}>Total</Text><Text style={st.invTotT}>{money(fee + P.coordFee + stip)}</Text></View>
      </View>
      <Txt k="small">Pilot pricing, for illustration. Final amounts are on the agreement the Hub team sends.</Txt>
    </View>
  );
}

function Done({ result, acc }: { result: { ref: string; ok: boolean } | null; acc: string }) {
  return (
    <View style={{ gap: 14 }}>
      <View style={[st.ok, { backgroundColor: acc }]}><Icon name="check" size={28} color="#FFFFFF" /></View>
      {result?.ok ? <Txt k="body">Reference <Text style={{ fontFamily: F.bold, color: C.ink }}>{result.ref}</Text>. Saved to your account and sent to the Hub team.</Txt> : null}
      <Button label="Go to my home" kind="dark" href="/" style={{ alignSelf: 'flex-start' }} testID="app-home" />
    </View>
  );
}

function Sent({ kind, list, viewing }: { kind: MemberType; list: { ref: string; status: string; ts: number; answers: Record<string, unknown> }[]; viewing?: boolean }) {
  const { pricing, projects } = useSite();
  const fl = FORMS[kind];
  const find = (id: string) => { for (const s of fl.steps) for (const f of s.fields || []) if (f.id === id) return f; return null; };
  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 6 }}>
        <Txt k="h1" accessibilityRole="header">{fl.title}</Txt>
        <Txt k="muted">{viewing ? 'What this member sent. Drafts they haven’t sent stay on their own device.' : 'What you sent.'}</Txt>
      </View>
      {!list.length ? <Txt k="muted">Nothing sent yet.</Txt> : null}
      {list.map((x) => (
        <Card key={x.ref}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}><Txt k="h3">Ref {x.ref}</Txt><Txt k="small">Sent {fmtDate(x.ts)}</Txt></View>
            <Pill label={STATUS[x.status] || x.status} bg={x.status === 'approved' || x.status === 'matched' ? C.tealS : C.sunS} />
          </View>
          <View style={{ gap: 10, marginTop: 6 }}>
            {Object.keys(x.answers).filter((k) => k !== 'agree').map((k) => {
              const v = x.answers[k] as string | string[];
              if (v === '' || (Array.isArray(v) && !v.length)) return null;
              const f = find(k);
              return <Row key={k} l={f?.label || k} v={f ? labelOf(f, v, pricing, projects) : String(v)} />;
            })}
          </View>
        </Card>
      ))}
      {!viewing ? <Txt k="muted">Need to change something? Email the Hub team and quote your reference.</Txt> : null}
    </View>
  );
}

const st = StyleSheet.create({
  bar: { flexDirection: 'row', gap: 4 },
  seg: { flex: 1, height: 5, borderRadius: 3, backgroundColor: C.line },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  note: { backgroundColor: C.canvas, borderRadius: R.md, padding: 14, borderLeftWidth: 3, borderLeftColor: C.line },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: C.line, paddingTop: 18, marginTop: 4 },
  tip: { backgroundColor: '#FFFFFF', borderRadius: R.lg, borderWidth: 1, borderColor: C.line, padding: 16, gap: 6 },
  tipH: { fontFamily: F.bold, fontSize: 15, color: C.ink },
  tick: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  benH: { fontFamily: F.bold, fontSize: 16, color: C.ink, marginBottom: 2 },
  rev: { gap: 10, backgroundColor: C.canvas, borderRadius: R.md, padding: 16 },
  revH: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: C.line, paddingBottom: 6, marginTop: 6 },
  revT: { fontFamily: F.bold, fontSize: 14, color: C.ink, textTransform: 'uppercase', letterSpacing: 0.8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, columnGap: 16 },
  rowL: { fontFamily: F.semi, fontSize: 14, color: C.muted, width: 220, maxWidth: '100%' },
  rowV: { fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: C.ink, flex: 1, minWidth: 200 },
  inv: { borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: '#FFFFFF', padding: 16, gap: 12 },
  invRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  invK: { fontFamily: F.bold, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.8, color: C.muted, flex: 1 },
  invH: { fontFamily: F.semi, fontSize: 15, color: C.ink },
  invA: { fontFamily: F.bold, fontSize: 15, color: C.ink },
  invTot: { borderTopWidth: 1, borderTopColor: C.line, paddingTop: 12 },
  invTotT: { fontFamily: F.xbold, fontSize: 17, color: C.ink, flex: 1 },
  ok: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
});
