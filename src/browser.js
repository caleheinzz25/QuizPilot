import { chromium, firefox, webkit } from 'playwright';
import { logger } from './utils/logger.js';

export async function initBrowser(browserConfig = {}) {
  const engineName = (browserConfig.engine || 'chromium').toLowerCase();
  const engineMap = { chromium, firefox, webkit };

  const selectedEngine = engineMap[engineName] || chromium;

  logger.info(`Launching browser engine: ${engineName} (Headless: ${browserConfig.headless ?? false})`);

  const launchOptions = {
    headless: browserConfig.headless ?? false,
    slowMo: browserConfig.slowMo || 0,
    viewport: browserConfig.viewport || { width: 1280, height: 800 },
    userAgent: browserConfig.userAgent || 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
    extraHTTPHeaders: browserConfig.headers || {
      'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7'
    }
  };

  if (browserConfig.executablePath) {
    launchOptions.executablePath = browserConfig.executablePath;
    logger.info(`Using custom browser executable: ${browserConfig.executablePath}`);
  }

  if (browserConfig.args) {
    launchOptions.args = browserConfig.args;
  }

  if (browserConfig.userDataDir) {
    logger.info(`Launching persistent context with user data dir: ${browserConfig.userDataDir}`);
    const context = await selectedEngine.launchPersistentContext(browserConfig.userDataDir, launchOptions);
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', { get: () => false });
    });
    const page = context.pages().length > 0 ? context.pages()[0] : await context.newPage();
    return { browser: context, context, page };
  }

  const browser = await selectedEngine.launch({
    headless: launchOptions.headless,
    slowMo: launchOptions.slowMo,
    executablePath: launchOptions.executablePath,
    args: launchOptions.args
  });

  const context = await browser.newContext({
    viewport: launchOptions.viewport,
    userAgent: launchOptions.userAgent,
    extraHTTPHeaders: launchOptions.extraHTTPHeaders
  });

  // Inject anti-bot stealth bypass
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
  });

  const page = await context.newPage();

  return { browser, context, page };
}
