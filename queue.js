import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), 'data');
const QUEUE_FILE = join(DATA_DIR, 'queue.json');

export async function loadQueue() {
  try {
    return JSON.parse(await readFile(QUEUE_FILE, 'utf8'));
  } catch {
    return [];
  }
}

export async function saveQueue(items) {
  await mkdir(DATA_DIR, { recursive: true });
  const tmp = `${QUEUE_FILE}.tmp`;
  await writeFile(tmp, JSON.stringify(items, null, 2));
  await rename(tmp, QUEUE_FILE);
}

let chain = Promise.resolve();
export function addPending(item) {
  chain = chain.then(async () => {
    const items = await loadQueue();
    if (items.some((i) => i.messageId === item.messageId)) return;
    items.push({ ...item, status: 'pending' });
    await saveQueue(items);
  });
  return chain;
}
