// Minimal Discord REST helpers for the CLI scripts (the bot itself uses discord.js).
import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

const BASE = 'https://discord.com/api/v10';
const auth = () => ({ Authorization: `Bot ${process.env.DISCORD_TOKEN}` });

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...auth(), ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json();
  if (!res.ok) throw new Error(`Discord ${method} ${path} -> ${res.status}: ${JSON.stringify(data)}`);
  return data;
}

// Sends JSON plus local files as attachments. `path` is a channel messages URL or a forum threads URL.
export async function apiWithFiles(path, payload, files) {
  const form = new FormData();
  form.append('payload_json', JSON.stringify(payload));
  for (const [i, file] of files.entries()) {
    form.append(`files[${i}]`, new Blob([await readFile(file)]), basename(file));
  }
  const res = await fetch(BASE + path, { method: 'POST', headers: auth(), body: form });
  const data = await res.json();
  if (!res.ok) throw new Error(`Discord POST ${path} -> ${res.status}: ${JSON.stringify(data)}`);
  return data;
}

export function forumId() {
  const id = process.env.FORUM_CHANNEL;
  if (!id) throw new Error('Set FORUM_CHANNEL in .env to the customer forum channel id');
  return id;
}

// All posts in the forum, open and archived.
export async function listForumPosts() {
  const forum = await api(`/channels/${forumId()}`);
  const active = await api(`/guilds/${forum.guild_id}/threads/active`);
  const archived = await api(`/channels/${forum.id}/threads/archived/public?limit=100`);
  return [...active.threads.filter((t) => t.parent_id === forum.id), ...archived.threads];
}

export const normalizeName = (s) => s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
