import inquirer from 'inquirer';
import { logger } from './utils/logger.js';
import { highlightSelectedItem } from './highlighter.js';
import { getAIAnswer } from './ai-solver.js';

export async function processCurrentQuestion(page, config) {
  const { selectors, behavior, manualInput, highlight, ai } = config;

  // 1. Extract Question Text & Images
  let questionText = 'Question not detected';
  let detectedImages = [];
  try {
    const qElement = await page.$(selectors.questionText);
    if (qElement) {
      questionText = (await qElement.innerText()).trim();

      // Detect images in question
      const qImgs = await qElement.$$eval('img', imgs =>
        imgs.map(img => img.src).filter(src => src && src.trim().length > 0)
      );
      detectedImages.push(...qImgs);
    }
  } catch (err) {
    logger.warn(`Could not extract question text using selector: ${selectors.questionText}`);
  }

  // 2. Extract Answer Options & Option Images
  const optionElements = await page.$$(selectors.answerOptions);
  const optionsText = [];

  for (let i = 0; i < optionElements.length; i++) {
    const text = (await optionElements[i].innerText()).trim();
    const optImgs = await optionElements[i].$$eval('img', imgs =>
      imgs.map(img => img.src).filter(src => src && src.trim().length > 0)
    );
    detectedImages.push(...optImgs);
    optionsText.push(text || `Option ${i + 1}`);
  }

  if (detectedImages.length > 0) {
    logger.info(`Detected ${detectedImages.length} image(s) in question/options: ${detectedImages.join(', ')}`);
  }

  logger.quiz(questionText, optionsText);

  if (optionElements.length === 0) {
    logger.warn('No answer options detected with current selector!');
    return { status: 'no_options' };
  }

  let selectedIndex = 0;

  // 3. Obtain Answer Choice
  if (ai && ai.enabled) {
    selectedIndex = await getAIAnswer(questionText, optionsText, ai, detectedImages);
  } else if (manualInput && manualInput.enabled) {
    const response = await inquirer.prompt([
      {
        type: 'list',
        name: 'chosenOption',
        message: 'Pilih jawaban Anda:',
        choices: optionsText.map((opt, index) => ({
          name: `${index + 1}. ${opt}`,
          value: index
        }))
      }
    ]);
    selectedIndex = response.chosenOption;
  } else if (behavior.autoAnswer) {
    logger.info('Auto-answer mode enabled. Selecting first option by default.');
    selectedIndex = 0;
  }

  // 4. Click Selected Option in Browser
  const targetElement = optionElements[selectedIndex];
  if (targetElement) {
    // Check if inside radio or click label
    const radio = await targetElement.$(selectors.radioInput || 'input[type=radio]');
    if (radio) {
      await radio.click();
    } else {
      await targetElement.click();
    }

    if (highlight && highlight.selected) {
      await highlightSelectedItem(page, targetElement, highlight.selected.style);
    }
    logger.success(`Selected option ${selectedIndex + 1}: "${optionsText[selectedIndex]}"`);
  }

  // 5. Submit or Next Action
  if (behavior.delayBetweenActions) {
    await page.waitForTimeout(behavior.delayBetweenActions);
  }

  if (behavior.manualConfirmBeforeSubmit) {
    const confirm = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'proceed',
        message: 'Lanjutkan submit / ke soal berikutnya?',
        default: true
      }
    ]);
    if (!confirm.proceed) {
      logger.warn('Proses dihentikan oleh pengguna.');
      return { status: 'stopped' };
    }
  }

  // Click Submit or Next button
  let actionBtn = await page.$(selectors.submitButton);
  if (!actionBtn) {
    actionBtn = await page.$(selectors.nextButton);
  }

  if (actionBtn) {
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'domcontentloaded' }).catch(() => {}),
      actionBtn.click()
    ]);
    logger.info('Button submit/next berhasil diklik.');
  } else {
    logger.warn('Submit / Next button tidak ditemukan.');
  }

  return { status: 'processed', questionText, selectedIndex };
}
