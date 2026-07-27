import fs from 'fs';
import path from 'path';
import { logger } from './logger.js';

// Auto-load .env file if it exists
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const [key, ...valueParts] = trimmed.split('=');
      const val = valueParts.join('=').replace(/^["']|["']$/g, '').trim();
      if (key && !process.env[key.trim()]) {
        process.env[key.trim()] = val;
      }
    }
  }
}

export function loadConfig(configPath = 'config.json') {
  const absolutePath = path.resolve(process.cwd(), configPath);

  if (!fs.existsSync(absolutePath)) {
    logger.error(`Config file not found at: ${absolutePath}`);
    process.exit(1);
  }

  try {
    const rawData = fs.readFileSync(absolutePath, 'utf-8');
    const config = JSON.parse(rawData);

    // Validate essential fields
    if (!config.target || !config.target.url) {
      throw new Error('Config missing "target.url"');
    }
    if (!config.selectors) {
      throw new Error('Config missing "selectors" block');
    }

    logger.info(`Loaded configuration from: ${configPath}`);
    return config;
  } catch (err) {
    logger.error(`Failed to parse config file ${configPath}:`, err.message);
    process.exit(1);
  }
}
