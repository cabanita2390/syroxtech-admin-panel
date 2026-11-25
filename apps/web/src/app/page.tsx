import { redirect } from 'next/navigation';
import { HOME_ROUTE } from '@/config/navigation';

export default function Home() {
  redirect(HOME_ROUTE);
}
