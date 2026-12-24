import { getSettings } from '@/lib/data';
import { shareImage } from '@/lib/og';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { handle } = await getSettings();
  return shareImage(handle, 'Bug bounty hunter');
}
