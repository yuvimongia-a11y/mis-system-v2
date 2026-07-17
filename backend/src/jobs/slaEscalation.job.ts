import cron from 'node-cron';
import { expenseService } from '../services/expense.service';
import { logger } from '../config/logger';

// FR-2.8 - runs daily at 06:00 server time to check SLA breaches and escalate as configured
export function scheduleSlaEscalationJob(): void {
  cron.schedule('0 6 * * *', () => {
    expenseService
      .runSlaEscalationCheck()
      .then((result) => {
        logger.info(`SLA escalation job completed. Escalated: ${result.escalatedCount}`);
      })
      .catch((err: unknown) => {
        const message = err instanceof Error ? err.message : 'Unknown error';
        logger.error(`SLA escalation job failed: ${message}`);
      });
  });
  logger.info('SLA escalation cron job scheduled (daily at 06:00)');
}
