import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './env';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'MIS — Expense & Asset Management API',
      version: '2.0.0',
      description:
        'REST API for the Management Information System covering expense reimbursement ' +
        '(L1/L2 approval workflow), company asset lifecycle management, reporting/analytics, ' +
        'and administration.',
    },
    servers: [{ url: env.API_BASE_URL, description: 'API server' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: 'Auth', description: 'Authentication & session management' },
      { name: 'Users', description: 'User & department administration' },
      { name: 'Expenses', description: 'Expense claims, L1/L2 approval workflow' },
      { name: 'Assets', description: 'Company asset lifecycle management' },
      { name: 'Reports', description: 'Reporting & analytics' },
      { name: 'Notifications', description: 'In-app notifications' },
    ],
  },
  apis: ['./src/routes/*.ts', './dist/routes/*.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
