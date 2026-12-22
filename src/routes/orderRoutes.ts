import { Router } from 'express';
import { OrderService } from '../services/orderService';
import { createOrderSchema, listOrdersQuerySchema } from '../services/schemas';
import { ValidationError } from '../utils/errors';

/**
 * Routes mounted at /api/v1/orders
 *
 * POST /api/v1/orders          Split a portfolio amount into orders and schedule execution
 * GET  /api/v1/orders          List historic orders (optional ?partnerId=)
 * GET  /api/v1/orders/:id      Get one order
 */
export function orderRoutes(service: OrderService): Router {
  const router = Router();

  router.post('/', async (req, res, next) => {
    try {
      const parsed = createOrderSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError('Invalid order request', parsed.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })));
      }
      const order = await service.createOrder(parsed.data);
      res.status(201).location(`/api/v1/orders/${order.id}`).json(order);
    } catch (err) {
      next(err);
    }
  });

  router.get('/', (req, res, next) => {
    try {
      const query = listOrdersQuerySchema.safeParse(req.query);
      if (!query.success) {
        throw new ValidationError('Invalid query parameters', query.error.issues);
      }
      res.json({ data: service.listOrders(query.data.partnerId) });
    } catch (err) {
      next(err);
    }
  });

  router.get('/:id', (req, res, next) => {
    try {
      res.json(service.getOrder(req.params.id));
    } catch (err) {
      next(err);
    }
  });

  return router;
}
