// Holding screen for parts of the app that haven't moved over to the new build yet.
import { View } from 'react-native';
import { C } from '@/lib/theme';
import { Icon } from './icon';
import { Card, Txt } from './ui';

export function Moving({ title, what }: { title: string; what: string }) {
  return (
    <View style={{ gap: 20 }}>
      <Txt k="h1" accessibilityRole="header">{title}</Txt>
      <Card style={{ maxWidth: 640 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="clock" size={18} color={C.ink2} />
          <Txt k="h3">Moving to the new app</Txt>
        </View>
        <Txt k="body">{what}</Txt>
        <Txt k="muted">Until then it works as before on the current Keystone web app.</Txt>
      </Card>
    </View>
  );
}
