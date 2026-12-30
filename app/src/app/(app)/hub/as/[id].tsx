// Opens the member's own home screen, read-only, as that member sees it.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button, Empty, Loading } from '@/components/ui';
import { useAccount } from '@/lib/account';

export default function ViewAs() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isHub, viewAs } = useAccount();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!isHub || !id) { router.replace('/'); return; }
    viewAs(id).then((ok) => (ok ? router.replace('/') : setFailed(true)));
  }, [id, isHub, viewAs]);
  if (failed) {
    return (
      <View style={{ gap: 16 }}>
        <Empty title="Couldn’t open that member." text="They may have deleted their account, or your Hub access changed.">
          <Button label="Back to members" kind="ghost" href="/hub/members" />
        </Empty>
      </View>
    );
  }
  return <View style={{ minHeight: 300 }}><Loading /></View>;
}
