# Ionixx Order Splitter

A proof-of-concept API that takes a robo-advisor **model portfolio** and a **dollar amount**, splits the amount across the holdings, calculates share quantities, schedules execution for market hours, and keeps a history of orders.

Built with Node.js, TypeScript, and Express. All data is held in memory and is lost when the process restarts, as the brief requires.

## Requirements

- Node.js 18.17 or newer
- npm 9 or newer

## Setup

```bash
npm install
npm test            # run the unit and API test suite
npm run build       # compile TypeScript to dist/
npm start           # run the compiled server on port 3000
# or, for development with auto-restart:
npm run dev
```

## Configuration

Settings are read from environment variables (see `.env`).

| Variable               | Default            | Purpose                                                              |
| ---------------------- | ------------------ | -------------------------------------------------------------------- |
| `PORT`                 | `3000`             | HTTP port                                                            |
| `SHARE_DECIMAL_PLACES` | `3`                | Decimal places allowed for share quantities (0 to 8)                 |
| `DEFAULT_STOCK_PRICE`  | `100`              | Price used when the partner does not supply a market price           |
| `MARKET_TIME_ZONE`     | `America/New_York` | Time zone of the market session (orders execute 09:30 to 16:00 local, Monday to Friday) |

Example: `SHARE_DECIMAL_PLACES=7 npm start` allows up to seven decimal places for quantities.

## API

Base path: `/api/v1`. All bodies are JSON.

### `POST /api/v1/orders`

Splits an amount across a model portfolio, calculates quantities, schedules execution, and stores the order.

**Request body**

| Field             | Type                 | Required | Notes                                                         |
| ----------------- | -------------------- | -------- | ------------------------------------------------------------- |
| `side`            | `"BUY"` or `"SELL"`  | yes      |                                                               |
| `amount`          | number               | yes      | Greater than 0, at most 2 decimal places (dollars)            |
| `partnerId`       | string               | no       | Used to group orders for history                              |
| `portfolio.id`    | string               | no       | Identifier of the model portfolio                             |
| `portfolio.name`  | string               | no       | Display name                                                  |
| `portfolio.holdings` | array             | yes      | 1 to 100 holdings                                             |
| `holdings[].symbol` | string             | yes      | Ticker, e.g. `AAPL`, `BRK.B`. Normalised to upper case        |
| `holdings[].weight` | number             | yes      | Percentage, greater than 0 and at most 100. All weights must sum to 100 |
| `holdings[].price`  | number             | no       | Market price per share. Takes priority over the default price |

**Response: `201 Created`** (with a `Location` header)

```json
{
  "id": "a5359df1-0a57-4010-94e9-eea93e7694c9",
  "partnerId": "partner-1",
  "portfolioName": "Growth",
  "side": "BUY",
  "totalAmount": 100,
  "lines": [
    { "symbol": "AAPL", "weight": 60, "amount": 60, "price": 100, "priceSource": "default", "quantity": 0.6 },
    { "symbol": "TSLA", "weight": 40, "amount": 40, "price": 250, "priceSource": "partner", "quantity": 0.16 }
  ],
  "executeAt": "2026-12-21T14:30:00.000Z",
  "createdAt": "2026-12-19T05:34:56.906Z",
  "status": "SCHEDULED"
}
```

**Example request**

```bash
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{
    "partnerId": "partner-1",
    "side": "BUY",
    "amount": 100,
    "portfolio": {
      "name": "Growth",
      "holdings": [
        { "symbol": "AAPL", "weight": 60 },
        { "symbol": "TSLA", "weight": 40, "price": 250 }
      ]
    }
  }'
```

### `GET /api/v1/orders`

Returns historic orders, newest first. Optional query parameter `partnerId` filters by partner.

```bash
curl http://localhost:3000/api/v1/orders
curl "http://localhost:3000/api/v1/orders?partnerId=partner-1"
```

Response: `{ "data": [ ...orders ] }`

### `GET /api/v1/orders/:id`

Returns one order.

```bash
curl http://localhost:3000/api/v1/orders/<order-id>
```

### `GET /health`

Liveness check: `{ "status": "ok" }`

## Errors

Errors use one consistent shape:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid order request", "details": [...] } }
```

| Status | Code                | Cause                                              |
| ------ | ------------------- | -------------------------------------------------- |
| 400    | `VALIDATION_ERROR`  | Invalid or inconsistent input (e.g. weights not summing to 100) |
| 400    | `MALFORMED_JSON`    | Request body is not valid JSON                     |
| 404    | `NOT_FOUND`         | Unknown order ID or unknown route                  |
| 500    | `INTERNAL_ERROR`    | Unexpected failure (details are logged, not returned) |

## Performance logging

Every request logs its response time in milliseconds to the console, and the value is also returned in the `X-Response-Time` header. Each order calculation is timed separately:

```
[timing] createOrder completed in 12.36 ms
[timing] POST /api/v1/orders 201 - 15.87 ms
```

## Project structure

```
src/
  config/         environment configuration and validation
  domain/         pure business logic: money maths, order splitting, market schedule
  services/       orchestration and request validation schemas (zod)
  store/          in-memory order store
  routes/         HTTP routes
  middleware/     response timing and error handling
  utils/          error classes and timing helper
tests/            unit tests (domain logic, schemas, config) and API tests
```

## Libraries and frameworks

Runtime dependencies

- **express**: HTTP server and routing
- **zod**: request validation and typed parsing
- **luxon**: time zone aware market-hours calculation

Development dependencies

- **typescript**: language and compiler
- **vitest**: test runner
- **supertest**: HTTP assertions for API tests
- **ts-node-dev**: development server with auto-restart
- **@vitest/coverage-v8**: coverage reports (`npm run test:coverage`)
- **@types/** packages for Node, Express, Supertest and Luxon

## Assumptions

See the `ANSWERS.md` file for the full list of assumptions and design decisions.
