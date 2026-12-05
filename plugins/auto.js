// ZENITH-XMD • ECLIPSE PRIME • REAL AUTO - No fake toggles, no spam, no pidgin
const axios = require('axios');
const settings = require('../settings');
const { fancy } = require('../lib/fancy');
const Reply = require('../lib/reply');
const { askGroq } = require('../lib/groq');
const { downloadContentFromMessage, downloadMediaMessage } = require('@whiskeysockets/baileys');
const pino = require('pino');

function getDB() {
  global.db = global.db || {};
  global.db.settings = global.db.settings || {};
  global.db.groups = global.db.groups || {};
  global.db.xp = global.db.xp || {};
  global.db.newDM = global.db.newDM || {};
  global.db.autoreplyText = global.db.autoreplyText || `Hello, I am ${settings.botName}. Type .menu to see commands.`;
  return global.db;
}
function save() { try { if (typeof global.saveDB === 'function') global.saveDB(); } catch {} }

function isOwnerCheck(m) {
  if (m.isOwner) return true;
  if (m.sessionOwner && m.sender.split('@')[0] === String(m.sessionOwner)) return true;
  const ownerNums = [settings.ownerNumber, ...(settings.owner || []), ...(global.db?.sudo || [])].filter(Boolean);
  return ownerNums.some(n => m.sender?.startsWith(String(n)));
}

async function checkOwner(m, sock, from) {
  if (!isOwnerCheck(m)) {
    await Reply.react(sock, from, m, "❌");
    await Reply.error(sock, from, m, fancy('Owner only.'));
    return false;
  }
  return true;
}
function checkAdmin(m, sock, from) {
  if (!m.isGroup) { Reply.error(sock, from, m, fancy('Group only.')); return false; }
  if (!m.isGroupAdmin && !m.isOwner) { Reply.error(sock, from, m, fancy('Only group admin can use this.')); return false; }
  return true;
}

// REAL TOGGLE - no guessing, no flip if no arg
async function realAutoToggle(m, sock, from, args, key, label, opts = {}) {
  if (opts.admin) { if (!checkAdmin(m, sock, from)) return; }
  else { if (!await checkOwner(m, sock, from)) return; }

  const arg = String(args[0] || '').toLowerCase();
  const db = getDB();

  if (arg !== 'on' && arg !== 'off') {
    let current;
    if (opts.group) current = !!db.groups[from]?.[key];
    else current = !!db.settings[key];
    await Reply.react(sock, from, m, "ℹ️");
    return await Reply.info(sock, from, m, `${fancy(label)}: ${current ? fancy('Enabled') : fancy('Disabled')}\n${fancy('Usage')}: .${opts.cmd} on / .${opts.cmd} off`);
  }

  const on = arg === 'on';
  if (opts.group) { db.groups[from] = db.groups[from] || {}; db.groups[from][key] = on; }
  else { db.settings[key] = on; }
  if (opts.global) db.settings[key] = on;
  save();

  await Reply.react(sock, from, m, on ? "✅" : "❌");
  await Reply.text(sock, from, m, `╭━━━〘 🤖 ${fancy(label)} 〙━━━\n│\n│ ${fancy('Status')}: ${on ? `${fancy('Enabled')} ✅` : `${fancy('Disabled')} ❌`}\n│\n╰━━━━━━━━━━━━━━━━━━━━━\n> ✦ ${fancy(settings.botName)} • ${fancy('ECLIPSE PRIME')} ✦`);
  await Reply.react(sock, from, m, "✅");
}

function makeAuto(name, label, key, opts = {}) {
  return {
    name, alias: opts.alias || [], category: "auto",
    async execute(m, { args, from, sock }) {
      await realAutoToggle(m, sock, from, args, key, label, { ...opts, cmd: name });
      // Autobio - apply instantly if enabled
      if (key === 'autobio' && args[0] === 'on' && sock) {
        try { await sock.updateProfileStatus(`${settings.botName} | ${new Date().toLocaleTimeString()} | .menu`); } catch {}
      }
    }
  };
}

// ONLY REAL AUTOS - fake / spam ones removed
const commands = [
  makeAuto("autostatus", "Auto Status View", "autostatus"),
  makeAuto("autostatusreact", "Auto Status React", "autostatusreact"),
  makeAuto("autolike", "Auto Like Status", "autolike"),
  makeAuto("autoread", "Auto Read", "autoread"),
  makeAuto("autoreact", "Auto React", "autoreact"),
  makeAuto("autoreply", "Auto Reply - New DM Only", "autoreply"),
  makeAuto("autoai", "Auto AI - New DM", "autoai"),
  makeAuto("autobio", "Auto Bio", "autobio"),
  makeAuto("autotyping", "Auto Typing", "autotyping"),
  makeAuto("autorecording", "Auto Recording", "autorecording"),
  makeAuto("autopresence", "Auto Presence Online", "autopresence"),
  makeAuto("autosticker", "Auto Sticker - Image to Sticker", "autosticker"),
  makeAuto("autotranslate", "Auto Translate", "autotranslate"),
  makeAuto("autovv", "Auto ViewOnce Reveal", "autovv"),
  makeAuto("autodl", "Auto Download Status", "autodl", { alias: ["autodownload"] }),
  makeAuto("autolevel", "Auto Level Ranking", "autolevel", { alias: ["autorank"] }),
  makeAuto("autowelcome", "Auto Welcome", "welcome", { admin: true, group: true }),
  makeAuto("autogoodbye", "Auto Goodbye", "goodbye", { admin: true, group: true }),
  makeAuto("autogreet", "Auto Greet", "autogreet", { admin: true, group: true, global: true }),

  {
    name: "autolist", category: "auto", alias: ["autostatuslist"],
    async execute(m, { sock, from }) {
      if (!await checkOwner(m, sock, from)) return;
      const s = getDB().settings;
      const realKeys = ["autostatus", "autostatusreact", "autolike", "autoread", "autoreact", "autoreply", "autoai", "autobio", "autotyping", "autorecording", "autopresence", "autosticker", "autotranslate", "autovv", "autodl", "autolevel", "autogreet"];
      const list = realKeys.map(k => `│ ${s[k] ? '✅' : '❌'} ${fancy(k)}: ${s[k] ? fancy('Enabled') : fancy('Disabled')}`).join('\n');
      await Reply.text(sock, from, m, `╭━━━〘 🤖 ${fancy('AUTO LIST')} 〙━━━\n│\n${list}\n│\n╰━━━━━━━━━━━━━━━━━━━━━\n> ✦ ${fancy(settings.botName)} • ${fancy('ECLIPSE PRIME')} ✦`);
      await Reply.react(sock, from, m, "✅");
    }
  },
  {
    name: "setautoreply", category: "auto",
    async execute(m, { sock, from, args }) {
      if (!await checkOwner(m, sock, from)) return;
      if (!args.length) return await Reply.info(sock, from, m, `${fancy('Usage')}: .setautoreply <text>\n${fancy('Current')}: ${getDB().autoreplyText}`);
      getDB().autoreplyText = args.join(' '); save();
      await Reply.success(sock, from, m, `${fancy('Auto Reply set to')}:\n${getDB().autoreplyText}`);
      await Reply.react(sock, from, m, "✅");
    }
  },
  {
    name: "level", category: "auto", alias: ["rank", "mylevel"],
    async execute(m, { sock, from }) {
      const db = getDB(); const xp = db.xp[from]?.[m.sender] || { xp: 0, level: 1, msgs: 0 };
      await Reply.text(sock, from, m, `🏆 ${fancy('LEVEL')}\n@${m.sender.split('@')[0]}\n${fancy('Level')}: ${xp.level}\n${fancy('XP')}: ${xp.xp}\n${fancy('Messages')}: ${xp.msgs}`);
      await Reply.react(sock, from, m, "🏆");
    }
  },
  {
    name: "leaderboard", category: "auto", alias: ["top"],
    async execute(m, { sock, from }) {
      const db = getDB(); const all = Object.entries(db.xp[from] || {}).sort((a, b) => b[1].xp - a[1].xp).slice(0, 10);
      if (!all.length) return await Reply.info(sock, from, m, fancy('No XP yet. Chat to earn XP.'));
      await Reply.text(sock, from, m, `🏆 ${fancy('LEADERBOARD')}\n\n${all.map(([id, d], i) => `${i + 1}. @${id.split('@')[0]} - ${fancy('Level')} ${d.level} | ${d.xp} XP`).join('\n')}`);
      await Reply.react(sock, from, m, "🏆");
    }
  },
];

// ===== REAL HANDLER =====
async function onMessage(m, { sock, from, sender, body, isGroup }) {
  if (!sock || !m) return null;
  const S = getDB().settings;
  const prefix = S.prefix || settings.prefix || '.';
  const text = body || m.body || "";

  // 1. Auto Read
  if (S.autoread) await sock.readMessages([m.key]).catch(() => {});

  // 2. Typing / Recording / Presence - only one at a time, no spam
  if (!m.key.fromMe) {
    if (S.autotyping) await sock.sendPresenceUpdate('composing', from).catch(() => {});
    else if (S.autorecording) await sock.sendPresenceUpdate('recording', from).catch(() => {});
    if (S.autopresence) await sock.sendPresenceUpdate('available', from).catch(() => {});
  }

  // 3. Auto React - real, one react
  if (S.autoreact && !m.key.fromMe) {
    const emojis = ['❤️', '🔥', '😂', '😍', '👍', '💯'];
    await sock.sendMessage(from, { react: { text: emojis[Math.floor(Math.random() * emojis.length)], key: m.key } }).catch(() => {});
  }

  // 4. Auto Level - real XP
  if (S.autolevel && isGroup && !m.key.fromMe) {
    global.db.xp[from] = global.db.xp[from] || {};
    const u = global.db.xp[from][sender] || { xp: 0, level: 1, msgs: 0 };
    u.xp += 5; u.msgs += 1;
    if (u.xp >= u.level * 100) {
      u.level += 1; u.xp = 0;
      await sock.sendMessage(from, { text: `🎉 ${fancy('LEVEL UP')}\n@${sender.split('@')[0]} ${fancy('reached Level')} ${u.level} 🏆`, mentions: [sender] }).catch(() => {});
    }
    global.db.xp[from][sender] = u;
  }

  // 5. Auto Sticker - real conversion
  if (S.autosticker && !m.key.fromMe) {
    try {
      const media = m.message.imageMessage || m.message.videoMessage;
      if (media) {
        const stream = await downloadContentFromMessage(media, media.mimetype?.includes('video') ? 'video' : 'image');
        let buf = Buffer.from([]); for await (const c of stream) buf = Buffer.concat([buf, c]);
        await sock.sendMessage(from, { sticker: buf }, { quoted: m }).catch(() => {});
      }
    } catch {}
  }

  // 6. Auto Translate - real Google Translate
  if (S.autotranslate && text && !text.startsWith(prefix) && !m.key.fromMe) {
    try {
      const r = await axios.get(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(text)}`, { timeout: 5000 });
      const tr = r.data[0].map(x => x[0]).join('');
      if (tr && tr.toLowerCase() !== text.toLowerCase()) await sock.sendMessage(from, { text: `🌍 ${fancy('Translate')}: ${tr}` }, { quoted: m }).catch(() => {});
    } catch {}
  }

  // 7. Auto Reply - NEW DM ONLY, once per user
  if (S.autoreply && !isGroup && !m.key.fromMe && text) {
    global.db.newDM = global.db.newDM || {};
    if (!global.db.newDM[sender]) {
      global.db.newDM[sender] = true; save();
      await sock.sendMessage(from, { text: getDB().autoreplyText }, { quoted: m }).catch(() => {});
    }
  }

  // 8. Auto AI - NEW DM, real Groq, once per user to avoid spam loop
  if (S.autoai && !isGroup && !m.key.fromMe && text && !text.startsWith(prefix)) {
    global.db.newDM = global.db.newDM || {};
    if (!global.db.newDM[sender + '_ai']) {
      global.db.newDM[sender + '_ai'] = true; save();
      try {
        const answer = await askGroq(text, 'You are ZENITH-XMD AI. Answer clearly in clean English.');
        await sock.sendMessage(from, { text: answer }, { quoted: m }).catch(() => {});
      } catch { await sock.sendMessage(from, { text: `Hello, I am ${settings.botName}. Type .menu to see commands.` }, { quoted: m }).catch(() => {}); }
    }
  }

  // 9. Auto ViewOnce - real, handled also in connection.js - keep one copy here for DM
  if (S.autovv && !isGroup && (m.message.viewOnceMessage || m.message.viewOnceMessageV2 || m.message.viewOnceMessageV2Extension)) {
    try {
      const buf = await downloadMediaMessage(m, 'buffer', {}, { logger: pino({ level: "silent" }), reuploadRequest: sock.updateMediaMessage }).catch(() => null);
      if (buf) {
        const q = m.message.viewOnceMessage || m.message.viewOnceMessageV2 || m.message.viewOnceMessageV2Extension;
        const inner = q?.message || q;
        if (inner?.imageMessage) await sock.sendMessage(from, { image: buf, caption: '👁️ AUTO VV' }, { quoted: m }).catch(() => {});
        else if (inner?.videoMessage) await sock.sendMessage(from, { video: buf, caption: '👁️ AUTO VV' }, { quoted: m }).catch(() => {});
        else if (inner?.audioMessage) await sock.sendMessage(from, { audio: buf, mimetype: 'audio/mp4', ptt: true }, { quoted: m }).catch(() => {});
      }
    } catch {}
  }

  return null;
}

async function onStatus(sock, m) {
  const S = getDB().settings;
  if (S.autostatus) await sock.readMessages([m.key]).catch(() => {});
  if (S.autolike) await sock.sendMessage('status@broadcast', { react: { text: '❤️', key: m.key } }).catch(() => {});
  if (S.autostatusreact) {
    const e = ['❤️', '🔥', '😂', '😍', '👍'];
    await sock.sendMessage('status@broadcast', { react: { text: e[Math.floor(Math.random() * e.length)], key: m.key } }).catch(() => {});
  }
  if (S.autodl) {
    try {
      const msg = m.message?.imageMessage || m.message?.videoMessage;
      if (msg) {
        const stream = await downloadContentFromMessage(msg, msg.mimetype?.includes('video') ? 'video' : 'image');
        let buf = Buffer.from([]); for await (const c of stream) buf = Buffer.concat([buf, c]);
        const owner = (settings.ownerNumber || '2348071569915') + '@s.whatsapp.net';
        if (msg.mimetype?.includes('video')) await sock.sendMessage(owner, { video: buf, caption: `📥 ${fancy('Status Download from')} @${(m.key.participant || '').split('@')[0]}` }).catch(() => {});
        else await sock.sendMessage(owner, { image: buf, caption: `📥 ${fancy('Status Download from')} @${(m.key.participant || '').split('@')[0]}` }).catch(() => {});
      }
    } catch {}
  }
}

async function onGroupUpdate(sock, update, getGroup) {
  const { id, participants, action } = update;
  const g = getGroup ? getGroup(id) : {};
  const S = getDB().settings;
  if (action === 'add' && (g.welcome || S.autogreet)) {
    for (const p of participants) await sock.sendMessage(id, { text: `👋 ${fancy('Welcome')} @${p.split('@')[0]} ${fancy('to the group')}\n${fancy('Type')} .menu`, mentions: [p] }).catch(() => {});
  }
  if (action === 'remove' && (g.goodbye || S.autogreet)) {
    for (const p of participants) await sock.sendMessage(id, { text: `👋 ${fancy('Goodbye')} @${p.split('@')[0]} - ${fancy('You will be missed.')}`, mentions: [p] }).catch(() => {});
  }
}

let _bioTimer = null;
function startTimers(sock) {
  // Only Auto Bio timer remains - no spam greet / post / broadcast timers
  if (!_bioTimer) _bioTimer = setInterval(async () => {
    if (getDB().settings?.autobio) { try { await sock.updateProfileStatus(`${settings.botName} | ${new Date().toLocaleTimeString()} | .menu`); } catch {} }
  }, 60000);
}

module.exports = { commands, onMessage, onStatus, onGroupUpdate, startTimers };
