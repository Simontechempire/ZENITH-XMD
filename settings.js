require('dotenv').config();

// ⚡ RENDER SPEED BOOST
try { require('./lib/renderBoost').init(); } catch (e) {}

const path = require('path');

module.exports = {
  // ===== CORE BRANDING =====
  botName: process.env.BOT_NAME || "ZENITH-XMD",
  botImage: process.env.BOT_IMAGE || "https://files.catbox.moe/2y4q3b.jpg",
  menuImage: process.env.MENU_IMAGE || "https://files.catbox.moe/2y4q3b.jpg",
  ownerName: "Simon",
  ownerNumber: process.env.OWNER_NUMBER || "2348071569915",
  owner: ["2348071569915"],
  sudo: ["2348071569915"],
  allowedNumbers: ["2348071569915"],
  
  // ===== PREFIX & VERSION =====
  prefix: ".",
  version: "V2 • Peak Edition • 2026 • 365 CMD • iOS",
  sessionFolder: "auth",
  sessionName: "auth",
  port: process.env.PORT || 10000,
  PORT: process.env.PORT || 10000,

  // ===== MODES =====
  public: true,
  pairing: true,
  publicMode: true,
  protectIp: false,
  mode: "public",

  // ===== WHATSAPP LID & NEW FEATURES =====
  lidSupport: true,
  hdEnabled: true,
  ptvEnabled: true,
  editEnabled: true,
  newsletterEnabled: true,
  pollV2Enabled: true,
  callLinkEnabled: true,
  disappear90Enabled: true,

  // ===== AUTO DEFAULTS - ALL TURNED ON =====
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

  // ===== MESSAGES =====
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

  // ===== MD FIX - SEPARATE SESSION + TWO OWNER LEVELS =====
  // Main Owner = Bot Creator (you, from above)
  // Sub Owner = Person who linked THIS session only

  // Normalize a number: remove +, spaces, @s.whatsapp.net, :lid etc
  cleanNumber: function(num) {
    if (!num) return "";
    return String(num).split(":")[0].split("@")[0].replace(/[^0-9]/g, "");
  },

  // Check if a number is Main Owner
  isMainOwner: function(num) {
    const cleaned = this.cleanNumber(num);
    const mainOwners = [...this.owner, ...this.sudo, ...this.allowedNumbers, this.ownerNumber].map(n => this.cleanNumber(n));
    return mainOwners.includes(cleaned);
  },

  // Check if a number is owner for THIS session
  // sessionOwner = the number that linked this session (Sub Owner)
  // Returns true if Main Owner OR Sub Owner of this session
  isOwnerForSession: function(senderNumber, sessionOwnerNumber) {
    const sender = this.cleanNumber(senderNumber);
    if (this.isMainOwner(sender)) return true;
    if (sessionOwnerNumber && sender === this.cleanNumber(sessionOwnerNumber)) return true;
    return false;
  },

  // Get separate session folder for each linked user
  // Base is still "auth", but each user gets auth/<their-number>
  // Example: auth/2348071569915 , auth/2348000000000
  // This is what stops one user from taking another user offline
  getSessionFolderFor: function(sessionOwnerNumber) {
    if (!sessionOwnerNumber) return this.sessionFolder;
    const cleaned = this.cleanNumber(sessionOwnerNumber);
    if (!cleaned) return this.sessionFolder;
    return path.join(this.sessionFolder, cleaned);
  }
};
