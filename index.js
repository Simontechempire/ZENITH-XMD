/**
 * ZENITH-XMD PEAK V2 - FIXED
 * Entry - No delay, Fast Pairing
 * MD FIX: Multi-Session Manager - One connection per linked user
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
    PORT: process.env.PORT || 10000
  };
}

global.config = config;
global.plugins = new Map();

// ===== MD FIX: Discover sessions, do not force one number =====
// PHONE_NUMBERS = comma separated list for pairing, example: 2348000000000,2348111111111
// If not set, we auto-discover folders inside auth/
// If no folders yet, we fall back to single pairing from env or config
function cleanNum(n) {
  if (!n) return "";
  return String(n).split(":")[0].split("@")[0].replace(/[^0-9]/g, "");
}

function getSessionNumbers() {
  // 1. From env list
  const envList = (process.env.PHONE_NUMBERS || process.env.PAIR_NUMBERS || process.env.PHONE_NUMBER || process.env.PAIR_NUMBER || "")
    .split(",")
    .map(cleanNum)
    .filter(Boolean);

  if (envList.length > 0) return [...new Set(envList)];

  // 2. From existing session folders in auth/
  const baseFolder = config.sessionFolder || "auth";
  try {
    if (fs.existsSync(baseFolder)) {
      const folders = fs.readdirSync(baseFolder, { withFileTypes: true })
        .filter(d => d.isDirectory())
        .map(d => cleanNum(d.name))
        .filter(Boolean);
      if (folders.length > 0) return [...new Set(folders)];
    }
  } catch (e) {}

  // 3. Fallback: single number from env or Main Owner (only for first start)
  const fallback = cleanNum(process.env.PHONE_NUMBER || process.env.PAIR_NUMBER || config.ownerNumber);
  return fallback ? [fallback] : [];
}

const SESSION_NUMBERS = getSessionNumbers();

console.log(chalk.cyan.bold(`
╭━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃ ⚡ ZENITH-XMD PEAK V2    ┃
┃ 365 CMD • iOS • 2026     ┃
┃ Owner: ${config.ownerName} | Prefix: ${config.prefix} ┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━╯
`));
console.log(chalk.green(`🚀 Starting ${config.botName}...`));
console.log(chalk.yellow(`📱 Sessions to start: ${SESSION_NUMBERS.length} - ${SESSION_NUMBERS.join(", ") || "none"}`));
console.log(chalk.yellow(`🌐 Port: ${config.PORT}`));
console.log(chalk.yellow(`⏳ Pairing code go show in 2-3 seconds...\n`));

// ✅ REMOVED renderBoost - it was causing delay / hang
// ✅ REMOVED memory setInterval - it was wasting CPU for Render

// ===== MD FIX: Start one connection per session =====
async function startAllSessions() {
  if (SESSION_NUMBERS.length === 0) {
    console.log(chalk.yellow(`⚠️ No session numbers found. Starting default session...`));
    return startConnection().catch(err => {
      console.error(chalk.red('❌ Failed to start:'), err.message);
      setTimeout(() => startAllSessions(), 2000);
    });
  }

  for (const num of SESSION_NUMBERS) {
    const sessionFolder = typeof config.getSessionFolderFor === "function"
      ? config.getSessionFolderFor(num)
      : path.join(config.sessionFolder || "auth", num);

    console.log(chalk.cyan(`🔌 Starting session for: ${num} | Folder: ${sessionFolder}`));

    // Pass session info to connection.js
    // connection.js must use sessionFolder and sessionOwner = num
    // This is what stops one user from taking another offline
    try {
      await startConnection({
        phoneNumber: num,
        sessionOwner: num,
        sessionFolder: sessionFolder,
        sessionName: num
      });
    } catch (err) {
      console.error(chalk.red(`❌ Failed to start session ${num}:`), err.message);
      // Retry this session only, in 2s
      setTimeout(() => {
        startConnection({
          phoneNumber: num,
          sessionOwner: num,
          sessionFolder: sessionFolder,
          sessionName: num
        }).catch(() => {});
      }, 2000);
    }
  }
}

// ✅ Start immediately, no delay
startAllSessions().catch(err => {
  console.error(chalk.red('❌ Failed to start:'), err.message);
  // Retry fast - 2s not 5s
  setTimeout(() => startAllSessions(), 2000);
});

process.on('uncaughtException', (e) => console.log(chalk.red('Uncaught:'), e.message));
process.on('unhandledRejection', (e) => console.log(chalk.yellow('Unhandled:'), e?.message || e));
