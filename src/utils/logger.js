import chalk from 'chalk';

export const logger = {
  info: (msg) => console.log(`${chalk.blue('[QuizPilot INFO]')} ${msg}`),
  success: (msg) => console.log(`${chalk.green('[QuizPilot SUCCESS]')} ${msg}`),
  warn: (msg) => console.log(`${chalk.yellow('[QuizPilot WARN]')} ${msg}`),
  error: (msg, err = '') => console.log(`${chalk.red('[QuizPilot ERROR]')} ${msg}`, err),
  quiz: (question, options = []) => {
    console.log('\n' + chalk.bgCyan.black.bold(' QUESTION ') + ' ' + chalk.bold(question));
    if (options.length > 0) {
      console.log(chalk.gray('Options:'));
      options.forEach((opt, idx) => {
        console.log(`  ${chalk.yellow(idx + 1)}. ${opt}`);
      });
    }
    console.log('');
  }
};
