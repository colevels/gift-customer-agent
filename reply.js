// Posts a draft into the thread of a queued message and marks it done.
// Usage: npm run reply -- <messageId> <draftFile>
import { readFile } from 'node:fs/promises';
import { loadQueue, saveQueue } from './queue.js';

const [messageId, draftFile] = process.argv.slice(2);
if (!messageId || !draftFile) {
  console.error('Usage: npm run reply -- <messageId> <draftFile>');
  process.exit(1);
}

const items = await loadQueue();
const item = items.find((i) => i.messageId === messageId);
if (!item) {
  console.error(`No queued message ${messageId}`);
  process.exit(1);
}

const text = (await readFile(draftFile, 'utf8')).trim();
const chunks = [];
let rest = text;
while (rest.length > 0) {
  let cut = rest.length <= 1900 ? rest.length : rest.lastIndexOf('\n', 1900);
  if (cut <= 0) cut = 1900;
  chunks.push(rest.slice(0, cut));
  rest = rest.slice(cut).trimStart();
}

for (const [i, content] of chunks.entries()) {
  const body = { content };
  if (item.replyTo && i === 0) body.message_reference = { message_id: item.replyTo, fail_if_not_exists: false };
  const res = await fetch(`https://discord.com/api/v10/channels/${item.threadId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bot ${process.env.DISCORD_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error(`Discord error ${res.status}: ${await res.text()}`);
    process.exit(1);
  }
}

item.status = 'done';
item.repliedAt = new Date().toISOString();
await saveQueue(items);
console.log(`Posted ${chunks.length} message(s) to thread ${item.threadId}`);
