import { Command } from 'commander';
import open from 'open';
import pc from 'picocolors';
import { loadArchitecture } from './loader.js';
import { runInit } from './commands/init.js';
import { startServer } from './server.js';

const program = new Command();

program
  .name('vtracework')
  .description('Visual architecture documentation, coupling & technical debt explorer')
  .version('0.1.0');

program
  .command('init')
  .description('Initialize .vtracework directory and install AI mapping skills')
  .action(async () => {
    await runInit(process.cwd());
  });

program
  .command('dev')
  .description('Start the local server and launch the visual architecture explorer')
  .option('-p, --port <number>', 'Local server port', '4444')
  .option('--no-open', 'Do not automatically open the browser')
  .action(async (options) => {
    const port = Number(options.port);
    const url = await startServer(process.cwd(), port);
    console.log(pc.green(`\n🚀 Vtracework running at ${pc.bold(url)}\n`));
    if (options.open) {
      await open(url);
    }
  });

program
  .command('validate')
  .description('Validate all JSON files in .vtracework against the schema')
  .action(async () => {
    const result = await loadArchitecture(process.cwd());

    if (result.issues.length > 0) {
      console.error(pc.red(`\n✖ Found ${result.issues.length} file(s) with validation errors:\n`));
      for (const issue of result.issues) {
        console.error(pc.yellow(`  ${issue.file}:`));
        issue.errors.forEach((e) => console.error(`    - ${e}`));
      }
      process.exit(1);
    }

    console.log(
      pc.green(`✔ Valid architecture! ${result.modules.length} module(s) loaded with zero errors.`)
    );
  });

program.parse();