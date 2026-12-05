const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
  Browsers,
  downloadMediaMessage
} = require('@whiskeysockets/baileys');
const pino = require('pino');
const chalk = require('chalk');
const express = require('express');
const path = require('path');
const fs = require('fs');
const autoPlugin = require('../plugins/auto');
const antiPlugin = require('../plugins/anti');
const { fancy } = require('./fancy');

let config;
try { config = require('../settings'); } catch {
  config = { botName: "ZENITH-XMD", ownerName: "Simon", ownerNumber: "2348071569915", prefix: ".", sessionName: "auth", PORT: process.env.PORT || 10000 };
}

function cleanNum(n) {
  if (!n) return "";
  return String(n).split(":")[0].split("@")[0].replace(/[^0-9]/g, "");
}
function getPairNumberFor(sessionOwner, fallback) {
  // FIXED: Never fallback to ownerNumber
  return cleanNum(sessionOwner || fallback);
}
function isOwnerCheck(sender, sessionOwner) {
  if (config && typeof config.isOwnerForSession === "function") return config.isOwnerForSession(sender, sessionOwner);
  const s = cleanNum(sender);
  if (s === cleanNum(config.ownerNumber)) return true;
  if (sessionOwner && s === cleanNum(sessionOwner)) return true;
  if (global.db?.sudo?.includes(sender)) return true;
  return false;
}

// FIXED: DELETED const PAIR_NUMBER = getPairNumberFor(null);

global.sock = null;
global.socks = global.socks || new Map();
global.isConnected = false; global.connectionStatus = 'NOT LINKED'; global.pairingCode = null; global.appStarted = false;

global.db = global.db || {};
global.db.settings = global.db.settings || {};
global.db.groups = global.db.groups || {};
global.db.banned = global.db.banned || [];
global.db.sudo = global.db.sudo || [];
global.db.messages = global.db.messages || {};
global.db.warnings = global.db.warnings || {};
global.db.spam = global.db.spam || {};
global.db.newDM = global.db.newDM || {};
global.db.xp = global.db.xp || {};
if (global.db.settings.prefix === undefined) global.db.settings.prefix = config.prefix;
if (global.db.settings.mode === undefined) global.db.settings.mode = "public";
if (global.db.settings.autoread === undefined) global.db.settings.autoread = true;
if (global.db.settings.autostatus === undefined) global.db.settings.autostatus = true;
if (global.db.settings.autovv === undefined) global.db.settings.autovv = true;

const getGroup = (jid) => antiPlugin.getGroupDB(jid);

const controlFile = path.join(__dirname, '../control.json');
let controlSettings = { OWNER: true, BOT: true, GROUP: true, AI: true, DOWNLOADER: true, AUDIO: true, CONVERTER: true, LOGO: true, TOOLS: true, GAMES: true, FUN: true, PREMIUM: true, disabledCmds: [] };
try { if (fs.existsSync(controlFile)) { const d = JSON.parse(fs.readFileSync(controlFile, 'utf8')); if (!(d.disabledCmds && d.disabledCmds.includes('*all*'))) controlSettings = d; } } catch {}
global.controlSettings = controlSettings;

const CATEGORY_MAP = {
  OWNER: ['mode', 'settings', 'setprefix', 'setpp', 'setbotbio', 'autobio', 'anticall', 'antidelete', 'antiviewonce', 'addsudo', 'delsudo', 'sudolist', 'block', 'unblock', 'ban', 'unban', 'clearsession', 'autovv', 'autoread'],
  BOT: ['owner', 'ping', 'alive', 'runtime', 'repo', 'menu', 'help', 'allmenu', 'uptime', 'speed', 'speedtest', 'list', 'commands'],
  GROUP: ['add', 'kick', 'kickall', 'promote', 'demote', 'mute', 'unmute', 'lockgroup', 'unlockgroup', 'revoke', 'grouplink', 'setname', 'setdesc', 'setgcpp', 'creategc', 'leavegc', 'groupinfo', 'ginfo', 'tagall', 'tag', 'hidetag', 'tagadmins', 'online', 'welcome', 'goodbye', 'poll', 'antilink', 'antibot', 'antispam', 'antiviewonce', 'antidelete', 'antisticker', 'antibadword', 'warn', 'warnings', 'members', 'admins', 'antigmention', 'antigcstatus', 'antistatuslist'],
  AI: ['ai', 'gpt', 'gpt4', 'gemini', 'imagine', 'flux', 'dalle', 'blackbox', 'llama', 'mistral', 'bot', 'zenithai'],
  DOWNLOADER: ['play', 'song', 'music', 'ytmp3', 'mp3', 'ytmp4', 'video', 'instagram', 'tiktok', 'tt', 'facebook', 'fb', 'pinterest', 'anime', 'gitclone', 'apk', 'tourl', 'yt', 'ig', 'tik'],
  AUDIO: ['bass', 'deep', 'blown', 'earrape', 'fast', 'slow', 'fat', 'squirrel', 'nightcore', 'robot', 'tomp3', 'tts'],
  CONVERTER: ['sticker', 's', 'toimg', 'removebg', 'upscale', 'take', 'attp', 'qc', 'emojimix', 'blur', 'meme', 'getpp', 'tovideo', 'toaudio'],
  LOGO: ['fancy', 'gfx', 'gfx2', 'gfx3', 'gfx4', 'gfx5', 'metallic', 'neon', 'hacker', 'fire'],
  TOOLS: ['ss', 'ssweb', 'translate', 'tr', 'qrcode', 'qr', 'shorturl', 'calculator', 'calc', 'weather', 'news', 'lyrics', 'vv', 'vv2', 'vv3', 'delete', 'device', 'tourl', 'fancy', 'emojimix', 'readqr', 'pastebin'],
  GAMES: ['trivia', 'scramble', 'wordle', 'hangman', 'guess', 'ttt', 'tictactoe', 'wyr', 'rps', 'slots', 'truth', 'dare', 'riddle', '8ball', 'dice', 'coin'],
  FUN: ['joke', 'fact', 'quote', 'compliment', 'insult', 'roast', 'flirt', 'ship'],
  PREMIUM: ['premium', 'autoreply', 'away', 'schedule', 'filter', 'persona'],
};
function getCategory(cmd) { cmd = cmd.toLowerCase(); for (const [cat, cmds] of Object.entries(CATEGORY_MAP)) { if (cmds.includes(cmd)) return cat; } return null; }

global.plugins = new Map();
function loadPlugins() {
  const pPath = path.join(__dirname, '../plugins');
  if (!fs.existsSync(pPath)) return;
  global.plugins.clear();
  let t = 0;
  function rd(dir) {
    for (const it of fs.readdirSync(dir)) {
      const full = path.join(dir, it);
      const st = fs.statSync(full);
      if (st.isDirectory()) rd(full);
      else if (it.endsWith('.js')) {
        try {
          delete require.cache[require.resolve(full)];
          const d = require(full);
          const arr = Array.isArray(d) ? d : (d.commands || [d]);
          for (const pl of arr) {
            if (pl && pl.name && pl.execute) {
              global.plugins.set(pl.name.toLowerCase(), pl);
              if (pl.alias) for (const a of pl.alias) global.plugins.set(String(a).toLowerCase(), pl);
              t++;
            }
          }
        } catch (e) { console.log(`Load err ${it}: ${e.message}`); }
      }
    }
  }
  rd(pPath);
  console.log(chalk.green(`✅ WIRED ${t} cmds`));
}
loadPlugins();

const groupCache = new Map();
async function getCachedMeta(sock, jid) {
  const c = groupCache.get(jid); if (c && Date.now() - c.time < 90000) return c.meta;
  try { const meta = await sock.groupMetadata(jid); groupCache.set(jid, { meta, time: Date.now() }); if (groupCache.size > 50) groupCache.delete(groupCache.keys().next().value); return meta; } catch { return null; }
}

async function startConnection(options = {}) {
  // FIXED: sessionOwner MUST come from options. No fallback to owner.
  const sessionOwner = cleanNum(options.sessionOwner || options.phoneNumber);
  if (!sessionOwner) { console.log(chalk.red(`❌ startConnection called without sessionOwner - refusing to fallback to ownerNumber`)); return; }
  const sessionPairNumber = sessionOwner;
  const sessionFolder = options.sessionFolder || (config.getSessionFolderFor ? config.getSessionFolderFor(sessionOwner) : path.join(config.sessionFolder || "auth", sessionOwner));

  try { fs.mkdirSync(sessionFolder, { recursive: true }); } catch {}

  if (!global.appStarted) {
    const app = express(); app.use(express.json()); app.use(express.static(path.join(__dirname, '../public')));
    app.get('/', (req, res) => res.sendFile(path.join(__dirname, '../public/index.html')));
    app.get('/health', (req, res) => res.send('LIVE'));
    app.get('/api/status', (req, res) => res.json({ botName: "ZENITH-XMD", status: global.connectionStatus, isConnected: global.isConnected, pairingCode: global.pairingCode, plugins: global.plugins.size, sessions: Array.from(global.socks.keys()) }));
    app.get('/pair', (req, res) => res.json({ code: global.pairingCode, status: global.connectionStatus }));
    app.post('/api/pair', async (req, res) => {
      try {
        let phone = cleanNum(req.body.phone || sessionPairNumber); if (phone.length < 10) return res.json({ success: false, message: 'Enter valid number' });
        const targetSock = global.socks.get(phone) || global.sock;
        if (!targetSock) return res.json({ success: false, message: 'Bot starting... wait 5 sec' });
        if (global.isConnected && global.socks.has(phone)) return res.json({ success: false, message: 'Already linked!' });
        const code = await targetSock.requestPairingCode(phone); global.pairingCode = code; global.connectionStatus = `CODE: ${code}`; console.log(chalk.yellow(`🔑 CODE ${phone}: ${code}`)); res.json({ success: true, code });
      } catch (e) { console.log('Pair fail', e.message); res.json({ success: false, message: e.message }); }
    });
    app.post('/api/logout', async (req, res) => { try { if (global.sock) await global.sock.logout().catch(() => {}); } catch {} try { fs.rmSync(sessionFolder, { recursive: true, force: true }); } catch {} global.sock = null; global.isConnected = false; res.json({ success: true }); setTimeout(() => initBaileys(), 1000); });
    const PORT = config.PORT || process.env.PORT || 10000; app.listen(PORT, '0.0.0.0', () => console.log(chalk.cyan(`🌐 Dashboard ${PORT}`))); global.appStarted = true;
  }

  async function initBaileys() {
    try {
      if ((!fs.existsSync(sessionFolder) || fs.readdirSync(sessionFolder).length === 0) && process.env.SESSION_DATA) {
        fs.mkdirSync(sessionFolder, { recursive: true }); let d; try { d = JSON.parse(process.env.SESSION_DATA); } catch { d = JSON.parse(Buffer.from(process.env.SESSION_DATA, 'base64').toString()); } fs.writeFileSync(path.join(sessionFolder, 'creds.json'), JSON.stringify(d, null, 2));
      }
    } catch {}
    const { state, saveCreds } = await useMultiFileAuthState(sessionFolder); const { version } = await fetchLatestBaileysVersion();
    const sock = makeWASocket({ version, logger: pino({ level: 'silent' }), printQRInTerminal: false, browser: Browsers.macOS('Chrome'), auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' })) }, markOnlineOnConnect: false, connectTimeoutMs: 20000, keepAliveIntervalMs: 10000, syncFullHistory: false, retryRequestDelayMs: 1000 });
    global.socks.set(sessionOwner, sock);
    if (!global.sock) global.sock = sock;
    sock.ev.on('creds.update', saveCreds);

    if (!sock.authState.creds.registered) {
      setTimeout(async () => {
        if (global.isConnected) return;
        try {
          const code = await sock.requestPairingCode(sessionPairNumber);
          global.pairingCode = code; global.connectionStatus = `CODE: ${code}`;
          console.log(chalk.yellow.bold(`\n🔑 ZENITH PAIRING CODE FOR ${sessionPairNumber} [Session: ${sessionOwner}]: ${code}\n`));
        } catch (e) {
          console.log(chalk.red(`Pairing failed: ${e.message} - Retrying in 3s...`));
          setTimeout(async () => { try { const code2 = await sock.requestPairingCode(sessionPairNumber); global.pairingCode = code2; console.log(chalk.yellow.bold(`\n🔑 RETRY CODE for ${sessionPairNumber}: ${code2}\n`)); } catch (e2) { console.log(chalk.red('Pairing retry failed:', e2.message)); } }, 3000);
        }
      }, 2000);
    }

    sock.ev.on('call', async (calls) => { for (let c of calls) { try { if (global.db.settings.anticall) await sock.rejectCall(c.id, c.from); } catch {} } });

    sock.ev.on('messages.update', async (updates) => {
      for (let up of updates) {
        if (up.update.message === null) {
          const saved = global.db.messages[up.key.id]; if (!saved) continue;
          const g = getGroup(saved.from); if (!g.antidelete) continue;
          try { await sock.sendMessage(saved.from, { text: `🔍 ${fancy('ANTI DELETE')}\n${fancy('From')}: @${saved.sender.split('@')[0]}\n${fancy('Type')}: ${saved.mtype}\n> ${(saved.text || fancy('No text - media message')).slice(0, 300)}`, mentions: [saved.sender] }); } catch {}
        }
      }
    });

    sock.ev.on('group-participants.update', async (update) => {
      try {
        const { id, participants, action } = update; const g = getGroup(id); const meta = await getCachedMeta(sock, id); if (!meta) return;
        const botIsAdmin = meta.participants.find(p => p.id === sock.user.id.split(':')[0] + '@s.whatsapp.net' || p.id === sock.user.id)?.admin;
        if (action === 'add' && g.welcome) { for (let p of participants) await sock.sendMessage(id, { text: (g.welcomeText || `Welcome @user`).replace(/@user/g, '@' + p.split('@')[0]), mentions: [p] }).catch(() => {}); }
        if (action === 'remove' && g.goodbye) { for (let p of participants) await sock.sendMessage(id, { text: (g.goodbyeText || `Goodbye @user`).replace(/@user/g, '@' + p.split('@')[0]), mentions: [p] }).catch(() => {}); }
        if (botIsAdmin) {
          if (action === 'promote' && g.antipromote) for (let p of participants) await sock.groupParticipantsUpdate(id, [p], "demote").catch(() => {});
          if (action === 'demote' && g.antidemote) for (let p of participants) await sock.groupParticipantsUpdate(id, [p], "promote").catch(() => {});
          if (action === 'add' && g.antiadd) for (let p of participants) await sock.groupParticipantsUpdate(id, [p], "remove").catch(() => {});
          if (action === 'remove' && g.antikick) { console.log('AntiKick triggered for', participants); }
        }
      } catch {}
      try { if (autoPlugin && autoPlugin.onGroupUpdate) await autoPlugin.onGroupUpdate(sock, update, getGroup); } catch {}
    });

    sock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect } = update;
      if (connection === 'connecting') global.connectionStatus = 'Connecting...';
      if (connection === 'open') {
        global.isConnected = true; global.connectionStatus = 'ONLINE'; global.pairingCode = null; console.log(chalk.green.bold(`\n✅ ONLINE! Session ${sessionOwner} - ${global.plugins.size} CMDS\n`)); loadPlugins();
        try { if (autoPlugin && autoPlugin.startTimers) autoPlugin.startTimers(sock); } catch {}
        try { const jid = sock.user.id; await sock.sendMessage(jid, { text: `✅ ${fancy('ZENITH-XMD LINKED')}\n\n👤 ${sock.user.name || 'User'}\n🔣 ${fancy('Prefix')}: ${config.prefix}\n⚡ ${global.plugins.size} ${fancy('CMDS')}\n\n${fancy('Type')} ${config.prefix}menu` }).catch(() => {}); } catch {}
      }
      if (connection === 'close') {
        const code = lastDisconnect?.error?.output?.statusCode; console.log(chalk.red(`❌ Closed ${code} [Session: ${sessionOwner}]`)); global.isConnected = false; global.socks.delete(sessionOwner); if (global.sock === sock) global.sock = null; groupCache.clear();
        if (code === DisconnectReason.loggedOut || code === 401) {
          try { fs.rmSync(sessionFolder, { recursive: true, force: true }); } catch {}
          global.connectionStatus = 'LOGGED OUT - Need new pairing';
          console.log(chalk.red(`Logged out [${sessionOwner}] - delete auth folder and restart for new code`));
          setTimeout(() => initBaileys(), 2000);
        }
        else if (code === 405 || code === 440) { console.log(chalk.yellow('Pairing failed (405) - will retry with fresh code in 2s')); global.pairingCode = null; setTimeout(() => initBaileys(), 2000); }
        else { global.connectionStatus = 'Reconnecting...'; setTimeout(() => initBaileys(), 2000); }
      }
    });

          sock.ev.on('messages.upsert', async ({ messages, type }) => {
      try {
        if (type !== 'notify' && type !== 'append') return;
        const m = messages[0]; if (!m?.message) return;
        const from = m.key.remoteJid;
        if (from === 'status@broadcast') {
          if (global.db.settings.autostatus) { await sock.readMessages([m.key]).catch(() => {}); }
          try { if (autoPlugin && autoPlugin.onStatus) await autoPlugin.onStatus(sock, m); } catch {}
          return;
        }
        const sender = m.key.participantAlt || m.key.participant || from;
        const isGroup = from.endsWith('@g.us');
        const body = m.message.conversation || m.message.extendedTextMessage?.text || m.message.imageMessage?.caption || m.message.videoMessage?.caption || "";
        const mtype = Object.keys(m.message)[0] || "";

        m.body = body; m.text = body; m.sender = sender; m.chat = from; m.from = from; m.isGroup = isGroup; m.fromMe = m.key.fromMe;
        m.pushName = m.pushName || "User"; m.mtype = mtype;
        m.mentionedJid = m.message.extendedTextMessage?.contextInfo?.mentionedJid || [];
        m.isOwner = isOwnerCheck(sender, sessionOwner);
        if (String(sender).replace(/[^0-9]/g, "") === String(sessionOwner).replace(/[^0-9]/g, "")) m.isOwner = true;
        m.sessionOwner = sessionOwner;
        m.reply = async (text, opts = {}) => { return sock.sendMessage(from, { text, mentions: opts.mentions || [] }, { quoted: m }).catch(() => {}); };
        m.download = async () => { try { return await downloadMediaMessage(m, 'buffer', {}, { logger: pino({ level: "silent" }), reuploadRequest: sock.updateMediaMessage }); } catch (e) { console.log('Download fail:', e.message); return null; } };
        m.quoted = null;
        try {
          const ctx = m.message.extendedTextMessage?.contextInfo || m.message.imageMessage?.contextInfo || m.message.videoMessage?.contextInfo || m.message.stickerMessage?.contextInfo || null;
          if (ctx?.quotedMessage) {
            const qMsg = ctx.quotedMessage;
            const inner = qMsg.viewOnceMessage || qMsg.viewOnceMessageV2 || qMsg.viewOnceMessageV2Extension || qMsg;
            const realMsg = inner.message || inner;
            m.quoted = {
              message: qMsg, sender: ctx.participant,
              mtype: Object.keys(realMsg)[0] || 'conversation',
              text: realMsg.conversation || realMsg.extendedTextMessage?.text || realMsg.imageMessage?.caption || realMsg.videoMessage?.caption || "",
              download: async () => {
                try {
                  const fake = { key: { remoteJid: from, id: ctx.stanzaId, participant: ctx.participant, fromMe: false }, message: qMsg };
                  return await downloadMediaMessage(fake, 'buffer', {}, { logger: pino({ level: "silent" }), reuploadRequest: sock.updateMediaMessage });
                } catch (e) { console.log('Quoted download fail:', e.message); return null; }
              }
            };
          }
        } catch {}
        m.isGroupAdmin = false; m.isBotAdmin = false;
        if (isGroup) {
          try {
            const meta = await getCachedMeta(sock, from);
            if (meta) {
              const me = meta.participants.find(p => p.id === sender);
              m.isGroupAdmin = !!(me?.admin);
              const botId = sock.user.id.split(':')[0] + '@s.whatsapp.net';
              const bot = meta.participants.find(p => p.id === botId || p.id === sock.user.id);
              m.isBotAdmin = !!(bot?.admin);
            }
          } catch {}
        }

        if (m.key.id) {
          global.db.messages[m.key.id] = { text: body, sender, from, mtype, time: Date.now() };
          if (Object.keys(global.db.messages).length > 200) delete global.db.messages[Object.keys(global.db.messages)[0]];
        }

        const prefixEarly = global.db.settings.prefix || config.prefix || '.';
        const isCmd = body && body.trim().startsWith(prefixEarly);

        if (!isCmd) {
          try { if (autoPlugin && autoPlugin.onMessage) { const r = await autoPlugin.onMessage(m, { sock, from, sender, body, isGroup }); if (r === 'blocked') return; } } catch (e) { console.log('Auto onMessage fail:', e.message); }
          try { if (antiPlugin && antiPlugin.onMessage) { const r = await antiPlugin.onMessage(m, { sock, from, sender, body, isGroup }, getCachedMeta, getGroup); if (r === 'punished') return; } } catch (e) { console.log('Anti onMessage fail:', e.message); }
        }

        if (global.db.settings.autoread) await sock.readMessages([m.key]).catch(() => {});

        if (isGroup) {
          const g = getGroup(from);
          if ((global.db.settings.autovv || g.antiviewonce) && (m.message.viewOnceMessage || m.message.viewOnceMessageV2 || m.message.viewOnceMessageV2Extension)) {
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
        }

        if (!body) return;
        const prefix = global.db.settings.prefix || config.prefix || '.';
        if (!body.trim().startsWith(prefix)) return;
        const args = body.trim().slice(prefix.length).trim().split(/ +/);
        const cmdName = args.shift()?.toLowerCase(); if (!cmdName) return;
        console.log(`[CMD] ${cmdName} from ${sender} in ${isGroup ? 'group' : 'DM'} isOwner=${m.isOwner}`);
        if (controlSettings.disabledCmds.includes(cmdName)) return;
        const cat = getCategory(cmdName); if (cat && controlSettings[cat] === false) return;
        const plugin = global.plugins.get(cmdName); if (!plugin) { console.log(`No plugin for ${cmdName}`); return; }
        if (global.db.banned.includes(sender)) return;
        if (global.db.banned.includes(String(sender).replace(/[^0-9]/g, ""))) return;
        m.args = args;
        try {
          await plugin.execute(m, { sock, from, sender, args, prefix, isGroup, chat: from });
        } catch (e) { console.log(`Cmd ${cmdName} fail:`, e.message); await m.reply(`❌ ${fancy('Error')}: ${e.message}`).catch(() => {}); }
      } catch (e) { console.log('messages.upsert fail:', e.message); }
    });
          } catch (e) { console.log('messages.upsert fail:', e.message); }
    });

    sock.ev.on('messages.reaction', async () => {});
  }
  await initBaileys();
}

module.exports = { startConnection };
