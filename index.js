import { Client, Events, GatewayIntentBits, Partials } from 'discord.js';
import { addPending } from './queue.js';

const { DISCORD_TOKEN, PREFIX = '!', WATCH_USERS = '' } = process.env;
if (!DISCORD_TOKEN) {
  console.error('Missing DISCORD_TOKEN in .env');
  process.exit(1);
}
const watched = new Set(WATCH_USERS.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent, // must also be enabled in the Developer Portal
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel], // needed to receive DMs
});

client.once(Events.ClientReady, (c) => {
  console.log(`Logged in as ${c.user.tag}, watching: ${[...watched].join(', ')}`);
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;

  const where = !message.guild
    ? 'DM'
    : message.channel.isThread()
      ? `#${message.channel.parent?.name} > ${message.channel.name} (thread ${message.channel.id})`
      : `#${message.channel.name}`;
  console.log(`[${where}] ${message.author.tag}: ${message.content}`);

  if (message.content.startsWith(PREFIX)) return handleCommand(message);

  // MENTION: someone tags the bot -> ack and queue so Claude answers in the channel
  if (message.mentions.users.has(client.user.id)) {
    const images = message.attachments
      .filter((a) => a.contentType?.startsWith('image/'))
      .map((a) => ({ url: a.url, name: a.name }));
    const recent = await message.channel.messages.fetch({ limit: 10, before: message.id });
    const context = [...recent.values()]
      .reverse()
      .map((m) => `${m.author.username}: ${m.content || (m.attachments.size ? '(image)' : '')}`);
    try {
      await message.reply('รับทราบครับ กำลังคิดคำตอบ... ⏳');
      await addPending({
        kind: 'mention',
        messageId: message.id,
        threadId: message.channel.id,
        replyTo: message.id,
        author: message.author.username,
        content: message.content.replace(/<@!?\d+>/g, '').trim(),
        context,
        images,
        createdAt: message.createdAt.toISOString(),
      });
    } catch (err) {
      console.error('mention handling failed:', err.message);
    }
    return;
  }

  // WATCH: a watched user (Gift) sends text or images -> ack in a thread and queue for drafting
  if (message.guild && watched.has(message.author.username.toLowerCase())) {
    const images = message.attachments
      .filter((a) => a.contentType?.startsWith('image/'))
      .map((a) => ({ url: a.url, name: a.name }));
    if (!message.content.trim() && images.length === 0) return;

    try {
      let thread = message.channel.isThread() ? message.channel : message.thread;
      if (!thread) {
        const title = message.content.trim().slice(0, 50) || 'ภาพจากลูกค้า';
        thread = await message.startThread({ name: `ร่างคำตอบ: ${title}` });
      }
      await thread.send('รับทราบครับ');
      await thread.send('กำลังร่างคำตอบ... ⏳');
      await addPending({
        messageId: message.id,
        threadId: thread.id,
        author: message.author.username,
        content: message.content,
        images,
        createdAt: message.createdAt.toISOString(),
      });
    } catch (err) {
      console.error('watch handling failed:', err.message);
    }
  }
});

async function handleCommand(message) {
  const [command = '', ...args] = message.content.slice(PREFIX.length).trim().split(/\s+/);

  switch (command.toLowerCase()) {
    case 'ping':
      await message.reply('Pong!');
      break;

    case 'echo':
      await message.reply(args.join(' ') || 'Nothing to echo.');
      break;

    // e.g. !send 123456789012345678 hello
    case 'send': {
      const [channelId, ...text] = args;
      if (!channelId || text.length === 0) {
        await message.reply(`Usage: ${PREFIX}send <channelId> <message>`);
        break;
      }
      const ok = await sendMessage(channelId, text.join(' '));
      await message.reply(ok ? 'Sent.' : "Couldn't send to that channel.");
      break;
    }

    // e.g. !thread Help with order
    case 'thread': {
      if (!message.guild || message.channel.isThread()) {
        await message.reply('Use this in a server channel, not inside a thread or DM.');
        break;
      }
      const thread = await message.startThread({ name: args.join(' ') || `Chat with ${message.author.username}` });
      await thread.send(`Hi ${message.author}, ask away here.`);
      break;
    }

    case 'history': {
      const limit = Math.min(Number(args[0]) || 5, 50);
      const msgs = await message.channel.messages.fetch({ limit: limit + 1 });
      const lines = [...msgs.values()]
        .filter((m) => m.id !== message.id)
        .reverse()
        .map((m) => `**${m.author.username}**: ${m.content || '(no text)'}`);
      await message.reply(lines.join('\n').slice(0, 2000) || 'No messages.');
      break;
    }
  }
}

export async function sendMessage(channelId, content) {
  try {
    const channel = await client.channels.fetch(channelId);
    if (!channel?.isTextBased()) return false;
    await channel.send(content);
    return true;
  } catch (err) {
    console.error('sendMessage failed:', err.message);
    return false;
  }
}

client.login(DISCORD_TOKEN);
