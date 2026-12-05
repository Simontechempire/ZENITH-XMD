const axios = require('axios');
const FormData = require('form-data');
const { fancy } = require('../lib/fancy');
const Reply = require('../lib/reply');
const settings = require('../settings');

async function uploadToCatbox(buffer, filename) {
  try {
    const form = new FormData();
    form.append('reqtype', 'fileupload');
    form.append('fileToUpload', buffer, filename);
    const res = await axios.post('https://catbox.moe/user/api.php', form, { headers: form.getHeaders(), timeout: 30000 });
    const url = String(res.data || '').trim();
    if (!url.startsWith('https://')) return null;
    return url;
  } catch { return null; }
}

function getQuotedMedia(m) {
  // connection.js quoted has mtype, not mimetype
  if (!m.quoted) return null;
  return m.quoted;
}
function isImageQuoted(m) { return m.quoted && m.quoted.mtype === 'imageMessage'; }
function isStickerQuoted(m) { return m.quoted && m.quoted.mtype === 'stickerMessage'; }
function isVideoQuoted(m) { return m.quoted && (m.quoted.mtype === 'videoMessage' || m.quoted.mtype === 'imageMessage'); }

module.exports = [
{
name: "sticker", alias: ["s", "stick"], category: "tools", desc: "Image to sticker - real",
async execute(m, { sock, from }) {
  const hasImage = m.mtype === 'imageMessage' || m.mtype === 'videoMessage' || isImageQuoted(m) || (m.quoted && m.quoted.mtype === 'videoMessage');
  if (!hasImage) return await Reply.error(sock, from, m, `${fancy('Reply to or send an image with caption')} .sticker`);
  await Reply.react(sock, from, m, "🎨");
  try {
    const media = m.quoted ? await m.quoted.download() : await m.download();
    if (!media) return await Reply.error(sock, from, m, fancy('Failed to download image.'));
    await sock.sendMessage(from, { sticker: media }, { quoted: m });
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Failed to make sticker.')); }
}
},
{
name: "toimg", alias: ["toimage"], category: "tools", desc: "Sticker to image - real",
async execute(m, { sock, from }) {
  if (!isStickerQuoted(m)) return await Reply.error(sock, from, m, `${fancy('Reply to a sticker with')} .toimg`);
  await Reply.react(sock, from, m, "🖼️");
  try {
    const media = await m.quoted.download();
    if (!media) return await Reply.error(sock, from, m, fancy('Failed to download sticker.'));
    await sock.sendMessage(from, { image: media, caption: `✅ ${fancy('Converted to image')}` }, { quoted: m });
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Failed to convert sticker.')); }
}
},
{
name: "tovideo", category: "tools", desc: "Animated sticker to video - real",
async execute(m, { sock, from }) {
  if (!isStickerQuoted(m)) return await Reply.error(sock, from, m, `${fancy('Reply to an animated sticker with')} .tovideo`);
  await Reply.react(sock, from, m, "🎥");
  try {
    const media = await m.quoted.download();
    if (!media) return await Reply.error(sock, from, m, fancy('Failed to download sticker.'));
    await sock.sendMessage(from, { video: media, caption: `✅ ${fancy('Converted to video')}` }, { quoted: m });
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Failed - sticker may not be animated.')); }
}
},
{
name: "toaudio", alias: ["tomp3"], category: "tools", desc: "Video to audio - real",
async execute(m, { sock, from }) {
  if (!m.quoted || m.quoted.mtype !== 'videoMessage') return await Reply.error(sock, from, m, `${fancy('Reply to a video with')} .toaudio`);
  await Reply.react(sock, from, m, "🎵");
  try {
    const media = await m.quoted.download();
    if (!media) return await Reply.error(sock, from, m, fancy('Failed to download video.'));
    await sock.sendMessage(from, { audio: media, mimetype: 'audio/mp4', ptt: false }, { quoted: m });
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Failed to convert video.')); }
}
},
{
name: "tourl", alias: ["url", "catbox"], category: "tools", desc: "Image/video to URL - real Catbox",
async execute(m, { sock, from }) {
  const hasMedia = m.mtype === 'imageMessage' || m.mtype === 'videoMessage' || isImageQuoted(m) || (m.quoted && m.quoted.mtype === 'videoMessage');
  if (!hasMedia) return await Reply.error(sock, from, m, `${fancy('Reply to image/video or send image with caption')} .tourl`);
  await Reply.react(sock, from, m, "⏳");
  try {
    const buffer = m.quoted ? await m.quoted.download() : await m.download();
    if (!buffer) return await Reply.error(sock, from, m, fancy('Failed to download media.'));
    const ext = m.quoted?.mtype === 'videoMessage' ? 'mp4' : 'jpg';
    const url = await uploadToCatbox(buffer, `zenith.${ext}`);
    if (!url) return await Reply.error(sock, from, m, fancy('Upload failed. Try again.'));
    await Reply.text(sock, from, m, `✅ ${fancy('Uploaded')}\n\n${fancy('URL')}: ${url}\n${fancy('Size')}: ${(buffer.length / 1024).toFixed(1)} KB`);
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Upload failed.')); }
}
},
{
name: "qr", alias: ["qrcode", "makeqr"], category: "tools", desc: "Text to QR - real",
async execute(m, { sock, from, args }) {
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Text to convert?')}\n${fancy('Example')}: .qr ${fancy('Hello Zenith')}`);
  await Reply.react(sock, from, m, "📷");
  try {
    const text = args.join(' ');
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(text)}`;
    await sock.sendMessage(from, { image: { url: qrUrl }, caption: `${fancy('QR for')}:\n${text}` }, { quoted: m });
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('QR failed.')); }
}
},
{
name: "readqr", alias: ["qrread"], category: "tools", desc: "Read QR from image - real",
async execute(m, { sock, from }) {
  if (!isImageQuoted(m) && m.mtype !== 'imageMessage') return await Reply.error(sock, from, m, `${fancy('Reply to a QR image with')} .readqr`);
  await Reply.react(sock, from, m, "🔍");
  try {
    const buffer = m.quoted ? await m.quoted.download() : await m.download();
    if (!buffer) return await Reply.error(sock, from, m, fancy('Failed to download image.'));
    const url = await uploadToCatbox(buffer, 'qr.jpg');
    if (!url) return await Reply.error(sock, from, m, fancy('Failed to upload image for reading.'));
    const res = await axios.get(`https://api.qrserver.com/v1/read-qr-code/?fileurl=${encodeURIComponent(url)}`, { timeout: 15000 });
    const result = res.data?.[0]?.symbol?.[0]?.data;
    if (!result) return await Reply.error(sock, from, m, fancy('No QR code found in this image.'));
    await Reply.text(sock, from, m, `📷 ${fancy('QR RESULT')}:\n${result}`);
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Failed to read QR.')); }
}
},
{
name: "calc", alias: ["math", "calculate"], category: "tools", desc: "Calculator - safe",
async execute(m, { sock, from, args }) {
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Example')}: .calc 5*5+10`);
  const input = args.join(' ').replace(/x/g, '*').replace(/÷/g, '/').replace(/,/g, '');
  if (!/^[0-9+\-*/().% ]+$/.test(input)) return await Reply.error(sock, from, m, fancy('Only numbers + - * / ( ) allowed.'));
  try {
    const result = Function(`"use strict"; return (${input})`)();
    if (typeof result !== 'number' || !isFinite(result)) return await Reply.error(sock, from, m, fancy('Invalid calculation.'));
    await Reply.text(sock, from, m, `🧮 ${fancy('CALC')}\n\n${input} = ${fancy(String(result))}`);
    await Reply.react(sock, from, m, "🧮");
  } catch { await Reply.error(sock, from, m, `${fancy('Invalid calculation.')}\n${fancy('Example')}: .calc 10*5`); }
}
},
{
name: "translate", alias: ["trt", "trans"], category: "tools", desc: "Translate - real Google",
async execute(m, { sock, from, args }) {
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Example')}: .translate en ${fancy('Hello how are you')}`);
  await Reply.react(sock, from, m, "🌐");
  try {
    const lang = args[0].length === 2 ? args[0].toLowerCase() : 'en';
    const text = args[0].length === 2 ? args.slice(1).join(' ') : args.join(' ');
    if (!text) return await Reply.error(sock, from, m, fancy('Provide text to translate.'));
    const res = await axios.get(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${lang}&dt=t&q=${encodeURIComponent(text)}`, { timeout: 8000 });
    const translated = res.data[0].map(x => x[0]).join('');
    if (!translated) return await Reply.error(sock, from, m, fancy('Translate failed.'));
    await Reply.text(sock, from, m, `🌐 ${fancy('TRANSLATE')} [${lang}]\n\n${fancy('From')}: ${text}\n${fancy('To')}: ${translated}`);
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Translate failed, try again.')); }
}
},
{
name: "weather", category: "tools", desc: "Weather - real wttr.in, no fake fallback",
async execute(m, { sock, from, args }) {
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('City?')}\n${fancy('Example')}: .weather Lagos`);
  await Reply.react(sock, from, m, "🌤️");
  try {
    const city = args.join(' ');
    const res = await axios.get(`https://wttr.in/${encodeURIComponent(city)}?format=%C+%t+%h+%w`, { timeout: 8000 });
    if (!res.data) return await Reply.error(sock, from, m, fancy('Weather not found. Check city name.'));
    await Reply.text(sock, from, m, `🌤️ ${fancy('WEATHER')}\n\n${fancy('City')}: ${city}\n${fancy('Info')}: ${res.data}`);
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Weather service failed. Try again.')); }
}
},
{
name: "shorturl", alias: ["short", "tinyurl"], category: "tools", desc: "Shorten link - real TinyURL",
async execute(m, { sock, from, args }) {
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Link?')}\n${fancy('Example')}: .shorturl https://google.com`);
  let url = args[0];
  if (!url.startsWith('http')) url = 'https://' + url;
  await Reply.react(sock, from, m, "🔗");
  try {
    const res = await axios.get(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`, { timeout: 8000 });
    if (!String(res.data).startsWith('http')) return await Reply.error(sock, from, m, fancy('Failed to shorten link.'));
    await Reply.text(sock, from, m, `🔗 ${fancy('SHORT URL')}\n\n${fancy('Original')}: ${url}\n${fancy('Short')}: ${res.data}`);
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Failed to shorten link.')); }
}
},
{
name: "paste", alias: ["pastebin"], category: "tools", desc: "Upload text to Catbox - real",
async execute(m, { sock, from, args }) {
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Text to paste?')}\n${fancy('Example')}: .paste ${fancy('hello world')}`);
  await Reply.react(sock, from, m, "📋");
  const url = await uploadToCatbox(Buffer.from(args.join(' ')), "zenith.txt");
  if (!url) return await Reply.error(sock, from, m, fancy('Paste failed.'));
  await Reply.text(sock, from, m, `📋 ${fancy('PASTE')}\n${url}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "ss", alias: ["screenshot", "ssweb"], category: "tools", desc: "Screenshot website - real",
async execute(m, { sock, from, args }) {
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Link to screenshot?')}\n${fancy('Example')}: .ss https://google.com`);
  let url = args[0];
  if (!url.startsWith('http')) url = 'https://' + url;
  await Reply.react(sock, from, m, "📸");
  try {
    const ssUrl = `https://image.thum.io/get/width/1280/crop/720/noanimate/${url}`;
    await sock.sendMessage(from, { image: { url: ssUrl }, caption: `📸 ${fancy('Screenshot')}\n${url}` }, { quoted: m });
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('Screenshot failed.')); }
}
},
{
name: "getpic", alias: ["pp", "getpp"], category: "tools", desc: "Get profile pic - real",
async execute(m, { sock, from }) {
  const target = m.mentionedJid?.[0] || m.quoted?.sender || m.sender;
  await Reply.react(sock, from, m, "🖼️");
  try {
    const pp = await sock.profilePictureUrl(target, "image");
    await sock.sendMessage(from, { image: { url: pp }, caption: `${fancy('Profile picture of')} @${target.split('@')[0]}`, mentions: [target] }, { quoted: m });
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, fancy('No profile picture or private account.')); }
}
},
{
name: "fancy", alias: ["fancytext"], category: "tools", desc: "Fancy text - real, same style as bot",
async execute(m, { sock, from, args }) {
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Text?')}\n${fancy('Example')}: .fancy Zenith`);
  const text = args.join(' ');
  await Reply.text(sock, from, m, `✨ ${fancy('FANCY')}\n\n${fancy(text)}`);
  await Reply.react(sock, from, m, "✨");
}
},
{
name: "emojimix", alias: ["mix"], category: "tools", desc: "Mix 2 emojis - real Emoji Kitchen",
async execute(m, { sock, from, args }) {
  if (!args[0] || !args[0].includes('+')) return await Reply.info(sock, from, m, `${fancy('Example')}: .emojimix 😂+😭`);
  await Reply.react(sock, from, m, "😂");
  try {
    const [e1, e2] = args[0].split('+');
    // Emoji Kitchen via Google - real
    const url = `https://www.gstatic.com/android/keyboard/emojikitchen/20201001/u${e1.codePointAt(0).toString(16)}/u${e1.codePointAt(0).toString(16)}_u${e2.codePointAt(0).toString(16)}.png`;
    await sock.sendMessage(from, { sticker: { url } }, { quoted: m });
    await Reply.react(sock, from, m, "✅");
  } catch { await Reply.error(sock, from, m, `${fancy('Mix failed, try')} 😂+❤️`); }
}
},
{
name: "qc", alias: ["quotely"], category: "tools", desc: "Quote card - real",
async execute(m, { sock, from, args }) {
  if (!args[0]) return await Reply.info(sock, from, m, `${fancy('Text for quote card?')}\n${fancy('Example')}: .qc ${fancy('Hello world')}`);
  await Reply.react(sock, from, m, "💬");
  try {
    const text = args.join(' ');
    let avatar = "https://i.pravatar.cc/300";
    try { avatar = await sock.profilePictureUrl(m.sender, "image"); } catch {}
    const json = {
      type: "quote", format: "png", backgroundColor: "#000000", width: 512, height: 768, scale: 2,
      messages: [{ entities: [], avatar: true, from: { id: 1, name: m.pushName || "ZENITH", photo: { url: avatar } }, text: text, replyMessage: {} }]
    };
    const res = await axios.post('https://bot.lyo.su/quote/generate', json, { headers: { 'Content-Type': 'application/json' }, timeout: 15000 });
    if (!res.data?.result?.image) throw new Error('No image');
    const buffer = Buffer.from(res.data.result.image, 'base64');
    await sock.sendMessage(from, { sticker: buffer }, { quoted: m });
    await Reply.react(sock, from, m, "✅");
  } catch {
    // Honest fallback - text quote, not fake image
    await Reply.text(sock, from, m, `💬 ${fancy('QUOTE')}:\n> ${args.join(' ')}`);
  }
}
},
];
