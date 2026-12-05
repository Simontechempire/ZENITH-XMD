const { runtime } = require('../lib/functions');
const { fancy } = require('../lib/fancy');
const Reply = require('../lib/reply');
const settings = require('../settings');

module.exports = [
{
name: "ping",
alias: ["p", "speed", "latency", "pong"],
category: "general",
desc: "Check bot speed and system stats",
async execute(m, { sock, from }) {
  // 1. React immediately
  await Reply.react(sock, from, m, "⚡");

  const start = Date.now();
  const loading = await Reply.text(sock, from, m, `⚡ ${fancy('Pinging')} ${fancy(settings.botName)}...`);

  const latency = Date.now() - start;
  const uptime = runtime(process.uptime());
  const ram = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
  const totalRam = (process.memoryUsage().heapTotal / 1024 / 1024).toFixed(2);

  let speedStatus = fancy('Excellent');
  if (latency > 100) speedStatus = fancy('Good');
  if (latency > 300) speedStatus = fancy('Average');
  if (latency > 600) speedStatus = fancy('Slow');

  const pingText = `╭━━━〘 ⚡ ${fancy('PING')} - ${fancy(settings.botName)} 〙━━━
│
│ 🚀 ${fancy('Speed')}: ${latency}ms [${speedStatus}]
│ ⏱️ ${fancy('Uptime')}: ${uptime}
│ 💾 ${fancy('RAM')}: ${ram}MB / ${totalRam}MB
│ 🖥️ ${fancy('Platform')}: ${process.platform}
│ 📦 ${fancy('Node')}: ${process.version}
│ 🔥 ${fancy('Status')}: ${fancy('Online')}
│ 👑 ${fancy('Owner')}: ${settings.ownerName}
│
╰━━━━━━━━━━━━━━━━━━━━━
> ✦ ${fancy(settings.botName)} • ${fancy('ECLIPSE PRIME')} ✦`;

  try {
    await Reply.edit(sock, from, loading.key, pingText);
  } catch {
    await Reply.text(sock, from, m, pingText);
  }

  // 2. Complete react
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "uptime",
alias: ["runtime", "alive", "botstatus"],
category: "general",
desc: "Show bot uptime and alive status",
async execute(m, { sock, from }) {
  await Reply.react(sock, from, m, "⏱️");

  const up = runtime(process.uptime());
  const ram = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
  const mode = global.db?.settings?.mode || "public";
  const prefix = settings.prefix || ".";

  const text = `╭─〘 🤖 ${fancy(settings.botName)} ${fancy('ALIVE')} 〙─
│
│ ⏱️ ${fancy('Uptime')}: ${up}
│ 💾 ${fancy('RAM Usage')}: ${ram} MB
│ 📡 ${fancy('Mode')}: ${fancy(mode)}
│ 🔗 ${fancy('Prefix')}: [ ${prefix} ]
│ ✅ ${fancy('Status')}: ${fancy('Running')}
│
╰─
> ✦ ${fancy(settings.botName)} • ${fancy('ECLIPSE PRIME')} ✦`;

  await Reply.text(sock, from, m, text);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "speedtest",
alias: ["testspeed"],
category: "general",
desc: "Measure real processing speed without spamming",
async execute(m, { sock, from }) {
  await Reply.react(sock, from, m, "🚀");

  const results = [];
  for (let i = 0; i < 3; i++) {
    const s = Date.now();
    let x = 0;
    for (let j = 0; j < 50000; j++) x += j * 2;
    results.push(Date.now() - s);
  }

  const avg = (results.reduce((a, b) => a + b, 0) / results.length).toFixed(0);
  const status = avg < 50 ? fancy('Excellent') : avg < 150 ? fancy('Good') : fancy('Average');

  const text = `╭━━━〘 ⚡ ${fancy('SPEED TEST')} 〙━━━
│
│ ${fancy('Test 1')}: ${results[0]}ms
│ ${fancy('Test 2')}: ${results[1]}ms
│ ${fancy('Test 3')}: ${results[2]}ms
│
│ ${fancy('Average')}: ${avg}ms
│ ${fancy('Status')}: ${status}
│
╰━━━━━━━━━━━━━━━━━━━━━
> ✦ ${fancy(settings.botName)} • ${fancy('ECLIPSE PRIME')} ✦`;

  await Reply.text(sock, from, m, text);
  await Reply.react(sock, from, m, "✅");
}
}
];
