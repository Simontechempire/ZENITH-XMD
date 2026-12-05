const { fancy } = require('../lib/fancy');
const Reply = require('../lib/reply');
const settings = require('../settings');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const pino = require('pino');

function getDB() {
  global.db = global.db || {};
  global.db.settings = global.db.settings || {};
  global.db.banned = global.db.banned || [];
  global.db.sudo = global.db.sudo || [];
  return global.db;
}
function save() { try { if (typeof global.saveDB === 'function') global.saveDB(); } catch {} }

function isOwner(m) {
  if (m.isOwner) return true;
  if (m.sessionOwner && m.sender.split('@')[0] === String(m.sessionOwner)) return true;
  if (m.sender === settings.ownerNumber + '@s.whatsapp.net') return true;
  if (global.db?.sudo?.includes(m.sender)) return true;
  return false;
}
async function checkOwner(m, sock, from) {
  if (!isOwner(m)) {
    await Reply.react(sock, from, m, "❌");
    await Reply.error(sock, from, m, `${fancy('Owner only.')}\n${fancy('Only')} ${settings.ownerName} ${fancy('can use this.')}`);
    return false;
  }
  return true;
}
function getTarget(m) {
  return m.mentionedJid?.[0] || m.quoted?.sender || null;
}

module.exports = [
{
name: "restart", alias: ["reboot"], category: "owner", desc: "Restart bot - Render will restart it",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  await Reply.react(sock, from, m, "♻️");
  await Reply.text(sock, from, m, `♻️ ${fancy('Restarting')} ${settings.botName}...`);
  save();
  setTimeout(() => process.exit(0), 1000);
}
},
{
name: "shutdown", category: "owner", desc: "Stop bot",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  await Reply.text(sock, from, m, `🔴 ${fancy('Shutting down')} ${settings.botName}...`);
  save();
  setTimeout(() => process.exit(0), 1000);
}
},
{
name: "broadcast", alias: ["bc"], category: "owner", desc: "Broadcast to all groups - real",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Text to broadcast?')}\n${fancy('Example')}: .broadcast ${fancy('Hello fans')}`);
  const text = args.join(' ');
  let groups = {};
  try { groups = await sock.groupFetchAllParticipating(); } catch {}
  const ids = Object.keys(groups);
  if (!ids.length) return await Reply.error(sock, from, m, fancy('No groups found.'));
  await Reply.react(sock, from, m, "📢");
  await Reply.info(sock, from, m, `${fancy('Broadcasting to')} ${ids.length} ${fancy('groups')}...`);
  let sent = 0, failed = 0;
  for (const g of ids) {
    try { await sock.sendMessage(g, { text: `📢 ${fancy('BROADCAST FROM')} ${settings.botName}\n\n${text}` }); sent++; await new Promise(r => setTimeout(r, 1000)); } catch { failed++; }
  }
  await Reply.success(sock, from, m, `${fancy('Broadcast done.')}\n${fancy('Sent')}: ${sent}\n${fancy('Failed')}: ${failed}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "block", category: "owner", desc: "Block a user",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  const target = getTarget(m);
  if (!target) return await Reply.info(sock, from, m, `${fancy('Tag or reply to a user to block.')}`);
  await Reply.react(sock, from, m, "🚫");
  try { await sock.updateBlockStatus(target, "block"); await Reply.success(sock, from, m, `${fancy('Blocked')} @${target.split('@')[0]}`); } catch { await Reply.error(sock, from, m, fancy('Failed to block user.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "unblock", category: "owner", desc: "Unblock a user",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  const target = getTarget(m);
  if (!target) return await Reply.info(sock, from, m, `${fancy('Tag or reply to a user to unblock.')}`);
  try { await sock.updateBlockStatus(target, "unblock"); await Reply.success(sock, from, m, `${fancy('Unblocked')} @${target.split('@')[0]}`); } catch { await Reply.error(sock, from, m, fancy('Failed to unblock user.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "ban", alias: ["banuser"], category: "owner", desc: "Ban user from using bot",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  const target = getTarget(m);
  if (!target) return await Reply.info(sock, from, m, `${fancy('Tag or reply to a user to ban.')}`);
  const db = getDB();
  if (!db.banned.includes(target)) db.banned.push(target);
  save();
  await Reply.success(sock, from, m, `🚫 ${fancy('Banned')} @${target.split('@')[0]} ${fancy('from bot.')}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "unban", alias: ["unbanuser"], category: "owner", desc: "Unban user",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  const target = getTarget(m);
  if (!target) return await Reply.info(sock, from, m, `${fancy('Tag or reply to a user to unban.')}`);
  const db = getDB(); db.banned = db.banned.filter(u => u !== target); save();
  await Reply.success(sock, from, m, `${fancy('Unbanned')} @${target.split('@')[0]}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "mode", category: "owner", desc: "Set bot mode - public / self",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  const mode = String(args[0] || '').toLowerCase();
  if (mode !== 'public' && mode !== 'self') {
    const cur = getDB().settings.mode || "public";
    return await Reply.info(sock, from, m, `${fancy('Usage')}: .mode public / .mode self\n${fancy('Current')}: ${fancy(cur)}`);
  }
  getDB().settings.mode = mode; save();
  await Reply.success(sock, from, m, `${fancy('Mode set to')}: ${fancy(mode)}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "public", category: "owner", desc: "Set bot to public",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  getDB().settings.mode = "public"; save();
  await Reply.success(sock, from, m, `${fancy('Bot is now PUBLIC - everyone can use it.')}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "self", category: "owner", desc: "Set bot to self - owner only",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  getDB().settings.mode = "self"; save();
  await Reply.success(sock, from, m, `${fancy('Bot is now SELF - owner only.')}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "clearsession", alias: ["delsession"], category: "owner", desc: "Clear session for this number - real path",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  await Reply.react(sock, from, m, "🗑️");
  try {
    // Real path: auth/<number> - not ./session
    const num = m.sessionOwner || settings.ownerNumber;
    const sessPath = path.join(__dirname, '../auth', String(num));
    if (fs.existsSync(sessPath)) fs.rmSync(sessPath, { recursive: true, force: true });
    await Reply.success(sock, from, m, `${fancy('Session cleared for')} ${num}\n${fancy('Restart bot and pair again.')}`);
  } catch (e) { await Reply.error(sock, from, m, `${fancy('Failed')}: ${e.message}`); }
}
},
{
name: "logout", category: "owner", desc: "Logout WhatsApp",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  await Reply.text(sock, from, m, `${fancy('Logging out...')}`);
  try { await sock.logout(); } catch {}
  await Reply.success(sock, from, m, fancy('Logged out.'));
}
},
{
name: "joingc", alias: ["join"], category: "owner", desc: "Join group via link",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Link?')}\n${fancy('Example')}: .join https://chat.whatsapp.com/xxx`);
  try {
    const code = args[0].split('/').pop().split('?')[0];
    await sock.groupAcceptInvite(code);
    await Reply.success(sock, from, m, fancy('Joined group.'));
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Failed to join group. Link may be invalid or expired.')); }
}
},
{
name: "leavegc", category: "owner", desc: "Leave current group",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Use this inside a group.'));
  try { await sock.groupLeave(from); } catch { await Reply.error(sock, from, m, fancy('Failed to leave group.')); }
}
},
{
name: "backup", category: "owner", desc: "Backup database.json - real path",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  try {
    const src = path.join(__dirname, '../database.json');
    const dest = path.join(__dirname, '../database-backup.json');
    if (!fs.existsSync(src)) return await Reply.error(sock, from, m, fancy('No database found.'));
    fs.copyFileSync(src, dest);
    await Reply.success(sock, from, m, `${fancy('Backup created')}: database-backup.json`);
    await Reply.react(sock, from, m, "✅");
  } catch (e) { await Reply.error(sock, from, m, `${fancy('Backup failed')}: ${e.message}`); }
}
},
{
name: "restore", category: "owner", desc: "Restore database from backup",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  try {
    const backup = path.join(__dirname, '../database-backup.json');
    const dest = path.join(__dirname, '../database.json');
    if (!fs.existsSync(backup)) return await Reply.error(sock, from, m, fancy('No backup found. Run .backup first.'));
    fs.copyFileSync(backup, dest);
    global.db = JSON.parse(fs.readFileSync(dest, 'utf8'));
    await Reply.success(sock, from, m, fancy('Backup restored. Restart bot to apply fully.'));
    await Reply.react(sock, from, m, "✅");
  } catch (e) { await Reply.error(sock, from, m, `${fancy('Restore failed')}: ${e.message}`); }
}
},
{
name: "update", alias: ["gitpull"], category: "owner", desc: "Git pull - real",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  await Reply.react(sock, from, m, "🔄");
  exec("git pull", (err, out) => { Reply.text(sock, from, m, `🔄 ${fancy('GIT PULL')}:\n${String(out || err || fancy('Updated.')).slice(0, 2000)}`); });
}
},
{
name: "checkupdate", category: "owner", desc: "Check git status",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  exec("git fetch && git status --short", (e, o) => { Reply.text(sock, from, m, `🔍 ${fancy('GIT STATUS')}:\n${String(o || e || fancy('Up to date.')).slice(0, 2000)}`); });
}
},
{
name: "sudo", alias: ["addsudo"], category: "owner", desc: "Add sudo user",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  let target = getTarget(m);
  if (!target && args[0]) target = args[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net';
  if (!target) return await Reply.info(sock, from, m, `${fancy('Tag user or provide number.')}`);
  const db = getDB();
  if (!db.sudo.includes(target)) db.sudo.push(target);
  save();
  await Reply.success(sock, from, m, `${fancy('Sudo added')} @${target.split('@')[0]}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "delsudo", category: "owner", desc: "Remove sudo user",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  const target = getTarget(m);
  if (!target) return await Reply.info(sock, from, m, `${fancy('Tag sudo user to remove.')}`);
  getDB().sudo = getDB().sudo.filter(u => u !== target); save();
  await Reply.success(sock, from, m, fancy('Sudo removed.'));
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "listsudo", alias: ["sudolist"], category: "owner", desc: "List sudo users",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  const list = getDB().sudo || [];
  if (!list.length) return await Reply.info(sock, from, m, fancy('No sudo users.'));
  await Reply.text(sock, from, m, `👑 ${fancy('SUDO LIST')} (${list.length})\n${list.map((u, i) => `${i + 1}. @${u.split('@')[0]}`).join('\n')}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "setwarnlimit", category: "owner", desc: "Set warn limit",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  const n = parseInt(args[0]);
  if (!n || n < 1 || n > 10) return await Reply.info(sock, from, m, `${fancy('Provide warn limit 1-10.')}\n${fancy('Example')}: .setwarnlimit 3`);
  getDB().settings.warnLimit = n; save();
  await Reply.success(sock, from, m, `${fancy('Warn limit set to')}: ${n}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "del", alias: ["delowner"], category: "owner", desc: "Delete replied message - real",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  if (!m.quoted) return await Reply.info(sock, from, m, fancy('Reply to a message to delete it.'));
  try {
    // Real delete - need quoted key from context
    const ctx = m.message?.extendedTextMessage?.contextInfo;
    if (!ctx?.stanzaId) return await Reply.error(sock, from, m, fancy('Cannot delete this message.'));
    await sock.sendMessage(from, { delete: { remoteJid: from, fromMe: ctx.participant === sock.user.id, id: ctx.stanzaId, participant: ctx.participant } });
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Failed to delete message.')); }
}
},
{
name: "vv", category: "owner", desc: "Reveal ViewOnce - real download",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  const q = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
  const vo = q?.viewOnceMessageV2 || q?.viewOnceMessage || q?.viewOnceMessageV2Extension;
  if (!vo) return await Reply.info(sock, from, m, fancy('Reply to a ViewOnce message.'));
  await Reply.react(sock, from, m, "👁️");
  try {
    // Build a fake message for download - real buffer, not object
    const fake = { key: { remoteJid: from, id: m.message?.extendedTextMessage?.contextInfo?.stanzaId, participant: m.message?.extendedTextMessage?.contextInfo?.participant }, message: q };
    const buf = await downloadMediaMessage(fake, 'buffer', {}, { logger: pino({ level: "silent" }), reuploadRequest: sock.updateMediaMessage });
    if (!buf) return await Reply.error(sock, from, m, fancy('Failed to download ViewOnce media. It may have expired.'));
    const inner = vo.message || vo;
    if (inner?.imageMessage) await sock.sendMessage(from, { image: buf, caption: inner.imageMessage.caption || "" }, { quoted: m });
    else if (inner?.videoMessage) await sock.sendMessage(from, { video: buf, caption: inner.videoMessage.caption || "" }, { quoted: m });
    else if (inner?.audioMessage) await sock.sendMessage(from, { audio: buf, mimetype: 'audio/mp4', ptt: true }, { quoted: m });
    else await Reply.error(sock, from, m, fancy('Unsupported ViewOnce type.'));
    await Reply.react(sock, from, m, "✅");
  } catch (e) { await Reply.error(sock, from, m, `${fancy('Failed')}: ${e.message}`); }
}
},
{
name: "eval", alias: ["ev"], category: "owner", desc: "Eval JS - OWNER ONLY, dangerous",
async execute(m, { sock, from, args }) {
  // Extra safety: only main owner, not sudo
  if (m.sender !== settings.ownerNumber + '@s.whatsapp.net' && !m.isOwner) {
    await Reply.error(sock, from, m, fancy('Main owner only.'));
    return;
  }
  if (!args[0]) return await Reply.info(sock, from, m, fancy('Code to eval?'));
  try {
    let result = await eval(`(async()=>{ ${args.join(' ')} })()`);
    await Reply.text(sock, from, m, `${fancy('EVAL RESULT')}:\n${String(result).slice(0, 2000)}`);
  } catch (e) { await Reply.error(sock, from, m, `${fancy('Error')}:\n${String(e).slice(0, 2000)}`); }
}
},
{
name: "exec", alias: ["shell", "$"], category: "owner", desc: "Shell - OWNER ONLY, dangerous",
async execute(m, { sock, from, args }) {
  if (m.sender !== settings.ownerNumber + '@s.whatsapp.net' && !m.isOwner) {
    await Reply.error(sock, from, m, fancy('Main owner only.'));
    return;
  }
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Command?')} ${fancy('Example')}: .exec ls`);
  exec(args.join(' '), { timeout: 10000 }, (err, stdout, stderr) => {
    const out = (stdout || stderr || fancy('Done')).slice(0, 2000);
    Reply.text(sock, from, m, `${fancy('EXEC')}:\n${out}`);
  });
}
},
];
