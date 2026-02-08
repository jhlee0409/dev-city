import { redirect } from 'next/navigation';
import { OWNER_USERNAME } from '@/lib/utils/constants';

export default function LandingPage() {
  redirect(`/city/${OWNER_USERNAME}`);
}
