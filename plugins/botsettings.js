const { fancy } = require('../lib/fancy');
const Reply = require('../lib/reply');
const settings = require('../settings');

function getDB() {
  global.db = global.db || {};
  global.db.settings = global.db.settings || {};
  const s = global.db.settings;
  if (s.prefix === undefined) s.prefix = settings.prefix;
  if (s.botName === undefined) s.botName = settings.botName;
  if (s.ownerName === undefined) s.ownerName = settings.ownerName;
  if (s.ownerNumber === undefined) s.ownerNumber = settings.ownerNumber;
  if (s.menuType === undefined) s.menuType = "image";
  if (s.caption === undefined) s.caption = "";
  if (s.footer === undefined) s.footer = `© ${settings.botName}`;
  if (s.mode === undefined) s.mode = "public";
  if (s.autoread === undefined) s.autoread = true;
  if (s.autostatus === undefined) s.autostatus = true;
  if (s.anticall === undefined) s.anticall = true;
  return global.db;
}

function save() {
  try { if (typeof global.saveDB === 'function') global.saveDB(); } catch {}
}

function isOwner(m) {
  // Real owner check - uses connection.js m.isOwner + session owner + sudo
  if (m.isOwner) return true;
  if (m.sessionOwner && m.sender.split('@')[0] === String(m.sessionOwner)) return true;
  const ownerJid = settings.ownerNumber + '@s.whatsapp.net';
  if (m.sender === ownerJid) return true;
  if (global.db?.sudo?.includes(m.sender)) return true;
  return false;
}

async function checkOwner(m, sock, from) {
  if (!isOwner(m)) {
    await Reply.react(sock, from, m, "❌");
    await Reply.error(sock, from, m, `${fancy('Owner only.')}\n${fancy('Only')} ${settings.ownerName} ${fancy('can change settings.')}`);
    return false;
  }
  return true;
}

function header() {
  return `╭━━━〘 ⚙️ ${fancy('SETTINGS')} 〙━━━\n│\n`;
}
function footer() {
  return `\n│\n╰━━━━━━━━━━━━━━━━━━━━━\n> ✦ ${fancy(settings.botName)} • ${fancy('ECLIPSE PRIME')} ✦`;
}

module.exports = [
{
name: "setprefix", category: "settings", desc: "Change bot prefix - real, saved",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  if (!args[0]) {
    await Reply.react(sock, from, m, "ℹ️");
    return await Reply.info(sock, from, m, `${fancy('Provide new prefix.')}\n${fancy('Example')}: .setprefix !`);
  }
  if (args[0].length > 2) return await Reply.error(sock, from, m, fancy('Prefix must be 1-2 characters only.'));
  await Reply.react(sock, from, m, "⚙️");
  const db = getDB();
  db.settings.prefix = args[0];
  settings.prefix = args[0]; // apply instantly, no restart needed
  save();
  await Reply.text(sock, from, m, `${header()}│ ${fancy('Prefix changed to')}: [ ${args[0]} ]\n│ ${fancy('Applied instantly - no restart needed.')}${footer()}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "setbotname", category: "settings", desc: "Set bot name",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Bot name?')}\n${fancy('Example')}: .setbotname ${fancy('ZENITH-XMD')}`);
  const name = args.join(' ');
  if (name.length > 30) return await Reply.error(sock, from, m, fancy('Name too long - max 30 characters.'));
  await Reply.react(sock, from, m, "⚙️");
  getDB().settings.botName = name; settings.botName = name; save();
  await Reply.success(sock, from, m, `${fancy('Bot name set to')}: ${name}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "setownername", category: "settings", desc: "Set owner name",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Owner name?')}\n${fancy('Example')}: .setownername Simon`);
  const name = args.join(' ');
  await Reply.react(sock, from, m, "⚙️");
  getDB().settings.ownerName = name; settings.ownerName = name; save();
  await Reply.success(sock, from, m, `${fancy('Owner name set to')}: ${name}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "setowner", category: "settings", desc: "Set owner number",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Number?')}\n${fancy('Example')}: .setowner 2349050604888`);
  const num = args[0].replace(/[^0-9]/g, '');
  if (num.length < 10) return await Reply.error(sock, from, m, fancy('Invalid number.'));
  await Reply.react(sock, from, m, "⚙️");
  getDB().settings.ownerNumber = num; settings.ownerNumber = num; save();
  await Reply.success(sock, from, m, `${fancy('Owner number set to')}: ${num}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "setmenu", category: "settings", desc: "Set menu type - image or text only",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  const allowed = ["image", "text"];
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Menu type?')}\n${fancy('Options')}: ${allowed.join(', ')}\n${fancy('Example')}: .setmenu image`);
  if (!allowed.includes(args[0].toLowerCase())) return await Reply.error(sock, from, m, `${fancy('Invalid type.')}\n${fancy('Allowed')}: ${allowed.join(', ')}`);
  getDB().settings.menuType = args[0].toLowerCase(); save();
  await Reply.react(sock, from, m, "✅");
  await Reply.success(sock, from, m, `${fancy('Menu type set to')}: ${args[0].toLowerCase()}`);
}
},
{
name: "setcaption", category: "settings", desc: "Set menu caption",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Caption text?')}`);
  getDB().settings.caption = args.join(' '); save();
  await Reply.react(sock, from, m, "✅");
  await Reply.success(sock, from, m, `${fancy('Caption set to')}:\n${args.join(' ')}`);
}
},
{
name: "setfooter", category: "settings", desc: "Set footer",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Footer text?')}`);
  getDB().settings.footer = args.join(' '); save();
  await Reply.react(sock, from, m, "✅");
  await Reply.success(sock, from, m, `${fancy('Footer set to')}:\n${args.join(' ')}`);
}
},
{
name: "setpp", alias: ["setbotpp", "setppbot"], category: "settings", desc: "Set bot profile pic - reply to an image",
async execute(m, { sock, from }) {
  if (!await checkOwner(m, sock, from)) return;
  // Fixed: connection.js quoted has mtype, not mimetype
  if (!m.quoted || m.quoted.mtype !== 'imageMessage') {
    await Reply.react(sock, from, m, "❌");
    return await Reply.error(sock, from, m, `${fancy('Reply to an image to set bot profile picture.')}\n${fancy('Example')}: ${fancy('Reply image with')} .setpp`);
  }
  await Reply.react(sock, from, m, "🖼️");
  try {
    const media = await m.quoted.download();
    if (!media) return await Reply.error(sock, from, m, fancy('Failed to download image. Try again.'));
    await sock.updateProfilePicture(sock.user.id, media);
    await Reply.success(sock, from, m, fancy('Bot profile picture updated.'));
    await Reply.react(sock, from, m, "✅");
  } catch (e) {
    await Reply.react(sock, from, m, "❌");
    await Reply.error(sock, from, m, `${fancy('Failed to update profile picture')}: ${e.message}`);
  }
}
},
{
name: "setbio", alias: ["setbotbio"], category: "settings", desc: "Set bot bio",
async execute(m, { sock, from, args }) {
  if (!await checkOwner(m, sock, from)) return;
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Bio text?')}\n${fancy('Example')}: .setbio ${fancy('ZENITH-XMD - Best MD')}`);
  const bio = args.join(' ');
  if (bio.length > 139) return await Reply.error(sock, from, m, fancy('Bio too long - max 139 characters. WhatsApp limit.'));
  await Reply.react(sock, from, m, "📝");
  try {
    await sock.updateProfileStatus(bio);
    await Reply.success(sock, from, m, `${fancy('Bio set to')}:\n${bio}`);
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Failed to set bio.')); }
}
},
{
name: "settings", alias: ["set", "setting", "showsettings"], category: "settings", desc: "Show all real settings",
async execute(m, { sock, from }) {
  await Reply.react(sock, from, m, "⚙️");
  const db = getDB().settings;
  const onOff = (v) => v ? `${fancy('Enabled')} ✅` : `${fancy('Disabled')} ❌`;
  const txt = `${header()}│ ${fancy('Prefix')}: [ ${db.prefix} ]\n│ ${fancy('Bot Name')}: ${db.botName}\n│ ${fancy('Owner Name')}: ${db.ownerName}\n│ ${fancy('Owner No')}: ${db.ownerNumber}\n│ ${fancy('Menu Type')}: ${db.menuType}\n│ ${fancy('Mode')}: ${fancy(db.mode)}\n│ ${fancy('Caption')}: ${db.caption || fancy('Not set')}\n│ ${fancy('Footer')}: ${db.footer || fancy('Not set')}\n│\n│ ${fancy('AUTO SETTINGS')}\n│ ${fancy('Auto Read')}: ${onOff(db.autoread)}\n│ ${fancy('Auto Status')}: ${onOff(db.autostatus)}\n│ ${fancy('Anti Call')}: ${onOff(db.anticall)}${footer()}`;
  await Reply.text(sock, from, m, txt);
  await Reply.react(sock, from, m, "✅");
}
},
];
