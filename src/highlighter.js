import { logger } from './utils/logger.js';

export async function applyHighlights(page, highlightConfig) {
  if (!highlightConfig || !highlightConfig.enabled) {
    return;
  }

  try {
    await page.evaluate((config) => {
      // Remove existing QuizPilot highlight styles if any
      const oldStyle = document.getElementById('quiz-pilot-highlight-style');
      if (oldStyle) oldStyle.remove();

      const cssRules = [];

      // Question highlights
      if (config.question && config.question.tags) {
        const questionSelector = config.question.tags.join(', ');
        cssRules.push(`${questionSelector} { ${config.question.style} }`);
      }

      // Answer option highlights
      if (config.answer && config.answer.tags) {
        const answerSelector = config.answer.tags.join(', ');
        cssRules.push(`${answerSelector} { ${config.answer.style} }`);
      }

      // Selected answer highlight
      if (config.selected && config.selected.style) {
        cssRules.push(`.quiz-pilot-selected { ${config.selected.style} }`);
      }

      const styleElement = document.createElement('style');
      styleElement.id = 'quiz-pilot-highlight-style';
      styleElement.textContent = cssRules.join('\n');
      document.head.appendChild(styleElement);
    }, highlightConfig);

    logger.info('Applied custom HTML highlight styles from config.json');
  } catch (err) {
    logger.warn(`Failed to apply highlights: ${err.message}`);
  }
}

export async function highlightSelectedItem(page, elementHandle, style) {
  try {
    await elementHandle.evaluate((el, customStyle) => {
      el.classList.add('quiz-pilot-selected');
      if (customStyle) {
        el.style.cssText += customStyle;
      }
    }, style || '');
  } catch (err) {
    // Ignore fail if element re-rendered
  }
}
