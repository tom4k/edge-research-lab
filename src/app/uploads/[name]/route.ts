import { readPublicFile } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  avif: 'image/avif'
};

/** Serves site images uploaded through the CMS. */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const type = TYPES[name.split('.').pop()?.toLowerCase() ?? ''];
  const file = type ? await readPublicFile(name) : null;
  if (!file) return new Response('Not found', { status: 404 });

  return new Response(file.stream, {
    headers: {
      'Content-Type': type,
      'Content-Length': String(file.size),
      // Every upload gets a new name, so a stored image never changes.
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}
