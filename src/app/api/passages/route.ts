import { listPassages } from '@/lib/data';

/** The sections the question-answering demo searches. Published content only, the same text the pages show. */
export async function GET() {
  return Response.json(await listPassages(), { headers: { 'cache-control': 'public, max-age=300' } });
}
