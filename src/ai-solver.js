import OpenAI from 'openai';
import { logger } from './utils/logger.js';

export async function getAIAnswer(questionText, optionsText, aiConfig = {}, images = []) {
  const apiKey = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY || aiConfig.apiKey;

  if (!apiKey) {
    logger.warn('❌ [API KEY CHECK] DEEPSEEK_API_KEY / OPENAI_API_KEY TIDAK DITEMUKAN di process.env!');
    logger.warn('   Silakan jalankan: export DEEPSEEK_API_KEY="sk-xxxxxxxx" sebelum memulai.');
    return 0;
  }

  const maskedKey = apiKey.length > 8 ? `${apiKey.substring(0, 4)}...${apiKey.substring(apiKey.length - 4)}` : '****';
  logger.success(`✅ [API KEY CHECK] API Key terdeteksi: ${maskedKey}`);

  const openai = new OpenAI({
    baseURL: aiConfig.baseURL || 'https://api.deepseek.com',
    apiKey: apiKey
  });

  const formattedOptions = optionsText.map((opt, i) => `${i + 1}. ${opt}`).join('\n');

  const systemPrompt = `You are an expert AI quiz solver.
Analyze the question and options provided by the user (including any images attached).
Select the single best answer.
Respond ONLY with a JSON object containing the 0-based index of the chosen option and a brief explanation.
Format: {"selectedIndex": <number>, "explanation": "<string>"}`;

  const userPromptText = `Question:\n${questionText}\n\nOptions:\n${formattedOptions}`;

  let userContent = userPromptText;

  if (images && images.length > 0) {
    logger.info(`Sending ${images.length} image(s) to AI for visual review...`);
    userContent = [
      { type: 'text', text: userPromptText },
      ...images.map(imgUrl => ({
        type: 'image_url',
        image_url: { url: imgUrl }
      }))
    ];
  }

  try {
    logger.info('Querying DeepSeek AI for best answer...');
    const response = await openai.chat.completions.create({
      model: aiConfig.model || 'deepseek-chat',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent }
      ],
      temperature: 0.1
    });

    const content = response.choices[0]?.message?.content?.trim() || '';
    
    // Parse JSON or extract index
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      if (typeof parsed.selectedIndex === 'number' && parsed.selectedIndex >= 0 && parsed.selectedIndex < optionsText.length) {
        logger.info(`AI Choice: Option ${parsed.selectedIndex + 1} (${optionsText[parsed.selectedIndex]})`);
        logger.info(`AI Explanation: ${parsed.explanation}`);
        return parsed.selectedIndex;
      }
    }

    // Fallback regex matching
    const digitMatch = content.match(/\b([1-9])\b/);
    if (digitMatch) {
      const idx = parseInt(digitMatch[1], 10) - 1;
      if (idx >= 0 && idx < optionsText.length) {
        return idx;
      }
    }
  } catch (err) {
    logger.error('Failed to query DeepSeek AI:', err.message);
  }

  return 0;
}
