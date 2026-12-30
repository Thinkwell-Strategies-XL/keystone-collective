// Signed-out screens. Anyone with a finished account goes straight to their home.
import { Redirect, Slot, usePathname } from 'expo-router';
import { Loading } from '@/components/ui';
import { useAccount } from '@/lib/account';

export default function AuthLayout() {
  const { ready, session, me } = useAccount();
  const path = usePathname();
  if (!ready) return <Loading />;
  if (session && me) return <Redirect href="/" />;
  // Signed in (for example with Google) but the account isn't finished yet: only the join screen.
  if (session && !me && path !== '/join') return <Redirect href="/join" />;
  return <Slot />;
}
