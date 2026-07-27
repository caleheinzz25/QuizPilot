import fs from 'fs';
import path from 'path';
import { initBrowser } from './browser.js';
import { applyHighlights } from './highlighter.js';
import { processCurrentQuestion } from './quiz-solver.js';
import { logger } from './utils/logger.js';

export async function runQuizPilot(config, options = {}) {
  const { browser: browserConfig, target, highlight, behavior } = config;

  if (options.dryRun) {
    logger.info('[Dry-Run Mode] Configuration check succeeded:');
    console.log(JSON.stringify(config, null, 2));
    return;
  }

  // Ensure screenshot directory exists
  if (behavior.screenshotOnEachStep) {
    const dir = behavior.screenshotDir || 'screenshots';
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  // Check API Key at startup if AI mode is enabled
  if (config.ai && config.ai.enabled) {
    const key = process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY || config.ai.apiKey;
    if (key) {
      const masked = key.length > 8 ? `${key.substring(0, 4)}...${key.substring(key.length - 4)}` : '****';
      logger.success(`[AI Startup Check] DEEPSEEK_API_KEY detected: ${masked}`);
    } else {
      logger.warn('[AI Startup Check] DEEPSEEK_API_KEY NOT detected in environment variables!');
      logger.warn('  Silakan jalankan: export DEEPSEEK_API_KEY="sk-xxxxxxxx" di terminal.');
    }
  }

  const { browser, page } = await initBrowser(browserConfig);

  try {
    logger.info(`Navigating to target URL: ${target.url}`);
    await page.goto(target.url, { waitUntil: 'domcontentloaded' });

    // Handle Authentication if configured
    if (config.auth && config.auth.enabled) {
      logger.info('Authentication block detected in config. Filling login credentials...');
      for (const field of config.auth.fields || []) {
        if (field.selector && field.value) {
          await page.fill(field.selector, field.value);
          logger.info(`Filled selector ${field.selector}`);
        }
      }

      if (config.auth.submitSelector) {
        await Promise.all([
          page.waitForNavigation({ waitUntil: 'domcontentloaded' }).catch(() => {}),
          page.click(config.auth.submitSelector)
        ]);
        logger.success('Login form submitted.');
      }

      // Ensure browser stays on target.url if login redirected to home page
      if (target.url && !page.url().includes(target.url)) {
        logger.info(`Re-navigating to target URL after login: ${target.url}`);
        await page.goto(target.url, { waitUntil: 'domcontentloaded' });
      }

      if (config.auth.postLoginWaitSelector) {
        await page.waitForSelector(config.auth.postLoginWaitSelector, { timeout: 15000 }).catch(() => {});
      }
    } else if (target.waitForSelector) {
      await page.waitForSelector(target.waitForSelector, { timeout: 15000 }).catch(() => {});
    }

    // Execute preQuizSteps if defined in config.json
    if (config.preQuizSteps && Array.isArray(config.preQuizSteps)) {
      logger.info('Executing pre-quiz steps from config.json...');
      for (const step of config.preQuizSteps) {
        try {
          if (step.action === 'click' && step.selector) {
            await page.waitForSelector(step.selector, { timeout: 5000 });
            await page.click(step.selector);
            logger.info(`[PreStep] ${step.description || 'Clicked ' + step.selector}`);
          } else if (step.action === 'check' && step.selector) {
            await page.waitForSelector(step.selector, { timeout: 5000 });
            await page.check(step.selector).catch(() => page.click(step.selector));
            logger.info(`[PreStep] ${step.description || 'Checked ' + step.selector}`);
          }
          await page.waitForTimeout(500);
        } catch (err) {
          logger.warn(`Pre-quiz step (${step.selector}) skipped: ${err.message}`);
        }
      }
    }

    let stepCount = 0;
    let isRunning = true;

    while (isRunning) {
      stepCount++;
      logger.info(`--- Step ${stepCount} ---`);

      // Apply HTML Highlights based on config
      await applyHighlights(page, highlight);

      // Take screenshot if enabled
      if (behavior.screenshotOnEachStep) {
        const screenshotPath = path.join(
          behavior.screenshotDir || 'screenshots',
          `step_${stepCount}_${Date.now()}.png`
        );
        await page.screenshot({ path: screenshotPath, fullPage: false });
        logger.info(`Saved screenshot: ${screenshotPath}`);
      }

      // Process question
      const result = await processCurrentQuestion(page, config);

      if (result.status === 'stopped' || result.status === 'no_options') {
        logger.warn(`Automation loop ended at step ${stepCount}.`);
        isRunning = false;
      } else {
        // Wait for page transition or short delay
        await page.waitForTimeout(behavior.delayBetweenActions || 1000);
      }
    }
  } catch (err) {
    logger.error('An error occurred during execution:', err.message);
  } finally {
    logger.info('Closing browser session...');
    await browser.close();
    logger.success('QuizPilot process finished.');
  }
}
