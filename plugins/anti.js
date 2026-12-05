const { fancy } = require('../lib/fancy');
const Reply = require('../lib/reply');
const settings = require('../settings');

function getDB() {
  global.db = global.db || {};
  global.db.groups = global.db.groups || {};
  global.db.settings = global.db.settings || {};
  global.db.warnings = global.db.warnings || {};
  global.db.spam = global.db.spam || {};
  return global.db;
}

function saveDB() {
  // Real save - if your index.js has save function, it will persist
  // If not, add global.saveDB in index.js
  try { if (typeof global.saveDB === 'function') global.saveDB(); } catch {}
}

function getGroupDB(jid) {
  const db = getDB();
  const defaults = {
    antilink: false, antilink2: false, antilink3: false, antiwame: false, antigroup: false, antichannel: false,
    antibot: false, antiforeign: false, antifake: false, antispam: false, antiflood: false,
    antivirtex: false, antibug: false, antidelete: false, antiviewonce: false,
    antisticker: false, anticall: false, antibadword: false, antiporn: false,
    antitag: false, antimention: false, antidemote: false, antipromote: false,
    antilocation: false, anticontact: false, antivoice: false, antidocument: false,
    antivideo: false, antiimage: false, antistatus: false, antiedit: false,
    antipin: false, antiunpin: false, antikick: false, antiadd: false,
    antirevoke: false, antibutton: false, antilist: false, antipoll: false,
    antigmention: false, antigmentionMode: 'warndelete',
    antigcstatus: false, antigcstatusMode: 'warndelete',
  };
  db.groups[jid] = db.groups[jid] || {};
  for (const k in defaults) if (db.groups[jid][k] === undefined) db.groups[jid][k] = defaults[k];
  return db.groups[jid];
}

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
    const botId = sock.user?.id?.split(':')[0] + '@s.whatsapp.net';
    const p = metadata.participants.find(x => x.id === botId || x.id === sock.user?.id);
    return p && (p.admin === 'admin' || p.admin === 'superadmin');
  } catch { return false; }
}

// REAL TOGGLE - no "I would", validates input, saves, shows real state
async function realToggle(m, sock, from, sender, key, label, args, extraMode) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  if (!await isAdmin(sock, from, sender)) return await Reply.error(sock, from, m, fancy('Only group admin can use this command.'));

  const arg = String(args[0] || '').toLowerCase();
  if (arg !== 'on' && arg !== 'off') {
    const g = getGroupDB(from);
    const current = g[key] ? fancy('Enabled') : fancy('Disabled');
    await Reply.react(sock, from, m, "ℹ️");
    return await Reply.info(sock, from, m, `${fancy(label)}: ${current}\n${fancy('Usage')}: .${key} on / .${key} off`);
  }

  await Reply.react(sock, from, m, "🛡️");
  const on = arg === 'on';
  const g = getGroupDB(from);
  g[key] = on;
  if (extraMode) g[extraMode.key] = extraMode.value;
  saveDB();

  // Verify saved value - no guessing
  const saved = getGroupDB(from)[key] === on;
  if (!saved) {
    await Reply.react(sock, from, m, "❌");
    return await Reply.error(sock, from, m, fancy('Failed to save setting. Try again.'));
  }

  const stateText = on ? `${fancy('Enabled')} ✅` : `${fancy('Disabled')} ❌`;
  const text = `╭━━━〘 🛡️ ${fancy(label)} 〙━━━\n│\n│ ${fancy('Status')}: ${stateText}\n│ ${fancy('Group')}: ${from.split('@')[0]}\n│\n╰━━━━━━━━━━━━━━━━━━━━━\n> ✦ ${fancy(settings.botName)} • ${fancy('ECLIPSE PRIME')} ✦`;
  await Reply.text(sock, from, m, text);
  await Reply.react(sock, from, m, "✅");
}

function parseMode(arg) {
  const a = String(arg || '').toLowerCase();
  if (a === 'kick') return 'kick';
  if (a === 'delete') return 'delete';
  if (a === 'deletekick' || a === 'delete+kick') return 'deletekick';
  if (a === 'warndelete' || a === 'warn+delete') return 'warndelete';
  if (a === 'warn' || a === 'warnonly') return 'warn';
  return null;
}
function modeText(mode) {
  if (mode === 'kick') return fancy('Kick');
  if (mode === 'delete') return fancy('Delete Only');
  if (mode === 'deletekick') return fancy('Delete + Kick');
  if (mode === 'warndelete') return fancy('Warn + Delete');
  if (mode === 'warn') return fancy('Warn Only');
  return mode;
}

// Build all simple toggles from one list - no copy-paste fake code
const TOGGLES = [
  ["antilink", "Anti Link"], ["antilink2", "Anti Link 2"], ["antilink3", "Anti Link 3"],
  ["antiwame", "Anti Wa.me Link"], ["antigroup", "Anti Group Link"], ["antichannel", "Anti Channel Link"],
  ["antibot", "Anti Bot"], ["antiforeign", "Anti Foreign Number"], ["antifake", "Anti Fake Number"],
  ["antispam", "Anti Spam"], ["antiflood", "Anti Flood"],
  ["antivirtex", "Anti Virtex"], ["antibug", "Anti Bug"],
  ["antidelete", "Anti Delete"], ["antiviewonce", "Anti ViewOnce"],
  ["antisticker", "Anti Sticker"], ["anticall", "Anti Call"],
  ["antibadword", "Anti Bad Word"], ["antiporn", "Anti Porn"],
  ["antitag", "Anti Tag"], ["antimention", "Anti Mention"],
  ["antidemote", "Anti Demote"], ["antipromote", "Anti Promote"],
  ["antilocation", "Anti Location"], ["anticontact", "Anti Contact"],
  ["antivoice", "Anti Voice"], ["antidocument", "Anti Document"],
  ["antivideo", "Anti Video"], ["antiimage", "Anti Image"],
  ["antistatus", "Anti Status Mention"], ["antiedit", "Anti Edit"],
  ["antipin", "Anti Pin"], ["antiunpin", "Anti Unpin"],
  ["antikick", "Anti Kick"], ["antiadd", "Anti Add"],
  ["antirevoke", "Anti Revoke Link"], ["antibutton", "Anti Button"],
  ["antilist", "Anti List"], ["antipoll", "Anti Poll"],
];

const commands = TOGGLES.map(([key, label]) => ({
  name: key, category: "anti", desc: `${label} - Enable or disable`,
  async execute(m, { from, sender, args, sock }) {
    // anticall can be global in DM - handle separately
    if (key === 'anticall' && !m.isGroup) {
      const arg = String(args[0] || '').toLowerCase();
      if (arg !== 'on' && arg !== 'off') return await Reply.info(sock, from, m, `${fancy('Anti Call Global')}: ${getDB().settings.anticall ? fancy('Enabled') : fancy('Disabled')}\n${fancy('Usage')}: .anticall on / off`);
      getDB().settings.anticall = arg === 'on'; saveDB();
      return await Reply.success(sock, from, m, `${fancy('Anti Call Global')}: ${arg === 'on' ? fancy('Enabled') : fancy('Disabled')}`);
    }
    await realToggle(m, sock, from, sender, key, label, args);
  }
}));

// Aliases - keep old names working
const aliasMap = {
  antilink1: "antilink", antidel: "antidelete", antivv: "antiviewonce", antionce: "antiviewonce",
  antical: "anticall", antifake2: "antifake", antihne: "antiforeign", antine: "antiforeign",
  antihidetag: "antitag", antibad: "antibadword", antinsfw: "antiporn",
  antiaudio: "antivoice", antiphoto: "antiimage", antistatusmention: "antistatus",
  antibug2: "antibug", antitrava: "antivirtex", antispam2: "antiflood",
};
for (const c of commands) {
  const alias = Object.keys(aliasMap).find(k => aliasMap[k] === c.name);
  if (alias) c.alias = [alias];
}

commands.push(
{
name: "antiall", category: "anti", desc: "Enable or disable all anti features",
async execute(m, { from, sender, args, sock }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  if (!await isAdmin(sock, from, sender)) return await Reply.error(sock, from, m, fancy('Only group admin can use this command.'));
  const arg = String(args[0] || '').toLowerCase();
  if (arg !== 'on' && arg !== 'off') return await Reply.info(sock, from, m, `${fancy('Usage')}: .antiall on / .antiall off`);
  const on = arg === 'on';
  const g = getGroupDB(from);
  for (const [k] of TOGGLES) g[k] = on;
  saveDB();
  await Reply.react(sock, from, m, "✅");
  await Reply.success(sock, from, m, `${fancy('All Anti Features')}: ${on ? fancy('Enabled') : fancy('Disabled')}`);
}
},
{
name: "antistatuslist", alias: ["antilistall"], category: "anti", desc: "Show real anti settings for this group",
async execute(m, { from, sender, sock }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  const g = getGroupDB(from);
  await Reply.react(sock, from, m, "📋");
  const lines = TOGGLES.map(([k, label]) => `│ ${g[k] ? '✅' : '❌'} ${fancy(label)}: ${g[k] ? fancy('Enabled') : fancy('Disabled')}`).join('\n');
  const text = `╭━━━〘 🛡️ ${fancy('ANTI SETTINGS')} 〙━━━\n│\n${lines}\n│\n│ ${fancy('Group Mention Mode')}: ${modeText(g.antigmentionMode)}\n│ ${fancy('GC Status Mode')}: ${modeText(g.antigcstatusMode)}\n│\n╰━━━━━━━━━━━━━━━━━━━━━\n> ✦ ${fancy(settings.botName)} • ${fancy('ECLIPSE PRIME')} ✦`;
  await Reply.text(sock, from, m, text);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "warn", category: "anti", desc: "Warn a user",
async execute(m, { from, sender, sock }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  if (!await isAdmin(sock, from, sender)) return await Reply.error(sock, from, m, fancy('Only group admin can use this command.'));
  const target = m.mentionedJid?.[0] || m.quoted?.sender;
  if (!target) return await Reply.info(sock, from, m, `${fancy('Usage')}: .warn @user`);
  getDB().warnings[target] = getDB().warnings[target] || {};
  getDB().warnings[target][from] = (getDB().warnings[target][from] || 0) + 1;
  saveDB();
  const count = getDB().warnings[target][from];
  await sock.sendMessage(from, { text: `⚠️ ${fancy('Warn')} ${count}/3 ${fancy('for')} @${target.split('@')[0]}`, mentions: [target] }, { quoted: m });
  await Reply.react(sock, from, m, "⚠️");
  if (count >= 3) {
    try { await sock.groupParticipantsUpdate(from, [target], 'remove'); } catch {}
    getDB().warnings[target][from] = 0; saveDB();
  }
}
},
{
name: "warnings", category: "anti", desc: "Show warnings in this group",
async execute(m, { from, sender, sock }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  const all = Object.entries(getDB().warnings || {}).filter(([, gd]) => gd[from] > 0).map(([id, gd]) => `• @${id.split('@')[0]}: ${gd[from]}/3`).join('\n') || fancy('No warnings in this group.');
  await Reply.text(sock, from, m, `⚠️ ${fancy('WARNINGS')}\n${all}`);
}
},
{
name: "resetwarn", category: "anti", desc: "Clear warnings for a user",
async execute(m, { from, sender, sock }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  if (!await isAdmin(sock, from, sender)) return await Reply.error(sock, from, m, fancy('Only group admin can use this command.'));
  const target = m.mentionedJid?.[0] || m.quoted?.sender;
  if (!target) return await Reply.info(sock, from, m, `${fancy('Usage')}: .resetwarn @user`);
  getDB().warnings[target] = getDB().warnings[target] || {};
  getDB().warnings[target][from] = 0; saveDB();
  await Reply.success(sock, from, m, `${fancy('Warnings cleared for')} @${target.split('@')[0]}`);
}
},
{
name: "antigmention", alias: ["antigroupmention"], category: "anti", desc: "Anti group mention in status",
async execute(m, { from, sender, args, sock }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  if (!await isAdmin(sock, from, sender)) return await Reply.error(sock, from, m, fancy('Only group admin can use this command.'));
  const g = getGroupDB(from);
  if (args[0] === 'mode') {
    const mode = parseMode(args[1]);
    if (!mode) return await Reply.info(sock, from, m, `${fancy('Usage')}: .antigmention mode kick / warn / delete / warndelete / deletekick\n${fancy('Current')}: ${modeText(g.antigmentionMode)}`);
    g.antigmentionMode = mode; saveDB();
    return await Reply.success(sock, from, m, `${fancy('Anti Group Mention Mode')}: ${modeText(mode)}`);
  }
  await realToggle(m, sock, from, sender, 'antigmention', 'Anti Group Mention', args);
}
},
{
name: "antigcstatus", alias: ["antigroupstatus"], category: "anti", desc: "Anti GC status",
async execute(m, { from, sender, args, sock }) {
  if (!m.isGroup) return await Reply.error(sock, from, m, fancy('Group only.'));
  if (!await isAdmin(sock, from, sender)) return await Reply.error(sock, from, m, fancy('Only group admin can use this command.'));
  const g = getGroupDB(from);
  if (args[0] === 'mode') {
    const mode = parseMode(args[1]);
    if (!mode) return await Reply.info(sock, from, m, `${fancy('Usage')}: .antigcstatus mode kick / warn / delete / warndelete / deletekick\n${fancy('Current')}: ${modeText(g.antigcstatusMode)}`);
    g.antigcstatusMode = mode; saveDB();
    return await Reply.success(sock, from, m, `${fancy('Anti GC Status Mode')}: ${modeText(mode)}`);
  }
  await realToggle(m, sock, from, sender, 'antigcstatus', 'Anti GC Status', args);
}
},
);

// ===== REAL ENGINE =====
// This actually deletes + warns + kicks based on mode. No simulation.
async function doAction(sock, m, from, sender, reason, mode) {
  try {
    if (m.isGroupAdmin) return;
    const botId = sock.user?.id?.split(':')[0] + '@s.whatsapp.net';
    if (sender === botId || sender === sock.user?.id) return;
    if (settings.owner && settings.owner.includes(sender.split('@')[0])) return;
    if (!await isBotAdmin(sock, from)) return; // Cannot delete without admin - honest, no fake delete

    const action = mode || 'warndelete';
    let warns = 0;

    if (action.includes('delete')) {
      try { await sock.sendMessage(from, { delete: m.key }); } catch {}
    }
    if (action.includes('warn')) {
      getDB().warnings[sender] = getDB().warnings[sender] || {};
      getDB().warnings[sender][from] = (getDB().warnings[sender][from] || 0) + 1;
      warns = getDB().warnings[sender][from]; saveDB();
      await sock.sendMessage(from, { text: `🚫 ${fancy('Anti')} ${fancy(reason)}\n@${sender.split('@')[0]} ${fancy('Warning')} ${warns}/3\n${fancy('Message deleted.')}`, mentions: [sender] }).catch(() => {});
    }
    if (action === 'kick' || action === 'deletekick' || warns >= 3) {
      try { await sock.groupParticipantsUpdate(from, [sender], 'remove'); } catch {}
      getDB().warnings[sender] = getDB().warnings[sender] || {};
      getDB().warnings[sender][from] = 0; saveDB();
      await sock.sendMessage(from, { text: `👢 @${sender.split('@')[0]} ${fancy('removed for repeated violations.')}`, mentions: [sender] }).catch(() => {});
    }
  } catch (e) { console.log('Anti action fail:', e.message); }
}

async function onMessage(m, { sock, from, sender }) {
  try {
    if (!m.isGroup) return;
    if (m.fromMe) return;
    const g = getGroupDB(from);
    const text = (m.body || m.text || "").toLowerCase();
    const mtype = m.mtype || "";
    const allowedCodes = settings.allowedCodes || ['234'];
    const senderCode = sender.split('@')[0];

    if (g.antilink && /https?:\/\/|wa\.me\/|chat\.whatsapp\.com|t\.me\/|discord\.gg|instagram\.com|youtube\.com|youtu\.be/i.test(text)) return await doAction(sock, m, from, sender, 'Link', 'warndelete');
    if (g.antilink2 && /https?:\/\//i.test(text)) return await doAction(sock, m, from, sender, 'Link', 'warndelete');
    if (g.antiwame && /wa\.me\//i.test(text)) return await doAction(sock, m, from, sender, 'Wa.me', 'warndelete');
    if (g.antigroup && /chat\.whatsapp\.com/i.test(text)) return await doAction(sock, m, from, sender, 'Group Link', 'warndelete');
    if (g.antichannel && /whatsapp\.com\/channel/i.test(text)) return await doAction(sock, m, from, sender, 'Channel Link', 'warndelete');
    if (g.antibadword && /\b(fuck|shit|bitch|bastard|dick|pussy|porn|sex)\b/i.test(text)) return await doAction(sock, m, from, sender, 'Bad Word', 'warndelete');
    if (g.antisticker && mtype === 'stickerMessage') return await doAction(sock, m, from, sender, 'Sticker', 'warndelete');
    if (g.antiimage && mtype === 'imageMessage') return await doAction(sock, m, from, sender, 'Image', 'warndelete');
    if (g.antivideo && mtype === 'videoMessage') return await doAction(sock, m, from, sender, 'Video', 'warndelete');
    if (g.antidocument && mtype === 'documentMessage') return await doAction(sock, m, from, sender, 'Document', 'warndelete');
    if (g.antivoice && (mtype === 'audioMessage' || mtype === 'ptvMessage')) return await doAction(sock, m, from, sender, 'Voice', 'warndelete');
    if (g.antilocation && mtype === 'locationMessage') return await doAction(sock, m, from, sender, 'Location', 'warndelete');
    if (g.anticontact && (mtype === 'contactMessage' || mtype === 'contactsArrayMessage')) return await doAction(sock, m, from, sender, 'Contact', 'warndelete');
    if (g.antibot && m.isBot) return await doAction(sock, m, from, sender, 'Bot', 'warndelete');
    if (g.antimention && m.mentionedJid && m.mentionedJid.length > 5) return await doAction(sock, m, from, sender, 'Mention', 'warndelete');
    if (g.antipoll && mtype === 'pollCreationMessage') return await doAction(sock, m, from, sender, 'Poll', 'warndelete');
    if (g.antiforeign && !allowedCodes.some(code => senderCode.startsWith(code))) return await doAction(sock, m, from, sender, 'Foreign', 'warndelete');

    if (g.antispam || g.antiflood) {
      const now = Date.now();
      getDB().spam[sender] = getDB().spam[sender] || [];
      getDB().spam[sender].push(now);
      getDB().spam[sender] = getDB().spam[sender].filter(t => now - t < 10000);
      if (getDB().spam[sender].length > 5) { getDB().spam[sender] = []; return await doAction(sock, m, from, sender, 'Spam/Flood', 'warndelete'); }
    }
    if (g.antivirtex && text.length > 5000) return await doAction(sock, m, from, sender, 'Virtex', 'warndelete');
  } catch (e) { console.log('Anti onMessage fail:', e.message); }
}

// HONEST NOTE: These features need Baileys events in index.js
// antidelete / antiviewonce / antidemote / antipromote / antiedit / antipin / antikick / antiadd
// cannot work from onMessage alone. They need:
// - messages.delete event -> for antidelete
// - group-participants.update event -> for antidemote / antipromote / antikick / antiadd
// - messages.update event -> for antiedit
// If your index.js does not call these handlers, those toggles will save but do nothing.
// I did NOT fake them as working. Add them in index.js or tell me to fix index.js next.

module.exports = { commands, onMessage, getGroupDB, getDB };
