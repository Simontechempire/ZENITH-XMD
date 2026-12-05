// ZENITH-XMD • ECLIPSE PRIME • VV - Real ViewOnce Saver
const { downloadMediaMessage, downloadContentFromMessage } = require('@whiskeysockets/baileys');
const pino = require('pino');
const { fancy } = require('../lib/fancy');
const Reply = require('../lib/reply');
const settings = require('../settings');

// Get VV info WITHOUT stripping wrapper - wrapper is needed for download
function getVV(m) {
  const ctx = m.message?.extendedTextMessage?.contextInfo;
  const quoted = ctx?.quotedMessage;
  if (quoted) {
    // quoted is like { viewOnceMessageV2: { message: { imageMessage } } }
    const wrapper = quoted.viewOnceMessage || quoted.viewOnceMessageV2 || quoted.viewOnceMessageV2Extension;
    if (wrapper) {
      const inner = wrapper.message || wrapper;
      const type = Object.keys(inner)[0];
      if (type === 'imageMessage' || type === 'videoMessage' || type === 'audioMessage') {
        return { wrapper: quoted, inner, type, caption: inner[type]?.caption || "" };
      }
    }
    // Direct VV without wrapper - imageMessage with viewOnce: true
    const directType = Object.keys(quoted)[0];
    if (quoted[directType]?.viewOnce) {
      return { wrapper: quoted, inner: quoted, type: directType, caption: quoted[directType]?.caption || "" };
    }
  }
  // Current message is VV itself
  const curWrapper = m.message?.viewOnceMessage || m.message?.viewOnceMessageV2 || m.message?.viewOnceMessageV2Extension;
  if (curWrapper) {
    const inner = curWrapper.message || curWrapper;
    const type = Object.keys(inner)[0];
    if (type === 'imageMessage' || type === 'videoMessage' || type === 'audioMessage') {
      return { wrapper: m.message, inner, type, caption: inner[type]?.caption || "", isCurrent: true };
    }
  }
  return null;
}

async function downloadVV(m, sock, from, vv) {
  const logger = pino({ level: "silent" });
  const opts = { logger, reuploadRequest: sock.updateMediaMessage };

  // Method 1: m.quoted.download() from connection.js - works if connection.js is fixed
  if (m.quoted && typeof m.quoted.download === 'function' && !vv.isCurrent) {
    try {
      const buf = await m.quoted.download();
      if (buf && buf.length > 0) return buf;
    } catch (e) { console.log('VV method 1 fail:', e.message); }
  }

  // Method 2: Fake message with FULL quoted wrapper - DO NOT unwrap
  try {
    const ctx = m.message?.extendedTextMessage?.contextInfo;
    if (ctx?.quotedMessage) {
      const fake = {
        key: { remoteJid: from, id: ctx.stanzaId, participant: ctx.participant, fromMe: false },
        message: ctx.quotedMessage // Keep full wrapper here
      };
      const buf = await downloadMediaMessage(fake, 'buffer', {}, opts);
      if (buf && buf.length > 0) return buf;
    }
  } catch (e) { console.log('VV method 2 fail:', e.message); }

  // Method 3: Direct content stream from inner media - last resort
  try {
    const media = vv.inner[vv.type];
    if (media) {
      const stream = await downloadContentFromMessage(media, vv.type === 'videoMessage' ? 'video' : vv.type === 'audioMessage' ? 'audio' : 'image');
      let buf = Buffer.from([]);
      for await (const chunk of stream) buf = Buffer.concat([buf, chunk]);
      if (buf.length > 0) return buf;
    }
  } catch (e) { console.log('VV method 3 fail:', e.message); }

  return null;
}

async function sendVV(m, { sock, from }, onlyType = null) {
  const vv = getVV(m);
  if (!vv) {
    await Reply.react(sock, from, m, "❌");
    return await Reply.error(sock, from, m, `${fancy('Reply to a View Once message first.')}\n${fancy('Usage')}: ${fancy('Reply to VV photo/video with')} .vv`);
  }
  if (onlyType && !vv.type.includes(onlyType)) {
    return await Reply.error(sock, from, m, `${fancy('This View Once is')} ${vv.type}, ${fancy('not')} ${onlyType}. ${fancy('Use')} .vv ${fancy('for all types.')}`);
  }

  await Reply.react(sock, from, m, "👁️");
  const buf = await downloadVV(m, sock, from, vv);
  if (!buf) {
    await Reply.react(sock, from, m, "❌");
    return await Reply.error(sock, from, m, `${fancy('Failed to download View Once.')}\n${fancy('Possible reasons:')}\n• ${fancy('Sender already opened it')}\n• ${fancy('Media expired on WhatsApp server')}\n• ${fancy('Bot was not in chat when it was sent')}`);
  }

  const caption = `✅ ${fancy('VIEW ONCE SAVED')}\n${fancy('Type')}: ${vv.type}\n${vv.caption ? `${fancy('Caption')}: ${vv.caption}` : ''}`;
  try {
    if (vv.type === 'imageMessage') await sock.sendMessage(from, { image: buf, caption }, { quoted: m });
    else if (vv.type === 'videoMessage') await sock.sendMessage(from, { video: buf, caption }, { quoted: m });
    else if (vv.type === 'audioMessage') await sock.sendMessage(from, { audio: buf, mimetype: 'audio/mp4', ptt: true }, { quoted: m });
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Failed to send View Once media.')); }
}

module.exports = [
{
  name: 'vv', alias: ['viewonce', 'saveview'], category: 'vv', desc: 'Save ViewOnce - reply to VV',
  execute: async (m, ctx) => { return sendVV(m, ctx); }
},
{
  name: 'vvimage', category: 'vv', desc: 'Save VV photo only',
  execute: async (m, ctx) => { return sendVV(m, ctx, 'image'); }
},
{
  name: 'vvvideo', category: 'vv', desc: 'Save VV video only',
  execute: async (m, ctx) => { return sendVV(m, ctx, 'video'); }
},
{
  name: 'vvaudio', category: 'vv', desc: 'Save VV audio only',
  execute: async (m, ctx) => { return sendVV(m, ctx, 'audio'); }
},
{
  name: 'vvinfo', category: 'vv', desc: 'Show VV info',
  execute: async (m, { sock, from }) => {
    const vv = getVV(m);
    if (!vv) return await Reply.error(sock, from, m, fancy('Reply to a View Once message to see info.'));
    await Reply.text(sock, from, m, `👁️ ${fancy('VIEW ONCE INFO')}\n\n${fancy('Type')}: ${vv.type}\n${fancy('Caption')}: ${vv.caption || fancy('No caption')}\n${fancy('Mimetype')}: ${vv.inner[vv.type]?.mimetype || fancy('Unknown')}\n\n${fancy('Use')} .vv ${fancy('to save it.')}`);
    await Reply.react(sock, from, m, "👁️");
  }
},
{
  name: 'vvhelp', alias: ['vvstatus'], category: 'vv', desc: 'VV help',
  execute: async (m, { sock, from, prefix }) => {
    const p = prefix || '.';
    await Reply.text(sock, from, m, `👁️ ${fancy('VIEW ONCE SAVER')}\n\n${p}vv - ${fancy('Save any View Once')}\n${p}vvimage - ${fancy('Save photo only')}\n${p}vvvideo - ${fancy('Save video only')}\n${p}vvaudio - ${fancy('Save audio only')}\n${p}vvinfo - ${fancy('Show View Once info')}\n\n${fancy('IMPORTANT')}:\n• ${fancy('Reply to the View Once message, do not open it first')}\n• ${fancy('If you open it first, it will disappear')}\n• ${fancy('Bot must be in the same chat')}`);
    await Reply.react(sock, from, m, "👁️");
  }
},
];
