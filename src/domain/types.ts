export type OrderSide = 'BUY' | 'SELL';

export interface Holding {
  symbol: string;
  /** Percentage of the portfolio, e.g. 60 for 60%. Holdings must sum to 100. */
  weight: number;
  /** Optional market price supplied by the partner. Takes priority over the default price. */
  price?: number;
}

export interface ModelPortfolio {
  id?: string;
  name?: string;
  holdings: Holding[];
}

export interface SplitRequest {
  portfolio: ModelPortfolio;
  side: OrderSide;
  /** Total dollar amount to buy or sell. */
  amount: number;
  /** Optional partner identifier for grouping history. */
  partnerId?: string;
}

export interface OrderLine {
  symbol: string;
  weight: number;
  /** Dollar amount allocated to this stock, rounded to cents. */
  amount: number;
  /** Price per share used for the calculation. */
  price: number;
  priceSource: 'partner' | 'default';
  /** Share quantity, truncated to the configured decimal places. */
  quantity: number;
}

export interface Order {
  id: string;
  partnerId?: string;
  portfolioId?: string;
  portfolioName?: string;
  side: OrderSide;
  totalAmount: number;
  lines: OrderLine[];
  /** ISO-8601 timestamp of when the orders should be executed. */
  executeAt: string;
  /** ISO-8601 timestamp of when the order was created. */
  createdAt: string;
  status: 'SCHEDULED';
}
