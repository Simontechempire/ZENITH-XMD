const { fancy } = require('../lib/fancy');
const Reply = require('../lib/reply');
const settings = require('../settings');

function getDB() {
  global.db = global.db || {};
  global.db.groups = global.db.groups || {};
  global.db.banned = global.db.banned || [];
  // SAME structure as anti.js - warnings[target][group] - no conflict
  global.db.warnings = global.db.warnings || {};
  return global.db;
}
function save() { try { if (typeof global.saveDB === 'function') global.saveDB(); } catch {} }

async function isAdmin(sock, from, sender) {
  try {
    const metadata = await sock.groupMetadata(from);
    const p = metadata.participants.find(x => x.id === sender);
    return p && (p.admin === 'admin' || p.admin === 'superadmin');
  } catch { return false; }
}
async function isBotAdmin(sock, from) {
  try {
    const metadata = await sock.groupMetadata(from);
    const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
    const p = metadata.participants.find(x => x.id === botId || x.id === sock.user.id);
    return p && (p.admin === 'admin' || p.admin === 'superadmin');
  } catch { return false; }
}
async function checkAdmin(m, sock, from, sender) {
  if (!m.isGroup) { await Reply.error(sock, from, m, fancy('Group only.')); return false; }
  if (!await isAdmin(sock, from, sender)) {
    await Reply.react(sock, from, m, "❌");
    await Reply.error(sock, from, m, fancy('Only group admin can use this command.'));
    return false;
  }
  if (!await isBotAdmin(sock, from)) {
    await Reply.error(sock, from, m, fancy('Bot must be admin to do this.'));
    return false;
  }
  return true;
}
function getTarget(m) { return m.mentionedJid?.[0] || m.quoted?.sender || null; }
function getWarnCount(target, from) { return getDB().warnings[target]?.[from] || 0; }
function setWarnCount(target, from, n) {
  const db = getDB(); db.warnings[target] = db.warnings[target] || {}; db.warnings[target][from] = n; save();
}

module.exports = [
{
name: "kick", alias: ["remove"], category: "moderator", desc: "Kick user from group",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const target = getTarget(m);
  if (!target) return await Reply.info(sock, from, m, `${fancy('Tag or reply to a user to kick.')}\n${fancy('Example')}: .kick @user`);
  if (target === m.sender) return await Reply.error(sock, from, m, fancy('You cannot kick yourself.'));
  await Reply.react(sock, from, m, "👢");
  try {
    await sock.groupParticipantsUpdate(from, [target], "remove");
    await Reply.success(sock, from, m, `👢 @${target.split('@')[0]} ${fancy('kicked from group.')}`);
  } catch { await Reply.error(sock, from, m, fancy('Failed to kick user.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "add", category: "moderator", desc: "Add user to group",
async execute(m, { sock, from, sender, args }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Provide number:')} .add 234...`);
  const num = args[0].replace(/[^0-9]/g, '');
  if (num.length < 10) return await Reply.error(sock, from, m, fancy('Invalid number.'));
  const jid = num + '@s.whatsapp.net';
  await Reply.react(sock, from, m, "➕");
  try { await sock.groupParticipantsUpdate(from, [jid], "add"); await Reply.success(sock, from, m, `${fancy('Added')} ${num}`); } catch { await Reply.error(sock, from, m, fancy('Failed to add user. They may have privacy settings or be already in group.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "kickall", category: "moderator", desc: "Kick all non-admins - group owner only",
async execute(m, { sock, from, sender }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  const metadata = await sock.groupMetadata(from);
  const me = metadata.participants.find(p => p.id === sender);
  if (me?.admin !== 'superadmin' && sender.split('@')[0] !== settings.ownerNumber) {
    await Reply.react(sock, from, m, "❌");
    return await Reply.error(sock, from, m, fancy('Only group owner can use kickall.'));
  }
  if (!await isBotAdmin(sock, from)) return await Reply.error(sock, from, m, fancy('Bot must be admin to do this.'));
  await Reply.react(sock, from, m, "⚠️");
  await Reply.info(sock, from, m, fancy('Kicking all non-admins...'));
  let kicked = 0;
  const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
  for (const p of metadata.participants) {
    if (p.admin) continue;
    if (p.id === botId || p.id === sock.user.id) continue;
    if (p.id.split('@')[0] === settings.ownerNumber) continue;
    try { await sock.groupParticipantsUpdate(from, [p.id], "remove"); kicked++; await new Promise(r => setTimeout(r, 500)); } catch {}
  }
  await Reply.success(sock, from, m, `${fancy('Kicked')} ${kicked} ${fancy('members.')}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "promote", category: "moderator", desc: "Promote user to admin",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const target = getTarget(m);
  if (!target) return await Reply.info(sock, from, m, `${fancy('Tag or reply to a user to promote.')}`);
  try { await sock.groupParticipantsUpdate(from, [target], "promote"); await Reply.success(sock, from, m, `✅ @${target.split('@')[0]} ${fancy('promoted to admin.')}`); } catch { await Reply.error(sock, from, m, fancy('Failed to promote user.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "demote", category: "moderator", desc: "Demote admin",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const target = getTarget(m);
  if (!target) return await Reply.info(sock, from, m, `${fancy('Tag or reply to a user to demote.')}`);
  try { await sock.groupParticipantsUpdate(from, [target], "demote"); await Reply.success(sock, from, m, `✅ @${target.split('@')[0]} ${fancy('demoted.')}`); } catch { await Reply.error(sock, from, m, fancy('Failed to demote user.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "promoteall", category: "moderator", desc: "Promote all members",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const metadata = await sock.groupMetadata(from);
  const nonAdmins = metadata.participants.filter(p => !p.admin).map(p => p.id);
  if (!nonAdmins.length) return await Reply.info(sock, from, m, fancy('All members are already admins.'));
  try { await sock.groupParticipantsUpdate(from, nonAdmins, "promote"); await Reply.success(sock, from, m, `${fancy('Promoted')} ${nonAdmins.length} ${fancy('members.')}`); } catch { await Reply.error(sock, from, m, fancy('Failed to promote all.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "demoteall", category: "moderator", desc: "Demote all admins except group owner",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const metadata = await sock.groupMetadata(from);
  const admins = metadata.participants.filter(p => p.admin === 'admin').map(p => p.id);
  if (!admins.length) return await Reply.info(sock, from, m, fancy('No admins to demote.'));
  try { await sock.groupParticipantsUpdate(from, admins, "demote"); await Reply.success(sock, from, m, `${fancy('Demoted')} ${admins.length} ${fancy('admins.')}`); } catch { await Reply.error(sock, from, m, fancy('Failed to demote all.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "admins", alias: ["admin", "staff", "modlist"], category: "moderator", desc: "List group admins - real",
async execute(m, { sock, from }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  await Reply.react(sock, from, m, "👑");
  const metadata = await sock.groupMetadata(from);
  const admins = metadata.participants.filter(p => p.admin);
  const list = admins.map((p, i) => `${i + 1}. @${p.id.split('@')[0]} (${p.admin === 'superadmin' ? fancy('Owner') : fancy('Admin')})`).join('\n');
  await Reply.text(sock, from, m, `👑 ${fancy('ADMINS')} (${admins.length})\n\n${list || fancy('No admins.')}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "warn", category: "moderator", desc: "Warn user - same system as Anti",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const target = getTarget(m);
  if (!target) return await Reply.info(sock, from, m, `${fancy('Tag or reply to a user to warn.')}`);
  const limit = getDB().settings?.warnLimit || 3;
  const count = getWarnCount(target, from) + 1;
  setWarnCount(target, from, count);
  await Reply.text(sock, from, m, `⚠️ ${fancy('Warned')} @${target.split('@')[0]} [${count}/${limit}]`);
  await Reply.react(sock, from, m, "⚠️");
  if (count >= limit) {
    try { await sock.groupParticipantsUpdate(from, [target], "remove"); } catch {}
    setWarnCount(target, from, 0);
    await Reply.text(sock, from, m, `👢 @${target.split('@')[0]} ${fancy('removed after reaching warn limit.')}`);
  }
}
},
{
name: "unwarn", category: "moderator", desc: "Remove one warning",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const target = getTarget(m);
  if (!target) return await Reply.info(sock, from, m, `${fancy('Tag or reply to a user to unwarn.')}`);
  const count = Math.max(0, getWarnCount(target, from) - 1);
  setWarnCount(target, from, count);
  await Reply.success(sock, from, m, `${fancy('Unwarned')} @${target.split('@')[0]} - ${fancy('now')} ${count}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "warnings", alias: ["warns"], category: "moderator", desc: "Show warnings for a user",
async execute(m, { sock, from }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  const target = getTarget(m) || m.sender;
  const count = getWarnCount(target, from);
  const limit = getDB().settings?.warnLimit || 3;
  await Reply.text(sock, from, m, `⚠️ ${fancy('Warnings for')} @${target.split('@')[0]}: ${count}/${limit}`);
  await Reply.react(sock, from, m, "⚠️");
}
},
{
name: "warnlist", category: "moderator", desc: "List all warnings in this group",
async execute(m, { sock, from }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  const db = getDB();
  const list = Object.entries(db.warnings || {}).filter(([, gd]) => gd[from] > 0).map(([id, gd]) => `• @${id.split('@')[0]}: ${gd[from]} ${fancy('warns')}`).join('\n') || fancy('No warnings in this group.');
  await Reply.text(sock, from, m, `⚠️ ${fancy('WARN LIST')}\n\n${list}`);
  await Reply.react(sock, from, m, "⚠️");
}
},
{
name: "resetwarn", alias: ["delwarn", "clearwarn"], category: "moderator", desc: "Clear warnings for a user",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const target = getTarget(m);
  if (!target) return await Reply.info(sock, from, m, `${fancy('Tag or reply to a user to reset warnings.')}`);
  setWarnCount(target, from, 0);
  await Reply.success(sock, from, m, `${fancy('Warnings cleared for')} @${target.split('@')[0]}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "mute", category: "moderator", desc: "Mute group - only admins can send",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  try { await sock.groupSettingUpdate(from, "announcement"); await Reply.success(sock, from, m, `🔒 ${fancy('Group muted - only admins can send messages.')}`); } catch { await Reply.error(sock, from, m, fancy('Failed to mute group.')); }
  await Reply.react(sock, from, m, "🔒");
}
},
{
name: "unmute", category: "moderator", desc: "Unmute group",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  try { await sock.groupSettingUpdate(from, "not_announcement"); await Reply.success(sock, from, m, `🔓 ${fancy('Group unmuted.')}`); } catch { await Reply.error(sock, from, m, fancy('Failed to unmute group.')); }
  await Reply.react(sock, from, m, "🔓");
}
},
{
name: "disappear", alias: ["dismode", "ephemeral"], category: "moderator", desc: "Set disappearing messages",
async execute(m, { sock, from, sender, args }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const map = { 'off': 0, '0': 0, '1d': 86400, '7d': 604800, '90d': 7776000, '1day': 86400, '7days': 604800 };
  const raw = String(args[0] || '').toLowerCase();
  const timer = map[raw] !== undefined ? map[raw] : parseInt(raw);
  if (isNaN(timer) || ![0, 86400, 604800, 7776000].includes(timer)) {
    return await Reply.info(sock, from, m, `${fancy('Usage')}: .disappear off / 1d / 7d / 90d`);
  }
  try {
    await sock.groupToggleEphemeral(from, timer);
    await Reply.success(sock, from, m, `${fancy('Disappearing messages set to')}: ${timer === 0 ? fancy('Off') : raw}`);
  } catch { await Reply.error(sock, from, m, fancy('Failed to set disappearing messages.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "tagall", alias: ["tagall2", "everyone"], category: "moderator", desc: "Tag all members",
async execute(m, { sock, from, sender, args }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const metadata = await sock.groupMetadata(from);
  const mentions = metadata.participants.map(p => p.id);
  await sock.sendMessage(from, { text: `${args.join(' ') || fancy('Attention everyone')}\n${mentions.map(id => `@${id.split('@')[0]}`).join(' ')}`, mentions }, { quoted: m });
  await Reply.react(sock, from, m, "📣");
}
},
{
name: "tagadmin", alias: ["tagadmin2"], category: "moderator", desc: "Tag admins only",
async execute(m, { sock, from }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  const metadata = await sock.groupMetadata(from);
  const admins = metadata.participants.filter(p => p.admin).map(p => p.id);
  if (!admins.length) return await Reply.info(sock, from, m, fancy('No admins.'));
  await sock.sendMessage(from, { text: `${fancy('Admins')} (${admins.length})\n${admins.map(id => `@${id.split('@')[0]}`).join(' ')}`, mentions: admins }, { quoted: m });
  await Reply.react(sock, from, m, "👑");
}
},
{
name: "hidetag", alias: ["hidetag2"], category: "moderator", desc: "Tag all without showing mentions",
async execute(m, { sock, from, sender, args }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const metadata = await sock.groupMetadata(from);
  const mentions = metadata.participants.map(p => p.id);
  await sock.sendMessage(from, { text: args.join(' ') || fancy('Attention'), mentions }, { quoted: m });
  await Reply.react(sock, from, m, "📣");
}
},
{
name: "approve", alias: ["approve2"], category: "moderator", desc: "Approve all pending join requests",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  try {
    const requests = await sock.groupRequestParticipantsList(from);
    if (!requests.length) return await Reply.info(sock, from, m, fancy('No pending requests.'));
    for (const r of requests) await sock.groupRequestParticipantsUpdate(from, [r.jid], "approve").catch(() => {});
    await Reply.success(sock, from, m, `${fancy('Approved')} ${requests.length} ${fancy('requests.')}`);
  } catch { await Reply.error(sock, from, m, fancy('Failed to approve requests.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "reject", alias: ["reject2"], category: "moderator", desc: "Reject all pending join requests",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  try {
    const requests = await sock.groupRequestParticipantsList(from);
    if (!requests.length) return await Reply.info(sock, from, m, fancy('No pending requests.'));
    for (const r of requests) await sock.groupRequestParticipantsUpdate(from, [r.jid], "reject").catch(() => {});
    await Reply.success(sock, from, m, `${fancy('Rejected')} ${requests.length} ${fancy('requests.')}`);
  } catch { await Reply.error(sock, from, m, fancy('Failed to reject requests.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "requests", alias: ["requests2", "pending"], category: "moderator", desc: "List pending join requests",
async execute(m, { sock, from }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  try {
    const requests = await sock.groupRequestParticipantsList(from);
    if (!requests.length) return await Reply.info(sock, from, m, fancy('No pending requests.'));
    await Reply.text(sock, from, m, `${fancy('PENDING')}: ${requests.length}\n${requests.map(r => `• @${r.jid.split('@')[0]}`).join('\n')}`);
  } catch { await Reply.error(sock, from, m, fancy('Failed to fetch requests.')); }
  await Reply.react(sock, from, m, "📋");
}
},
{
name: "revoke", alias: ["revoke2"], category: "moderator", desc: "Revoke group invite link",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  try { await sock.groupRevokeInvite(from); await Reply.success(sock, from, m, fancy('Invite link revoked.')); } catch { await Reply.error(sock, from, m, fancy('Failed to revoke invite.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "link", alias: ["link2", "grouplink"], category: "moderator", desc: "Get group invite link",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  try { const code = await sock.groupInviteCode(from); await Reply.text(sock, from, m, `🔗 ${fancy('Group Link')}:\nhttps://chat.whatsapp.com/${code}`); } catch { await Reply.error(sock, from, m, fancy('Failed to get invite link.')); }
  await Reply.react(sock, from, m, "🔗");
}
},
{
name: "delete", alias: ["del"], category: "moderator", desc: "Delete replied message",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  if (!m.quoted) return await Reply.info(sock, from, m, fancy('Reply to a message to delete it.'));
  try {
    const ctx = m.message?.extendedTextMessage?.contextInfo;
    if (!ctx?.stanzaId) return await Reply.error(sock, from, m, fancy('Cannot delete this message.'));
    await sock.sendMessage(from, { delete: { remoteJid: from, fromMe: false, id: ctx.stanzaId, participant: ctx.participant } });
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Failed to delete message.')); }
}
},
];
