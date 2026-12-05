/**
 * ZENITH-XMD • ECLIPSE PRIME • 2026
 * Entry - Real DB + Real Multi-Session + Real Anti Wiring
 * URL LINK MODE - No PHONE_NUMBERS needed
 */
require('dotenv').config();

const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const { startConnection } = require('./lib/connection');

let config;
try { config = require('./settings'); } catch {
  config = {
    botName: "ZENITH-XMD",
    ownerName: "Simon",
    ownerNumber: "2348071569915",
    prefix: ".",
    PORT: process.env.PORT || 10000,
    sessionFolder: "auth"
  };
}

global.config = config;
global.plugins = new Map();

const DB_PATH = path.join(__dirname, 'database.json');
try {
  if (fs.existsSync(DB_PATH)) {
    global.db = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } else {
    global.db = { groups: {}, settings: {}, warnings: {}, spam: {} };
    fs.writeFileSync(DB_PATH, JSON.stringify(global.db, null, 2));
  }
} catch {
  global.db = { groups: {}, settings: {}, warnings: {}, spam: {} };
}

global.saveDB = () => {
  try { fs.writeFileSync(DB_PATH, JSON.stringify(global.db, null, 2)); } catch (e) {
    console.log(chalk.red('Save DB failed:'), e.message);
  }
};

function countPlugins() {
  try {
    const pluginDir = path.join(__dirname, 'plugins');
    if (!fs.existsSync(pluginDir)) return 0;
    let count = 0;
    for (const file of fs.readdirSync(pluginDir)) {
      if (!file.endsWith('.js')) continue;
      try {
        const mod = require(path.join(pluginDir, file));
        const cmds = Array.isArray(mod) ? mod : mod.commands || [];
        count += cmds.length;
      } catch {}
    }
    return count;
  } catch { return 0; }
}
const REAL_CMD_COUNT = countPlugins();
global.cmdCount = REAL_CMD_COUNT;

function cleanNum(n) {
  if (!n) return "";
  return String(n).split(":")[0].split("@")[0].replace(/[^0-9]/g, "");
}

function getSessionNumbers() {
  const envList = (process.env.PHONE_NUMBERS || process.env.PAIR_NUMBERS || process.env.PHONE_NUMBER || process.env.PAIR_NUMBER || "")
    .split(",").map(cleanNum).filter(Boolean);
  if (envList.length > 0) return [...new Set(envList)];

  const baseFolder = config.sessionFolder || "auth";
  try {
    if (fs.existsSync(baseFolder)) {
      const folders = fs.readdirSync(baseFolder, { withFileTypes: true })
        .filter(d => d.isDirectory()).map(d => cleanNum(d.name)).filter(Boolean);
      if (folders.length > 0) return [...new Set(folders)];
    }
  } catch {}
  return [];
}

const SESSION_NUMBERS = getSessionNumbers();

console.log(chalk.cyan.bold(`
╭━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃ ✦ ZENITH-XMD ECLIPSE PRIME ┃
┃ ${REAL_CMD_COUNT} CMD • Real Count • 2026 ┃
┃ Owner: ${config.ownerName} | Prefix: ${config.prefix} ┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯
`));
console.log(chalk.green(`🚀 Starting ${config.botName}...`));
console.log(chalk.yellow(`📱 Sessions to start: ${SESSION_NUMBERS.length} - ${SESSION_NUMBERS.join(", ") || "none - URL LINK MODE"}`));

async function startOneSession(num) {
  num = cleanNum(num);
  if (!num) return;
  if (global.socks && global.socks.has(num)) {
    console.log(chalk.yellow(`Already running session ${num}`));
    return;
  }
  const sessionFolder = typeof config.getSessionFolderFor === "function"
    ? config.getSessionFolderFor(num)
    : path.join(config.sessionFolder || "auth", num);

  console.log(chalk.cyan(`🔌 Starting session for: ${num} | Folder: ${sessionFolder}`));

  try {
    await startConnection({
      phoneNumber: num,
      sessionOwner: num,
      sessionFolder: sessionFolder,
      sessionName: num
    });
  } catch (err) {
    console.error(chalk.red(`❌ Failed to start session ${num}:`), err.message);
    setTimeout(() => startOneSession(num), 3000);
  }
}

async function startAllSessions() {
  if (SESSION_NUMBERS.length === 0) {
    console.log(chalk.yellow(`⚠️ No session numbers - Waiting for URL link...`));
    return;
  }
  for (const num of SESSION_NUMBERS) {
    await startOneSession(num);
  }
}

// ===== WEB SERVER - URL LINK MODE =====
// This is the ONLY server. It stops connection.js from trying to start another one on same port.
try {
  const express = require('express');
  const _app = express();
  _app.use(express.json());
  _app.use(express.static(path.join(__dirname, 'public')));
  _app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public/index.html')));
  _app.get('/health', (req, res) => res.send('LIVE'));
  _app.get('/api/status', (req, res) => res.json({ botName: config.botName, status: global.connectionStatus || 'WAITING FOR LINK', isConnected: global.isConnected || false, pairingCode: global.pairingCode || null, sessions: global.socks ? Array.from(global.socks.keys()) : [] }));

  // URL LINK: User types number on website -> this starts that person's session
  // That person becomes owner of that session automatically
  _app.post('/api/pair', async (req, res) => {
    try {
      const phone = cleanNum(req.body.phone || req.body.number);
      if (!phone || phone.length < 10) return res.json({ success: false, message: 'Enter valid number' });
      if (global.socks && global.socks.has(phone) && global.isConnected) return res.json({ success: false, message: 'Already linked!' });
      console.log(chalk.yellow(`🔗 URL LINK request for ${phone}`));
      await startOneSession(phone);
      // Wait a bit for pairing code to generate
      setTimeout(() => {
        res.json({ success: true, code: global.pairingCode, status: global.connectionStatus, message: 'Session started, check code' });
      }, 4000);
    } catch (e) {
      res.json({ success: false, message: e.message });
    }
  });

  _app.get('/pair', (req, res) => res.json({ code: global.pairingCode, status: global.connectionStatus }));

  const _PORT = process.env.PORT || config.PORT || 10000;
  _app.listen(_PORT, '0.0.0.0', () => console.log(chalk.cyan(`🌐 Dashboard ${_PORT} - URL LINK MODE ready`)));
  global.appStarted = true; // Tell connection.js: don't start another server
} catch (e) {
  console.log('Web server fail:', e.message);
}

startAllSessions().catch(err => {
  console.error(chalk.red('❌ Failed to start:'), err.message);
  setTimeout(() => startAllSessions(), 3000);
});

setInterval(() => { try { global.saveDB(); } catch {} }, 30000);

process.on('uncaughtException', (e) => console.log(chalk.red('Uncaught:'), e.message));
process.on('unhandledRejection', (e) => console.log(chalk.yellow('Unhandled:'), e?.message || e));
