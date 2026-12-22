import { randomUUID } from 'crypto';
import { AppConfig } from '../config';
import { splitOrder } from '../domain/orderSplitter';
import { nextExecutionTime } from '../domain/marketSchedule';
import { Order } from '../domain/types';
import { OrderStore } from '../store/orderStore';
import { NotFoundError } from '../utils/errors';
import { timed } from '../utils/timer';
import { CreateOrderInput } from './schemas';

export class OrderService {
  constructor(
    private readonly config: AppConfig,
    private readonly store: OrderStore,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async createOrder(input: CreateOrderInput): Promise<Order> {
    return timed('createOrder', () => {
      const createdAt = this.now();
      const lines = splitOrder(input.portfolio.holdings, input.amount, {
        shareDecimalPlaces: this.config.shareDecimalPlaces,
        defaultStockPrice: this.config.defaultStockPrice,
      });

      const executeAt = nextExecutionTime(createdAt, {
        timeZone: this.config.marketTimeZone,
        openHour: this.config.marketOpenHour,
        openMinute: this.config.marketOpenMinute,
        closeHour: this.config.marketCloseHour,
        closeMinute: this.config.marketCloseMinute,
      });

      const order: Order = {
        id: randomUUID(),
        partnerId: input.partnerId,
        portfolioId: input.portfolio.id,
        portfolioName: input.portfolio.name,
        side: input.side,
        totalAmount: input.amount,
        lines,
        executeAt: executeAt.toISOString(),
        createdAt: createdAt.toISOString(),
        status: 'SCHEDULED',
      };
      return this.store.save(order);
    });
  }

  getOrder(id: string): Order {
    const order = this.store.findById(id);
    if (!order) {
      throw new NotFoundError(`Order ${id} was not found`);
    }
    return order;
  }

  listOrders(partnerId?: string): Order[] {
    return this.store.list({ partnerId });
  }
}
