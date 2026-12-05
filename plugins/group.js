const { fancy } = require('../lib/fancy');
const Reply = require('../lib/reply');
const settings = require('../settings');

function getDB() {
  global.db = global.db || {};
  global.db.groups = global.db.groups || {};
  return global.db;
}
function save() { try { if (typeof global.saveDB === 'function') global.saveDB(); } catch {} }

function getGroupDB(jid) {
  const db = getDB();
  db.groups[jid] = db.groups[jid] || {};
  const g = db.groups[jid];
  if (g.welcome === undefined) g.welcome = false;
  if (g.goodbye === undefined) g.goodbye = false;
  if (g.welcomeText === undefined) g.welcomeText = "";
  if (g.goodbyeText === undefined) g.goodbyeText = "";
  return g;
}

// REAL ADMIN CHECK - no || true
async function isAdmin(sock, from, sender) {
  try {
    const metadata = await sock.groupMetadata(from);
    const p = metadata.participants.find(x => x.id === sender);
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
  return true;
}
async function checkBotAdmin(sock, from) {
  try {
    const metadata = await sock.groupMetadata(from);
    const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
    const p = metadata.participants.find(x => x.id === botId || x.id === sock.user.id);
    return p && (p.admin === 'admin' || p.admin === 'superadmin');
  } catch { return false; }
}

module.exports = [
{
name: "ginfo", alias: ["groupinfo", "gc"], category: "group", desc: "Show group info - real",
async execute(m, { sock, from }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  await Reply.react(sock, from, m, "ℹ️");
  const metadata = await sock.groupMetadata(from);
  const txt = `╭━━━〘 ℹ️ ${fancy('GROUP INFO')} 〙━━━\n│\n│ ${fancy('Name')}: ${metadata.subject}\n│ ${fancy('ID')}: ${metadata.id}\n│ ${fancy('Members')}: ${metadata.participants.length}\n│ ${fancy('Admins')}: ${metadata.participants.filter(p => p.admin).length}\n│ ${fancy('Created')}: ${new Date(metadata.creation * 1000).toDateString()}\n│ ${fancy('Owner')}: ${metadata.owner ? '@' + metadata.owner.split('@')[0] : fancy('Unknown')}\n│ ${fancy('Description')}: ${(metadata.desc || fancy('No description')).slice(0, 100)}\n│\n╰━━━━━━━━━━━━━━━━━━━━━\n> ✦ ${fancy(settings.botName)} • ${fancy('ECLIPSE PRIME')} ✦`;
  await Reply.text(sock, from, m, txt);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "members", category: "group", desc: "List group members",
async execute(m, { sock, from }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  await Reply.react(sock, from, m, "👥");
  const meta = await sock.groupMetadata(from);
  const list = meta.participants.map((p, i) => `${i + 1}. @${p.id.split('@')[0]} ${p.admin ? `(${fancy('Admin')})` : ''}`).join('\n');
  await Reply.text(sock, from, m, `👥 ${fancy('MEMBERS')} (${meta.participants.length})\n\n${list}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "grouppic", alias: ["gcppic", "gcpp"], category: "group", desc: "Get group profile picture",
async execute(m, { sock, from }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  await Reply.react(sock, from, m, "🖼️");
  try {
    const pp = await sock.profilePictureUrl(from, "image");
    await sock.sendMessage(from, { image: { url: pp }, caption: `🖼️ ${fancy('Group Profile Picture')}` }, { quoted: m });
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('No group profile picture.')); }
}
},
{
name: "setname", alias: ["setgname", "gname"], category: "group", desc: "Change group name",
async execute(m, { sock, from, sender, args }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Provide name.')}\n${fancy('Example')}: .setname ZENITH`);
  await Reply.react(sock, from, m, "✏️");
  try { await sock.groupUpdateSubject(from, args.join(' ')); await Reply.success(sock, from, m, `${fancy('Group name changed to')}: ${args.join(' ')}`); } catch { await Reply.error(sock, from, m, fancy('Failed to change group name. Bot must be admin.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "setdesc", alias: ["setgdesc", "gdesc"], category: "group", desc: "Change group description",
async execute(m, { sock, from, sender, args }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  await Reply.react(sock, from, m, "✏️");
  try { await sock.groupUpdateDescription(from, args.join(' ') || ""); await Reply.success(sock, from, m, fancy('Group description updated.')); } catch { await Reply.error(sock, from, m, fancy('Failed to update description.')); }
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "setppgc", alias: ["setgpp", "setppgroup"], category: "group", desc: "Set group profile picture",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  // Fixed: quoted has mtype, not mimetype
  if (!m.quoted || m.quoted.mtype !== 'imageMessage') return await Reply.error(sock, from, m, `${fancy('Reply to an image to set group profile picture.')}`);
  await Reply.react(sock, from, m, "🖼️");
  try {
    const media = await m.quoted.download();
    if (!media) return await Reply.error(sock, from, m, fancy('Failed to download image.'));
    await sock.updateProfilePicture(from, media);
    await Reply.success(sock, from, m, fancy('Group profile picture updated.'));
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Failed to update group picture. Bot must be admin.')); }
}
},
{
name: "open", category: "group", desc: "Open group - all members can send",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  try { await sock.groupSettingUpdate(from, "not_announcement"); await Reply.success(sock, from, m, `✅ ${fancy('Group opened - all members can send messages.')}`); } catch { await Reply.error(sock, from, m, fancy('Failed to open group.')); }
  await Reply.react(sock, from, m, "🔓");
}
},
{
name: "close", category: "group", desc: "Close group - admin only",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  try { await sock.groupSettingUpdate(from, "announcement"); await Reply.success(sock, from, m, `🔒 ${fancy('Group closed - only admins can send messages.')}`); } catch { await Reply.error(sock, from, m, fancy('Failed to close group.')); }
  await Reply.react(sock, from, m, "🔒");
}
},
{
name: "lock", category: "group", desc: "Lock group info",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  try { await sock.groupSettingUpdate(from, "locked"); await Reply.success(sock, from, m, `🔒 ${fancy('Group info locked - only admins can change name / description.')}`); } catch { await Reply.error(sock, from, m, fancy('Failed to lock group info.')); }
  await Reply.react(sock, from, m, "🔒");
}
},
{
name: "unlock", category: "group", desc: "Unlock group info",
async execute(m, { sock, from, sender }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  try { await sock.groupSettingUpdate(from, "unlocked"); await Reply.success(sock, from, m, `🔓 ${fancy('Group info unlocked.')}`); } catch { await Reply.error(sock, from, m, fancy('Failed to unlock group info.')); }
  await Reply.react(sock, from, m, "🔓");
}
},
{
name: "poll", category: "group", desc: "Create poll",
async execute(m, { sock, from, args }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  const [q, ...opts] = args.join(' ').split('|');
  if (!q || opts.length < 2) return await Reply.info(sock, from, m, `${fancy('Usage')}: .poll ${fancy('Question | Option 1 | Option 2')}`);
  await Reply.react(sock, from, m, "📊");
  try { await sock.sendMessage(from, { poll: { name: q.trim(), values: opts.map(o => o.trim()).slice(0, 12), selectableCount: 1 } }, { quoted: m }); await Reply.react(sock, from, m, "✅"); } catch { await Reply.error(sock, from, m, fancy('Failed to create poll.')); }
}
},
{
name: "vote", category: "group", desc: "Quick Yes/No poll",
async execute(m, { sock, from, args }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  try { await sock.sendMessage(from, { poll: { name: args.join(' ') || fancy('Vote'), values: [fancy('Yes'), fancy('No')], selectableCount: 1 } }, { quoted: m }); await Reply.react(sock, from, m, "📊"); } catch { await Reply.error(sock, from, m, fancy('Failed to create poll.')); }
}
},
{
name: "setwelcome", category: "group", desc: "Set welcome message - use @user for mention",
async execute(m, { sock, from, sender, args }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Provide welcome text.')}\n${fancy('Use @user for mention.')}\n${fancy('Example')}: .setwelcome ${fancy('Welcome @user to the group')}`);
  getGroupDB(from).welcomeText = args.join(' '); save();
  await Reply.success(sock, from, m, `${fancy('Welcome message set to')}:\n${args.join(' ')}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "setgoodbye", category: "group", desc: "Set goodbye message",
async execute(m, { sock, from, sender, args }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Provide goodbye text.')}`);
  getGroupDB(from).goodbyeText = args.join(' '); save();
  await Reply.success(sock, from, m, `${fancy('Goodbye message set to')}:\n${args.join(' ')}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "welcome", category: "group", desc: "Enable / disable welcome",
async execute(m, { sock, from, sender, args }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const arg = String(args[0] || '').toLowerCase();
  if (arg !== 'on' && arg !== 'off') {
    const cur = getGroupDB(from).welcome;
    return await Reply.info(sock, from, m, `${fancy('Welcome')}: ${cur ? fancy('Enabled') : fancy('Disabled')}\n${fancy('Usage')}: .welcome on / .welcome off`);
  }
  getGroupDB(from).welcome = arg === 'on'; save();
  await Reply.success(sock, from, m, `${fancy('Welcome')}: ${arg === 'on' ? fancy('Enabled') : fancy('Disabled')}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "goodbye", category: "group", desc: "Enable / disable goodbye",
async execute(m, { sock, from, sender, args }) {
  if (!await checkAdmin(m, sock, from, sender)) return;
  const arg = String(args[0] || '').toLowerCase();
  if (arg !== 'on' && arg !== 'off') {
    const cur = getGroupDB(from).goodbye;
    return await Reply.info(sock, from, m, `${fancy('Goodbye')}: ${cur ? fancy('Enabled') : fancy('Disabled')}\n${fancy('Usage')}: .goodbye on / .goodbye off`);
  }
  getGroupDB(from).goodbye = arg === 'on'; save();
  await Reply.success(sock, from, m, `${fancy('Goodbye')}: ${arg === 'on' ? fancy('Enabled') : fancy('Disabled')}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "inviteinfo", category: "group", desc: "Get info about an invite link",
async execute(m, { sock, from, args }) {
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Invite link?')}\n${fancy('Example')}: .inviteinfo https://chat.whatsapp.com/xxx`);
  await Reply.react(sock, from, m, "🔍");
  try {
    const info = await sock.groupGetInviteInfo(args[0]);
    await Reply.text(sock, from, m, `🔗 ${fancy('INVITE INFO')}\n\n${fancy('Name')}: ${info.subject}\n${fancy('Members')}: ${info.size}\n${fancy('Owner')}: ${info.owner ? '@' + info.owner.split('@')[0] : fancy('Unknown')}`);
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Invalid or expired invite link.')); }
}
},
{
name: "checkadmin", category: "group", desc: "Check if you are admin",
async execute(m, { sock, from }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  const admin = await isAdmin(sock, from, m.sender);
  await Reply.text(sock, from, m, admin ? `✅ ${fancy('You are admin.')}` : `❌ ${fancy('You are not admin.')}`);
  await Reply.react(sock, from, m, admin ? "✅" : "❌");
}
},
{
name: "botadmin", category: "group", desc: "Check if bot is admin",
async execute(m, { sock, from }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  const admin = await checkBotAdmin(sock, from);
  await Reply.text(sock, from, m, admin ? `✅ ${fancy('Bot is admin.')}` : `❌ ${fancy('Bot is not admin. Make bot admin to use moderation.')}`);
  await Reply.react(sock, from, m, admin ? "✅" : "❌");
}
},
{
name: "groupsetting", alias: ["gcsetting"], category: "group", desc: "Show group settings - real",
async execute(m, { sock, from }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  const meta = await sock.groupMetadata(from);
  await Reply.text(sock, from, m, `⚙️ ${fancy('GROUP SETTINGS')}\n\n${fancy('Announce')}: ${meta.announce ? fancy('Closed') + ' 🔒' : fancy('Open') + ' ✅'}\n${fancy('Restrict Info')}: ${meta.restrict ? fancy('Locked') + ' 🔒' : fancy('Unlocked') + ' 🔓'}\n${fancy('Members')}: ${meta.participants.length}\n${fancy('Welcome')}: ${getGroupDB(from).welcome ? fancy('Enabled') : fancy('Disabled')}\n${fancy('Goodbye')}: ${getGroupDB(from).goodbye ? fancy('Enabled') : fancy('Disabled')}`);
  await Reply.react(sock, from, m, "⚙️");
}
},
];
