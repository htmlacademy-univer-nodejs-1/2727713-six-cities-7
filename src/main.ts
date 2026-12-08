import 'reflect-metadata';
import { Application } from './rest/application.js';
import { createContainer } from './rest/container.js';
import { Logger } from './shared/libs/logger/logger.js';

const container = createContainer(process.argv.includes('--pretty'));

try {
  await container.get(Application).init();
} catch (error) {
  container.get(Logger).error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
