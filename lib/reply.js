// ZENITH-XMD • ECLIPSE PRIME • New Reply System

async function text(sock, from, m, message) {
  return await sock.sendMessage(from, { text: message }, { quoted: m });
}

async function success(sock, from, m, message) {
  return await sock.sendMessage(from, { text: `✅ ${message}` }, { quoted: m });
}

async function error(sock, from, m, message) {
  return await sock.sendMessage(from, { text: `❌ ${message}` }, { quoted: m });
}

async function info(sock, from, m, message) {
  return await sock.sendMessage(from, { text: `ℹ️ ${message}` }, { quoted: m });
}

async function edit(sock, from, key, newText) {
  return await sock.sendMessage(from, { text: newText, edit: key });
}

// New: Emoji React
async function react(sock, from, m, emoji) {
  try {
    await sock.sendMessage(from, { react: { text: emoji, key: m.key } });
  } catch {}
}

module.exports = { text, success, error, info, edit, react };
