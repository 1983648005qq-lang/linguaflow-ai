require('dotenv').config();
const path = require('path');
const express = require('express');
const rateLimit = require('express-rate-limit');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.OPENAI_MODEL || 'gpt-5.4';
const MAX_INPUT_CHARS = Number(process.env.MAX_INPUT_CHARS || 12000);
const REQUESTS_PER_15_MIN = Number(process.env.RATE_LIMIT_MAX || 30);

if (!process.env.OPENAI_API_KEY) {
  console.warn('Warning: OPENAI_API_KEY is not set. API requests will fail until you add it.');
}

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: REQUESTS_PER_15_MIN,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please wait a little and try again.',
  },
});

function buildSystemPrompt({ mode, targetLanguage, tone, autoDetect, preset }) {
  const base = [
    'You are a professional multilingual editor and translator.',
    'Preserve the original meaning, important details, names, numbers, and brand terms unless the user text is clearly wrong.',
    'Return only the final answer. Do not add labels, bullet points, notes, or explanations.',
  ];

  const languageInstruction = autoDetect
    ? `First detect the source language automatically. Then produce the output in ${targetLanguage}.`
    : `Produce the output in ${targetLanguage}.`;

  const presetInstructionMap = {
    default: 'Keep the wording natural and easy to read.',
    academic: 'Use an academic style with precise wording and coherent sentence flow.',
    business: 'Use a business-ready style suitable for email, proposals, and professional communication.',
    ielts: 'Use clear, natural, mid-to-high level English that sounds human and not overly complex.',
    social: 'Use a catchy, natural style suitable for social media or short posts.',
  };

  const presetInstruction = presetInstructionMap[preset] || presetInstructionMap.default;

  if (mode === 'translate') {
    return [
      ...base,
      languageInstruction,
      'Task: translate the text faithfully, then lightly polish the result so it sounds native and publication-ready.',
      `Tone: ${tone}.`,
      presetInstruction,
    ].join(' ');
  }

  return [
    ...base,
    languageInstruction,
    'Task: rewrite and polish the text for grammar, clarity, fluency, wording, and structure.',
    `Tone: ${tone}.`,
    presetInstruction,
  ].join(' ');
}

app.get('/api/health', (_, res) => {
  res.json({ ok: true, model: MODEL, hasKey: Boolean(process.env.OPENAI_API_KEY) });
});

app.post('/api/process', apiLimiter, async (req, res) => {
  try {
    const {
      text,
      mode,
      targetLanguage,
      tone,
      autoDetect,
      preset,
    } = req.body || {};

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Please enter some text.' });
    }

    if (text.length > MAX_INPUT_CHARS) {
      return res.status(400).json({
        error: `Text is too long. Please keep it under ${MAX_INPUT_CHARS} characters for this version.`,
      });
    }

    const safeMode = mode === 'polish' ? 'polish' : 'translate';
    const safeTargetLanguage = typeof targetLanguage === 'string' && targetLanguage.trim()
      ? targetLanguage.trim()
      : 'English';
    const safeTone = typeof tone === 'string' && tone.trim() ? tone.trim() : 'natural';
    const safePreset = typeof preset === 'string' && preset.trim() ? preset.trim() : 'default';

    const response = await client.responses.create({
      model: MODEL,
      input: [
        {
          role: 'system',
          content: [
            {
              type: 'input_text',
              text: buildSystemPrompt({
                mode: safeMode,
                targetLanguage: safeTargetLanguage,
                tone: safeTone,
                autoDetect: Boolean(autoDetect),
                preset: safePreset,
              }),
            },
          ],
        },
        {
          role: 'user',
          content: [
            {
              type: 'input_text',
              text,
            },
          ],
        },
      ],
    });

    const outputText = response.output_text || 'No output returned.';

    return res.json({
      result: outputText,
      model: MODEL,
      usage: response.usage || null,
    });
  } catch (error) {
    console.error('OpenAI API error:', error);
    const status = error?.status || 500;
    const message = error?.error?.message || error?.message || 'Something went wrong.';
    return res.status(status).json({ error: message });
  }
});

app.get('*', (_, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
