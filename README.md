# gift-customer-agent

A Discord bot that helps a Thai car-rental business (包车 / chauffeured car hire) answer Chinese-speaking customers.

The operator posts a chat screenshot or a message in Discord. The bot opens a thread and acknowledges it right away. Claude then reads the screenshot and posts a draft reply into the thread:

- `📝 ร่างคำตอบ`
- a Thai summary of what the customer asked
- the reply in polite Simplified Chinese
- a line-by-line Thai translation of that reply

A human always checks the draft and sends it to the customer. The bot never contacts customers.

Team members can also tag `@customer-agent` with a question, and the bot replies.

This is a proof of concept. Drafting is done by [Claude Code](https://claude.com/claude-code) polling a local queue every 2 minutes with `/loop`, not by calling a model API.

## Setup

1. Create an application at https://discord.com/developers/applications.
2. On the **Bot** tab, copy the token and enable **Message Content Intent**.
3. Invite the bot to your server with the `bot` scope and these permissions:
   - View Channels
   - Send Messages
   - Read Message History
   - Create Public Threads
   - Send Messages in Threads
4. Install and configure:

```sh
npm install
cp .env.example .env   # fill in DISCORD_TOKEN and WATCH_USERS
npm start
```

5. In Claude Code, open this folder and start a loop that runs `npm run -s pending`, drafts the replies, and posts each one with `npm run -s reply -- <messageId> <file>`. `CLAUDE.md` has the full workflow.

## Files

| File | Purpose |
| --- | --- |
| `index.js` | The bot. It watches `WATCH_USERS`, opens threads, sends the acknowledgement, handles mentions, and runs `!ping` `!echo` `!send` `!thread` `!history`. |
| `queue.js` | The work queue, stored in `data/queue.json`. |
| `pending.js` | Lists items waiting for a draft and downloads their images. |
| `reply.js` | Posts a draft to its thread and marks the item done. |

## License

MIT
