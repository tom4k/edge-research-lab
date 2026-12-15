import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/requireAdmin';
import { savePublicFile } from '@/lib/storage';

// SVG is left out on purpose: it can carry scripts.
const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif'
};
const MAX_BYTES = 4 * 1024 * 1024;

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const { response: denied } = await requireAdmin(request);
  if (denied) return denied;

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const extension = ALLOWED_TYPES[file.type];
    if (!extension) {
      return NextResponse.json({ error: 'Use a JPG, PNG, WebP, GIF or AVIF image' }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Image must be 4 MB or smaller' }, { status: 400 });
    }

    const baseName =
      (file.name || 'image')
        .replace(/\.[^.]*$/, '')
        .replace(/\s+/g, '-')
        .replace(/[^a-zA-Z0-9-]/g, '') || 'image';
    const filename = `${Date.now()}-${baseName}${extension}`;

    const url = await savePublicFile(filename, file.stream(), MAX_BYTES);
    return NextResponse.json({ success: true, url });
  } catch (error: any) {
    console.error('Image Upload error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to upload image' },
      { status: 500 }
    );
  }
}
