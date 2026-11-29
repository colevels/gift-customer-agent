// Lists queued messages that still need a draft, downloading their images locally.
// Usage: npm run pending
import { mkdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { DATA_DIR, loadQueue } from './queue.js';

const items = (await loadQueue()).filter((i) => i.status === 'pending');
if (items.length === 0) {
  console.log('NO_PENDING');
  process.exit(0);
}

const imgDir = join(DATA_DIR, 'images');
await mkdir(imgDir, { recursive: true });

for (const item of items) {
  const local = [];
  for (const [n, img] of item.images.entries()) {
    const file = join(imgDir, `${item.messageId}-${n}${extname(img.name) || '.png'}`);
    try {
      const res = await fetch(img.url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await writeFile(file, Buffer.from(await res.arrayBuffer()));
      local.push(file);
    } catch (err) {
      local.push(`(download failed: ${err.message})`);
    }
  }
  console.log(JSON.stringify({ ...item, images: local }, null, 2));
}
