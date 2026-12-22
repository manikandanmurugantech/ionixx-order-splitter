import express, { Express } from 'express';
import { AppConfig } from './config';
import { errorHandler } from './middleware/errorHandler';
import { responseTimer } from './middleware/responseTimer';
import { orderRoutes } from './routes/orderRoutes';
import { OrderService } from './services/orderService';
import { OrderStore } from './store/orderStore';

export interface AppDependencies {
  config: AppConfig;
  store?: OrderStore;
  now?: () => Date;
  log?: (line: string) => void;
}

export function createApp(deps: AppDependencies): Express {
  const store = deps.store ?? new OrderStore();
  const service = new OrderService(deps.config, store, deps.now);

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use(responseTimer(deps.log));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/v1/orders', orderRoutes(service));

  app.use((_req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
  });
  app.use(errorHandler);

  return app;
}
