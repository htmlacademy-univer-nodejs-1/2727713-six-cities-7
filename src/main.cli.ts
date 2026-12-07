#!/usr/bin/env node
import 'reflect-metadata';
import { CLIApplication, GenerateCommand, HelpCommand, ImportCommand, VersionCommand } from './cli/index.js';
import { createContainer } from './rest/container.js';

async function bootstrap() {
  const container = createContainer(false);
  container.bind(ImportCommand).toSelf();
  const cliApplication = new CLIApplication();
  cliApplication.registerCommands([
    new HelpCommand(),
    new VersionCommand(),
    container.get(ImportCommand),
    new GenerateCommand(),
  ]);

  await cliApplication.processCommand(process.argv);
}

bootstrap().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
