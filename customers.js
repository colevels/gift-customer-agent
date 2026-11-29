// Lists customer posts in the forum so a new screenshot can be matched to an existing customer.
// Usage: npm run customers
import { listForumPosts } from './discord-api.js';

const posts = await listForumPosts();
if (posts.length === 0) console.log('NO_CUSTOMERS');
for (const p of posts) console.log(`${p.name}\t${p.id}${p.thread_metadata?.archived ? '\t(archived)' : ''}`);
