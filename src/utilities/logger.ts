import chalk from "chalk";

function timestamp(): string {
  return new Date().toISOString();
}

export default {
  info(message: string): void {
    console.log(`${chalk.gray(timestamp())} ${chalk.cyan("[INFO]")} ${message}`);
  },
  warn(message: string): void {
    console.warn(`${chalk.gray(timestamp())} ${chalk.yellow("[WARN]")} ${message}`);
  },
  error(message: string): void {
    console.error(`${chalk.gray(timestamp())} ${chalk.red("[ERROR]")} ${message}`);
  },
  fatal(message: string): void {
    console.error(`${chalk.gray(timestamp())} ${chalk.bgRed.white("[FATAL]")} ${message}`);
  },
};
