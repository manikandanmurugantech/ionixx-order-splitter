import { z } from 'zod';

const symbolSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z][A-Z0-9.\-]{0,9}$/, 'symbol must be a valid ticker, e.g. AAPL or BRK.B');

const holdingSchema = z.object({
  symbol: symbolSchema,
  weight: z
    .number()
    .positive('weight must be greater than 0')
    .max(100, 'weight cannot exceed 100'),
  price: z.number().positive('price must be greater than 0').finite().optional(),
});

export const createOrderSchema = z
  .object({
    partnerId: z.string().trim().min(1).max(64).optional(),
    side: z.enum(['BUY', 'SELL']),
    amount: z
      .number()
      .positive('amount must be greater than 0')
      .finite()
      .refine((v) => Math.round(v * 100) / 100 === v, {
        message: 'amount can have at most 2 decimal places',
      }),
    portfolio: z.object({
      id: z.string().trim().min(1).max(64).optional(),
      name: z.string().trim().min(1).max(120).optional(),
      holdings: z
        .array(holdingSchema)
        .min(1, 'portfolio must contain at least one holding')
        .max(100, 'portfolio cannot contain more than 100 holdings'),
    }),
  })
  .superRefine((body, ctx) => {
    const symbols = body.portfolio.holdings.map((h) => h.symbol);
    const duplicate = symbols.find((s, i) => symbols.indexOf(s) !== i);
    if (duplicate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['portfolio', 'holdings'],
        message: `duplicate symbol ${duplicate} in portfolio`,
      });
    }

    const totalWeight = body.portfolio.holdings.reduce((sum, h) => sum + h.weight, 0);
    if (Math.abs(totalWeight - 100) > 1e-6) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['portfolio', 'holdings'],
        message: `holding weights must sum to 100, got ${totalWeight}`,
      });
    }
  });

export const listOrdersQuerySchema = z.object({
  partnerId: z.string().trim().min(1).max(64).optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
