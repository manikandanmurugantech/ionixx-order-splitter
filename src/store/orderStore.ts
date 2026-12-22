import { Order } from '../domain/types';

/**
 * In-memory order store. Data is intentionally not persisted,
 * so it does not survive an application restart.
 */
export class OrderStore {
  private readonly orders = new Map<string, Order>();

  save(order: Order): Order {
    this.orders.set(order.id, order);
    return order;
  }

  findById(id: string): Order | undefined {
    return this.orders.get(id);
  }

  /** Returns orders newest first, optionally filtered by partner. */
  list(filter: { partnerId?: string } = {}): Order[] {
    return [...this.orders.values()]
      .filter((o) => !filter.partnerId || o.partnerId === filter.partnerId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  clear(): void {
    this.orders.clear();
  }
}
