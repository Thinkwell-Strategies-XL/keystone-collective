// Signed-in area. Sends people to sign in, finish their account, or answer setup first.
import { Redirect, Slot } from 'expo-router';
import { AppShell } from '@/components/app-shell';
import { Loading } from '@/components/ui';
import { useAccount } from '@/lib/account';

export default function AppLayout() {
  const { ready, session, me, viewing } = useAccount();
  if (!ready) return <Loading />;
  if (!session) return <Redirect href="/sign-in" />;
  if (!me) return <Redirect href="/join" />;
  if (!me.onboarding && !viewing) return <Redirect href="/welcome" />;
  return <AppShell><Slot /></AppShell>;
}
