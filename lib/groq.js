// ZENITH-XMD • ECLIPSE PRIME • Groq AI
// Real AI only - no simulation, no echo

const axios = require('axios');

async function askGroq(prompt, systemPrompt) {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not set in Render Environment');
  }

  const res = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
    model: 'llama-3.3-70b-versatile',
    messages: [
      { role: 'system', content: systemPrompt || 'You are ZENITH-XMD, a helpful AI assistant. Answer clearly in clean English. No pidgin.' },
      { role: 'user', content: prompt }
    ],
    temperature: 0.7,
    max_tokens: 1000
  }, {
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    timeout: 30000
  });

  const answer = res.data?.choices?.[0]?.message?.content;
  if (!answer) throw new Error('Empty response from Groq');
  return answer.trim();
}

module.exports = { askGroq };
