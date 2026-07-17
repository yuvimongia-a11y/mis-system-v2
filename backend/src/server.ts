import app from './app';
import { env } from './config/env';
import { logger } from './config/logger';
import { scheduleSlaEscalationJob } from './jobs/slaEscalation.job';
import prisma from './config/prisma';

async function main(): Promise<void> {
  await prisma.$connect();
  logger.info('Database connected');

  scheduleSlaEscalationJob();

  app.listen(env.PORT, () => {
    logger.info(`MIS API server running on port ${env.PORT} [${env.NODE_ENV}]`);
    logger.info(`Swagger docs available at ${env.API_BASE_URL}/api/docs`);
  });
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : 'Unknown startup error';
  logger.error(`Failed to start server: ${message}`);
  process.exit(1);
});

process.on('SIGTERM', () => {
  prisma
    .$disconnect()
    .catch(() => undefined)
    .finally(() => process.exit(0));
});
