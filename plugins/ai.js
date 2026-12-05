const { fancy } = require('../lib/fancy');
const Reply = require('../lib/reply');
const { askGroq } = require('../lib/groq');
const settings = require('../settings');

async function runAI(m, sock, from, args, systemPrompt, reactEmoji, label) {
  const prompt = args.join(' ').trim();
  if (!prompt) {
    await Reply.react(sock, from, m, "❌");
    return await Reply.error(sock, from, m, `${fancy(label)}: ${fancy('Please provide a question.')}\n${fancy('Example')}: .${label.toLowerCase()} ${fancy('Who is Simon?')}`);
  }

  await Reply.react(sock, from, m, reactEmoji);
  const loading = await Reply.text(sock, from, m, `🤖 ${fancy('Thinking')}...`);

  try {
    const answer = await askGroq(prompt, systemPrompt);
    const text = `╭━━━〘 🤖 ${fancy(label)} 〙━━━
│
${answer}
│
╰━━━━━━━━━━━━━━━━━━━━━
> ✦ ${fancy(settings.botName)} • ${fancy('ECLIPSE PRIME')} ✦`;

    await Reply.edit(sock, from, loading.key, text);
    await Reply.react(sock, from, m, "✅");
  } catch (e) {
    await Reply.react(sock, from, m, "❌");
    if (e.message.includes('GROQ_API_KEY')) {
      await Reply.edit(sock, from, loading.key, `❌ ${fancy('Groq API key is not set.')}\n${fancy('Add GROQ_API_KEY in Render Environment and redeploy.')}`);
    } else {
      await Reply.edit(sock, from, loading.key, `❌ ${fancy('AI request failed. Please try again.')}`);
    }
  }
}

module.exports = [
{
name: "gpt", alias: ["chatgpt"], category: "ai", desc: "Ask Groq AI - GPT style",
async execute(m, { sock, from, args }) {
  await runAI(m, sock, from, args, 'You are ZENITH-XMD GPT. Answer clearly in clean English.', "🤖", "GPT");
}
},
{
name: "gpt4", category: "ai", desc: "Ask Groq AI - Advanced",
async execute(m, { sock, from, args }) {
  await runAI(m, sock, from, args, 'You are ZENITH-XMD GPT-4. Give detailed, accurate answers in clean English.', "🧠", "GPT-4");
}
},
{
name: "gemini", category: "ai", desc: "Ask Groq AI - Gemini style",
async execute(m, { sock, from, args }) {
  await runAI(m, sock, from, args, 'You are ZENITH-XMD Gemini. Answer in a helpful, friendly way in clean English.', "♊", "GEMINI");
}
},
{
name: "llama", category: "ai", desc: "Ask Llama via Groq",
async execute(m, { sock, from, args }) {
  await runAI(m, sock, from, args, 'You are Meta Llama, running on Groq. Answer clearly in clean English.', "🦙", "LLAMA");
}
},
{
name: "mistral", category: "ai", desc: "Ask Mistral style via Groq",
async execute(m, { sock, from, args }) {
  await runAI(m, sock, from, args, 'You are Mistral AI. Answer precisely and clearly in clean English.', "🌬️", "MISTRAL");
}
},
{
name: "blackbox", category: "ai", desc: "Coding help via Groq",
async execute(m, { sock, from, args }) {
  await runAI(m, sock, from, args, 'You are Blackbox, an expert coding assistant. Give clean code with short explanation. No pidgin.', "📦", "BLACKBOX");
}
},
{
name: "ai", category: "ai", desc: "Ask ZENITH AI via Groq",
async execute(m, { sock, from, args }) {
  await runAI(m, sock, from, args, 'You are ZENITH-XMD AI, built by Simon. Answer clearly in clean English.', "🤖", "ZENITH AI");
}
},
{
name: "bot", alias: ["zenithai"], category: "ai", desc: "Chat with ZENITH AI via Groq",
async execute(m, { sock, from, args }) {
  await runAI(m, sock, from, args, 'You are ZENITH-XMD bot by Simon. Be helpful and friendly. Clean English only.', "🏔️", "ZENITH BOT");
}
},
{
name: "imagine", alias: ["dalle", "aiimage"], category: "ai", desc: "Image generation - not available via Groq",
async execute(m, { sock, from, args }) {
  await Reply.react(sock, from, m, "🎨");
  const prompt = args.join(' ').trim();
  if (!prompt) {
    return await Reply.error(sock, from, m, `${fancy('Please provide an image prompt.')}\n${fancy('Example')}: .imagine ${fancy('cat in space')}`);
  }
  // Groq does not generate images. No fake image.
  await Reply.text(sock, from, m, `🎨 ${fancy('Image generation is not available via Groq.')}\n\n${fancy('Your prompt')}: ${prompt}\n\n${fancy('Use')} .ai ${fancy('to describe this image in text instead.')}`);
  await Reply.react(sock, from, m, "✅");
}
},
{
name: "flux", category: "ai", desc: "Image generation - not available via Groq",
async execute(m, { sock, from, args }) {
  await Reply.react(sock, from, m, "🎨");
  const prompt = args.join(' ').trim();
  if (!prompt) {
    return await Reply.error(sock, from, m, `${fancy('Please provide a prompt.')}`);
  }
  await Reply.text(sock, from, m, `🎨 ${fancy('Flux image generation is not available via Groq.')}\n\n${fancy('Your prompt')}: ${prompt}`);
  await Reply.react(sock, from, m, "✅");
}
},
];
