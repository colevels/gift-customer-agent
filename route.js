// Files a queued message under its customer's forum post (creating the post if needed),
// then points the queue item at that post so `npm run reply` posts the draft there.
// Usage: npm run route -- <messageId> <customer name>
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { api, apiWithFiles, forumId, listForumPosts, normalizeName } from './discord-api.js';
import { DATA_DIR, loadQueue, saveQueue } from './queue.js';

const [messageId, ...nameParts] = process.argv.slice(2);
const customer = nameParts.join(' ').trim();
if (!messageId || !customer) {
  console.error('Usage: npm run route -- <messageId> <customer name>');
  process.exit(1);
}

const items = await loadQueue();
const item = items.find((i) => i.messageId === messageId);
if (!item) {
  console.error(`No queued message ${messageId}`);
  process.exit(1);
}

// Images that pending.js already downloaded for this message.
const imgDir = join(DATA_DIR, 'images');
const files = (await readdir(imgDir).catch(() => []))
  .filter((f) => f.startsWith(`${messageId}-`))
  .sort()
  .map((f) => join(imgDir, f));

const when = new Date(item.createdAt).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });
const text = [`📥 จาก ${item.author} · ${when}`, item.content].filter(Boolean).join('\n').slice(0, 2000);

const existing = (await listForumPosts()).find((p) => normalizeName(p.name) === normalizeName(customer));
let postId;
if (existing) {
  postId = existing.id;
  if (existing.thread_metadata?.archived) {
    await api(`/channels/${postId}`, { method: 'PATCH', body: { archived: false } });
  }
  await apiWithFiles(`/channels/${postId}/messages`, { content: text }, files);
  console.log(`Added to existing post "${existing.name}" (${postId})`);
} else {
  const post = await apiWithFiles(`/channels/${forumId()}/threads`, { name: customer.slice(0, 100), message: { content: text } }, files);
  postId = post.id;
  console.log(`Created new post "${customer}" (${postId})`);
}

// Tell Gift where it went, in the original acknowledgement thread.
const origin = item.originThreadId ?? item.threadId;
if (origin !== postId) {
  await api(`/channels/${origin}/messages`, {
    method: 'POST',
    body: { content: `📁 ลูกค้า **${customer}** ย้ายไปที่ <#${postId}> แล้ว ร่างคำตอบจะอยู่ในโพสต์นั้นครับ` },
  });
}

item.originThreadId = origin;
item.threadId = postId;
item.customer = customer;
await saveQueue(items);
