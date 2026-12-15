import { randomBytes } from 'crypto';
import { createReadStream } from 'fs';
import { mkdir, open, readdir, rename, rm, stat, unlink } from 'fs/promises';
import path from 'path';
import { Readable } from 'stream';

// Server-only: files live in folders on this machine, outside the app, so deploying never touches them.
//   $STORAGE_DIR/public   site images, served at /uploads/<name>
//   $STORAGE_DIR/private  applicants' documents, only ever streamed to signed-in admins

const root = () => {
  const dir = process.env.STORAGE_DIR;
  return dir && path.isAbsolute(dir) ? dir : null;
};

export const isStorageReady = () => !!root();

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

export const readPrivateFile = (pathname: string) => read(privateFile(pathname));

/** The size and first bytes of a stored document, or null when there is none. */
export async function inspectPrivateFile(pathname: string) {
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

/** Removes every document of one submission. */
export async function deletePrivateFolder(uploadId: string) {
  const dir = root();
  if (!dir || !/^[0-9a-f-]{36}$/.test(uploadId)) throw new Error('File storage is not configured');
  const folder = path.join(dir, 'private', 'recruitment', uploadId);
  for (const name of await readdir(folder).catch(() => [] as string[])) await unlink(path.join(folder, name));
  await rm(folder, { recursive: true, force: true });
}
