// Hub pricing: every price in the app comes from here. Owners can change it; regional admins see it.
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { HubHead, Note, Panel } from '@/components/hub-ui';
import { Button, Field, Notice } from '@/components/ui';
import { useHub } from '@/lib/hub';
import { useSite, type Pricing } from '@/lib/site';
import { supabase } from '@/lib/supabase';

const FIELDS: [keyof Pricing, string][] = [
  ['projectFee', 'Project membership, per year'], ['anchorFee', 'Anchor membership, per year'], ['coordFee', 'Coordination fee, per project'],
  ['stipend', 'Stipend, per student'], ['foundingSlots', 'Founding partner spots'], ['foundingTaken', 'Founding spots taken'],
];

export default function HubPricing() {
  const h = useHub();
  const site = useSite();
  const own = h.role === 'owner';
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(FIELDS.map(([k]) => [k, h.pricing[k] != null ? String(h.pricing[k]) : ''])));
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const value = { ...h.pricing, ...Object.fromEntries(FIELDS.map(([k]) => [k, Number(v[k]) || 0])) };
    setBusy(true);
    const r = await supabase.from('settings').update({ value, updated_at: new Date().toISOString() }).eq('key', 'pricing').select('key').maybeSingle();
    setBusy(false);
    if (r.error || !r.data) { setMsg({ t: r.error ? r.error.message : 'Not saved. Only owners can change pricing.', ok: false }); return; }
    h.setPricing(value); site.refresh();
    setMsg({ t: 'Saved. New prices show right away.', ok: true });
  };
  return (
    <View style={{ gap: 16 }}>
      <HubHead title="Pricing" sub={'Every price on the site and in the company application comes from here.' + (own ? ' Changes show right away.' : '')} />
      {!own ? <Note text="View only. Pricing changes go through Jayden or Jon." /> : null}
      <Panel style={{ padding: 18, gap: 14 }}>
        <View style={st.row} pointerEvents={own ? 'auto' : 'none'}>
          {FIELDS.map(([k, l]) => (
            <Field key={k} half label={l} keyboardType="number-pad" editable={own} value={v[k]} onChangeText={(x) => setV({ ...v, [k]: x.replace(/[^\d]/g, '') })} testID={'pr-' + k} />
          ))}
        </View>
        {msg ? <Notice text={msg.t} tone={msg.ok ? 'ok' : 'err'} /> : null}
        {own ? <Button label="Save pricing" kind="dark" busy={busy} onPress={save} style={{ alignSelf: 'flex-start' }} testID="pr-save" /> : null}
      </Panel>
    </View>
  );
}

const st = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 } });
