import { randomBytes } from 'crypto';
import { createReadStream } from 'fs';
import { mkdir, open, readdir, rename, rm, stat, unlink } from 'fs/promises';
import path from 'path';
import { Readable } from 'stream';
import { del, get, head, list, put } from '@vercel/blob';

// Server-only. Production (the institute server) sets STORAGE_DIR and keeps files in folders outside
// the app, so deploying never touches them. The test site on Vercel has no STORAGE_DIR and uses Blob.
//   $STORAGE_DIR/public   site images, served at /uploads/<name>
//   $STORAGE_DIR/private  applicants' documents, only ever streamed to signed-in admins

const root = () => {
  const dir = process.env.STORAGE_DIR;
  return dir && path.isAbsolute(dir) ? dir : null;
};

export const usesLocalFiles = () => !!root();

/** The private Blob store. There is deliberately no fallback to BLOB_STORE_ID: that store is public. */
export const getPrivateStoreId = () => process.env.RECRUITMENT_BLOB_STORE_ID || null;

const EXTENSIONS: Record<string, string> = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };

/** Streams a stored document. Its storage address is never exposed. Returns null when it is missing. */
export async function privateFileResponse(file: { pathname: string; contentType: string }, downloadName: string) {
  const stored = await readPrivateFile(file.pathname);
  if (!stored) return null;
  return new Response(stored.stream, {
    headers: {
      'Content-Type': file.contentType,
      'Content-Disposition': `inline; filename="${downloadName}.${EXTENSIONS[file.contentType] ?? 'bin'}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}

/** Whether applicants' documents can be stored. */
export const isStorageReady = () => usesLocalFiles() || !!getPrivateStoreId();

const PUBLIC_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const PRIVATE_PATH = /^recruitment\/[0-9a-f-]{36}\/[a-z0-9_]+-[A-Za-z0-9]+$/;

const publicFile = (name: string) => {
  const dir = root();
  return dir && PUBLIC_NAME.test(name) ? path.join(dir, 'public', name) : null;
};

const privateFile = (pathname: string) => {
  const dir = root();
  return dir && PRIVATE_PATH.test(pathname) ? path.join(dir, 'private', pathname) : null;
};

export class FileTooLargeError extends Error {}

/** Writes to a temporary name first, so a broken upload never looks like a finished file. */
async function save(target: string, body: ReadableStream<Uint8Array>, maxBytes: number) {
  await mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
  const temporary = `${target}.part`;
  const file = await open(temporary, 'wx', 0o600);
  try {
    let size = 0;
    for await (const chunk of body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.length;
      if (size > maxBytes) throw new FileTooLargeError();
      await file.writeFile(chunk);
    }
    await file.sync();
    await file.close();
    await rename(temporary, target);
  } catch (error) {
    await file.close().catch(() => {});
    await rm(temporary, { force: true });
    throw error;
  }
}

async function read(file: string | null) {
  if (!file) return null;
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return null;
  return { size: info.size, stream: Readable.toWeb(createReadStream(file)) as ReadableStream<Uint8Array> };
}

export async function savePublicFile(name: string, body: ReadableStream<Uint8Array>, maxBytes: number) {
  if (!usesLocalFiles()) return (await put(`avatars/${name}`, body, { access: 'public' })).url;
  const file = publicFile(name);
  if (!file) throw new Error('File storage is not configured');
  await save(file, body, maxBytes);
  return `/uploads/${name}`;
}

export const readPublicFile = (name: string) => read(publicFile(name));

/** Stores an applicant's document under `prefix` plus a random ending, and returns its path. */
export async function savePrivateFile(prefix: string, body: ReadableStream<Uint8Array>, maxBytes: number) {
  const pathname = `${prefix}-${randomBytes(16).toString('hex')}`;
  const file = privateFile(pathname);
  if (!file) throw new Error('File storage is not configured');
  await save(file, body, maxBytes);
  return pathname;
}

export async function readPrivateFile(pathname: string): Promise<{ stream: ReadableStream<Uint8Array> } | null> {
  if (usesLocalFiles()) return read(privateFile(pathname));
  const storeId = getPrivateStoreId();
  const blob = storeId && (await get(pathname, { access: 'private', storeId, useCache: false }));
  return blob && blob.stream ? { stream: blob.stream } : null;
}

async function inspectBlob(pathname: string) {
  const storeId = getPrivateStoreId();
  const info = storeId && (await head(pathname, { storeId }).catch(() => null));
  const blob = info && (await readPrivateFile(pathname));
  if (!info || !blob) return null;
  const reader = blob.stream.getReader();
  const start: number[] = [];
  while (start.length < 4) {
    const { done, value } = await reader.read();
    if (done) break;
    start.push(...value.subarray(0, 8));
  }
  await reader.cancel().catch(() => {});
  return { size: info.size, start: new Uint8Array(start) };
}

/** The size and first bytes of a stored document, or null when there is none. */
export async function inspectPrivateFile(pathname: string) {
  if (!usesLocalFiles()) return inspectBlob(pathname);
  const target = privateFile(pathname);
  const file = target && (await open(target, 'r').catch(() => null));
  if (!file) return null;
  try {
    const { size } = await file.stat();
    const { buffer, bytesRead } = await file.read(Buffer.alloc(8), 0, 8, 0);
    return { size, start: new Uint8Array(buffer.subarray(0, bytesRead)) };
  } finally {
    await file.close();
  }
}

/** Removes one document, such as one the applicant replaced. */
export async function deletePrivateFile(pathname: string) {
  if (usesLocalFiles()) {
    const file = privateFile(pathname);
    if (file) await rm(file, { force: true });
    return;
  }
  const storeId = getPrivateStoreId();
  if (storeId) await del(pathname, { storeId });
}

/** Removes every document of one submission. */
export async function deletePrivateFolder(uploadId: string) {
  const storeId = getPrivateStoreId();
  if (!usesLocalFiles() && storeId) {
    const { blobs } = await list({ prefix: `recruitment/${uploadId}/`, storeId });
    if (blobs.length) await del(blobs.map((blob) => blob.pathname), { storeId });
    return;
  }
  const dir = root();
  if (!dir || !/^[0-9a-f-]{36}$/.test(uploadId)) throw new Error('File storage is not configured');
  const folder = path.join(dir, 'private', 'recruitment', uploadId);
  for (const name of await readdir(folder).catch(() => [] as string[])) await unlink(path.join(folder, name));
  await rm(folder, { recursive: true, force: true });
}
