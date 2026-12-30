import { Redirect } from 'expo-router';
import { Moving } from '@/components/moving';
import { useAccount } from '@/lib/account';

export default function Hub() {
  const { isHub } = useAccount();
  if (!isHub) return <Redirect href="/" />;
  return <Moving title="Hub workspace" what="Applications, member reviews, teams, the project bank, pricing and team access are being rebuilt here after the member screens." />;
}
