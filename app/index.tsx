import { Redirect } from 'expo-router';
import { useHome } from '@/state/HomeContext';

export default function Index() {
  const { signedIn } = useHome();
  return <Redirect href={signedIn ? '/spaces' : '/sign-in'} />;
}
