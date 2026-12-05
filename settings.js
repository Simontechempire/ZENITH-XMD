require('dotenv').config();
try { require('./lib/renderBoost').init(); } catch (e) {}
const path = require('path');

module.exports = {
  botName: process.env.BOT_NAME || "ZENITH-XMD",
  botImage: process.env.BOT_IMAGE || "https://files.catbox.moe/2y4q3b.jpg",
  menuImage: process.env.MENU_IMAGE || "https://files.catbox.moe/2y4q3b.jpg",
  ownerName: "Simon",
  // Main Owner = Creator only. NEVER used as pairing / session number.
  ownerNumber: process.env.OWNER_NUMBER || "2348071569915",
  owner: ["2348071569915"],
  sudo: ["2348071569915"],
  allowedNumbers: ["2348071569915"],
  prefix: ".",
  version: "V2 • Peak Edition • 2026 • 365 CMD • iOS",
  sessionFolder: "auth",
  sessionName: "auth",
  port: process.env.PORT || 10000,
  PORT: process.env.PORT || 10000,
  public: true,
  pairing: true,
  publicMode: true,
  protectIp: false,
  mode: "public",
  lidSupport: true,
  hdEnabled: true,
  ptvEnabled: true,
  editEnabled: true,
  newsletterEnabled: true,
  pollV2Enabled: true,
  callLinkEnabled: true,
  disappear90Enabled: true,
  autoread: true,
  autostatus: true,
  autovv: true,
  autolike: true,
  autoreact: true,
  autotyping: true,
  autorecording: true,
  autopresence: true,
  autoreply: true,
  anticall: true,
  antidelete: true,
  antiviewonce: true,
  caption: "© 2026 ZENITH-XMD PEAK",
  footer: "⚡ Powered by Simon",
  menuType: "image",
  mess: {
    owner: "👑 Owner only command - Simon only!",
    group: "👥 Group only command!",
    admin: "⛔ Only group admin are authorised to use this commands",
    botAdmin: "🤖 Make bot admin first!",
    premium: "💎 Premium only!",
    wait: "⏳ ZENITH-XMD processing...",
    link: "❌ This is not a valid link!",
    error: "❌ Error! Try again later",
    banned: "⛔ You are banned from using bot",
    done: "✅ Successful"
  },
  cleanNumber: function(num) {
    if (!num) return "";
    return String(num).split(":")[0].split("@")[0].replace(/[^0-9]/g, "");
  },
  isMainOwner: function(num) {
    const cleaned = this.cleanNumber(num);
    const mainOwners = [...this.owner, ...this.sudo, ...this.allowedNumbers, this.ownerNumber].map(n => this.cleanNumber(n));
    return mainOwners.includes(cleaned);
  },
  // FIXED: Session owner is ALWAYS owner of that session. Bot never says "not my owner" to linker.
  isOwnerForSession: function(senderNumber, sessionOwnerNumber) {
    const sender = this.cleanNumber(senderNumber);
    if (this.isMainOwner(sender)) return true;
    if (sessionOwnerNumber && sender === this.cleanNumber(sessionOwnerNumber)) return true;
    return false;
  },
  getSessionFolderFor: function(sessionOwnerNumber) {
    if (!sessionOwnerNumber) return this.sessionFolder;
    const cleaned = this.cleanNumber(sessionOwnerNumber);
    if (!cleaned) return this.sessionFolder;
    return path.join(this.sessionFolder, cleaned);
  }
};
