# gift-customer-agent

บอท Discord ช่วยธุรกิจรถเช่าพร้อมคนขับ (包车) ตอบลูกค้าคนจีน

แอดมินส่งแคปแชทหรือข้อความลง Discord บอทจะเปิด thread แล้วตอบรับเรื่องทันที จากนั้น Claude จะอ่านแคปแชทแล้วโพสต์ร่างคำตอบลงใน thread ดังนี้

- `📝 ร่างคำตอบ`
- สรุปเป็นภาษาไทยว่าลูกค้าถามอะไร
- คำตอบภาษาจีนตัวย่อแบบสุภาพ
- คำแปลไทยกำกับทีละบรรทัด

คนต้องตรวจร่างแล้วส่งให้ลูกค้าเองทุกครั้ง บอทไม่ติดต่อลูกค้าโดยตรง

คนในทีมแท็ก `@customer-agent` ถามคำถามได้ด้วย บอทจะตอบกลับ

โปรเจกต์นี้เป็น POC (proof of concept) การร่างคำตอบใช้ [Claude Code](https://claude.com/claude-code) รัน `/loop` เช็กคิวในเครื่องทุก 2 นาที ไม่ได้เรียก API ของโมเดล

## วิธีติดตั้ง

> **Gift อ่านตรงนี้:** เปิด [HANDOFF.md](HANDOFF.md) แล้วก๊อป prompt ไปวางใน Claude Code จะมีคนพาทำทีละขั้นจนใช้งานได้ ไม่ต้องทำตามขั้นตอนด้านล่างเอง

1. สร้างแอปที่ https://discord.com/developers/applications
2. ไปที่แท็บ **Bot** แล้วก๊อป token และเปิด **Message Content Intent**
3. เชิญบอทเข้าเซิร์ฟเวอร์ ใช้ scope `bot` และให้สิทธิ์ตามนี้
   - View Channels
   - Send Messages
   - Read Message History
   - Create Public Threads
   - Send Messages in Threads
4. ติดตั้งและตั้งค่า

```sh
npm install
cp .env.example .env   # ใส่ DISCORD_TOKEN และ WATCH_USERS
npm start
```

5. เปิดโฟลเดอร์นี้ใน Claude Code แล้วสั่ง `/loop 2m` ให้รัน `npm run -s pending` ร่างคำตอบ แล้วโพสต์แต่ละอันด้วย `npm run -s reply -- <messageId> <file>` ขั้นตอนทั้งหมดอยู่ใน `CLAUDE.md`

## ไฟล์ในโปรเจกต์

| ไฟล์ | หน้าที่ |
| --- | --- |
| `index.js` | ตัวบอท เฝ้าผู้ใช้ใน `WATCH_USERS` เปิด thread ตอบรับเรื่อง รับการแท็ก และมีคำสั่ง `!ping` `!echo` `!send` `!thread` `!history` |
| `queue.js` | คิวงาน เก็บไว้ที่ `data/queue.json` |
| `pending.js` | แสดงงานที่รอร่างคำตอบ และดาวน์โหลดภาพมาไว้ในเครื่อง |
| `reply.js` | โพสต์ร่างคำตอบลง thread แล้ว mark งานว่าเสร็จ |

## License

MIT
