import { loadConfig } from './utils/config-loader.js';
import { runQuizPilot } from './runner.js';
import { logger } from './utils/logger.js';

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    configPath: 'config.json',
    dryRun: false
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--config' || args[i] === '-c') {
      options.configPath = args[i + 1] || 'config.json';
      i++;
    } else if (args[i] === '--dry-run') {
      options.dryRun = true;
    }
  }

  return options;
}

async function main() {
  logger.info('Starting QuizPilot Browser Automation...');
  const options = parseArgs();
  const config = loadConfig(options.configPath);

  await runQuizPilot(config, options);
}

main().catch((err) => {
  logger.error('Fatal error in main process:', err);
  process.exit(1);
});
