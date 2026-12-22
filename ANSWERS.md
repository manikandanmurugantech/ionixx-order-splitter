# ANSWERS

## 1. What was your approach (thought process) to tackling this project?

I started by separating the problem into pure business logic and everything else. The core of the task is a calculation: take an amount, split it by weight, divide by a price, and round to a set number of decimals. I wrote that as plain functions with no framework or I/O, so it can be tested exhaustively and reused. Express, validation, storage and timing are layered on top of it.

The main layers are:

- **Domain** (`src/domain`): money maths in integer cents, the order splitter, and the market schedule. These functions are pure and take their inputs explicitly, including the current time, so tests are deterministic.
- **Services** (`src/services`): validation schemas (zod) and the order service, which combines the domain with storage.
- **Store** (`src/store`): an in-memory repository behind a small interface, so a database could replace it later without touching the domain.
- **HTTP** (`src/routes`, `src/middleware`): thin routes that validate input, call the service and return results. Errors are mapped to one response format in a single handler.

The API follows REST conventions: a `POST` to create an order (which is a resource that gets stored and scheduled), `GET` for the collection with optional filtering, and `GET` for one item. Side (BUY or SELL) is a field of the order rather than a separate endpoint, so the same resource handles both.

I wrote the tests alongside the code. The domain tests cover the arithmetic edge cases, the schedule tests cover weekday and weekend boundaries using fixed timestamps, and the API tests cover the full request and response cycle.

## 2. What assumptions did you make?

The brief was intentionally ambiguous, so I documented these choices:

1. **Weights are percentages** that must sum to exactly 100. I chose this over fractions to match the brief's example ("60% and 40%"). Weights are validated and an error is returned if they do not add up.
2. **Money is rounded to cents.** Each holding's share of the amount is rounded to the nearest cent, and any leftover cents go to the holdings with the largest fractional remainders (the largest remainder method). This means the allocations always add up exactly to the total, which is important for an order system.
3. **Share quantities are truncated, not rounded.** For a BUY, rounding up could ask for more money than the partner has allocated, so quantities are rounded down to the configured number of decimal places. The same rule applies to SELL.
4. **Partner prices take priority** over `DEFAULT_STOCK_PRICE`. Each line records its `priceSource`, so it is clear which price was used.
5. **Execution time** is the next moment the market is open. During a weekday session (09:30 to 16:00 New York time), an order executes immediately. Outside those hours, it is scheduled for the next weekday open. I chose New York time because the brief refers to markets generally and the examples use US stocks. This is configurable.
6. **Exchange holidays are not modelled.** The brief only asks for Monday to Friday. A production system would need an exchange holiday calendar.
7. **Amounts have at most two decimal places** because they are dollar amounts. Quantities are controlled by `SHARE_DECIMAL_PLACES`.
8. **Only one currency (USD)** is supported, and no fees, taxes or minimum order sizes are applied.
9. **Orders are created as `SCHEDULED`.** This proof of concept does not actually send trades to a broker, so there is no later status change such as `FILLED`.
10. **No authentication.** The brief does not require it, so I assumed it is out of scope for the proof of concept.
11. **The order is the stored record.** The splitter result and the order are the same thing, so a preview endpoint is not needed.

## 3. What challenges did you face when creating your solution?

- **Floating point arithmetic.** Values such as 0.1 + 0.2 or 33.33% of 100 are not exact in JavaScript floating point. Money is converted to integer cents at the boundary, allocations are calculated in cents, and the leftover-cent problem is solved with the largest remainder method. Quantities are truncated with a small epsilon to avoid cases like 0.29999999 being truncated down to 0.2.
- **Ambiguous rounding rules.** The brief did not say how to handle fractions of a share or cents. I resolved this with the truncation and allocation rules above, and documented them.
- **Market hours across time zones.** Market open and close times are defined in New York time, but the server runs in UTC. Using Luxon with an explicit zone avoids daylight saving errors. The schedule tests use fixed timestamps in both winter and weekend cases so the behaviour is clear.
- **Validation consistency.** I wanted every error to have the same shape, including validation errors with a list of field paths. I used zod with a single error handler so that routes do not format errors themselves.
- **Environment setup.** The install in my build environment had a problem with symbolic links on the output drive, and the TypeScript 7 native compiler could not run there, so I pinned TypeScript 5 for stability. This is a development environment detail and does not affect the project on a normal machine.

## 4. If you were to migrate this to a production environment, what changes and controls would you put in place?

**Persistence and data integrity**
- Replace the in-memory store with a relational database (for example PostgreSQL). Orders need durability, auditability and transactional writes.
- Store monetary values as integers in the smallest unit or as `DECIMAL`, never as floating point.
- Make the order ID and an idempotency key client-supplied, so retries from a partner do not create duplicate orders.
- Record an immutable audit trail of every order and every state change.

**Execution**
- Add a proper order lifecycle (`SCHEDULED`, `SUBMITTED`, `FILLED`, `PARTIALLY_FILLED`, `REJECTED`, `CANCELLED`), driven by a job queue that submits orders to the broker at `executeAt`.
- Use an exchange holiday calendar and early-close schedules.
- Fetch real prices at execution time rather than trusting the price supplied in the request, and reconcile the executed price against the expected one.
- Add pre-trade checks: buying power, position limits, and minimum order sizes.

**Security**
- Authenticate every partner with OAuth 2.0 client credentials or signed API keys, and authorise each request so a partner can only see its own portfolios and orders.
- Enforce HTTPS only, and put the service behind an API gateway with rate limiting and request size limits.
- Validate all input strictly (already in place), and never return stack traces (already in place).
- Keep secrets in a secrets manager, not in environment files.
- Apply least-privilege IAM roles and run containers as non-root.
- Add security headers (`helmet`) and CORS restrictions.

**Reliability and operations**
- Structured JSON logging with request IDs, and centralised log collection.
- Replace the console timing output with metrics (for example Prometheus histograms of latency per route) and tracing (OpenTelemetry).
- Health and readiness probes, graceful shutdown (already partly implemented), and horizontal scaling behind a load balancer.
- Circuit breakers and retries with backoff for broker and price-feed calls.
- Automated CI with linting, type checks, tests, coverage thresholds and dependency vulnerability scanning.

**Compliance**
- Financial regulation applies, so the system would need record keeping for each order, best-execution evidence, and clear rules for who can place trades on whose behalf.

## 5. How did you use LLMs in this challenge?

[Edit this section to describe your own use of AI tools. The draft below reflects how this project was produced.]

I used an AI assistant (Claude) to help generate the initial project scaffold, the first draft of the modules, and the test cases. I gave it the brief and asked it to produce a TypeScript project following the structure above.

Specific examples:
- **Scaffolding:** the layout of `src/` into domain, services, store, routes and middleware. I reviewed it and kept the separation so the domain logic stays free of Express.
- **Rounding logic:** the largest remainder allocation in `allocateCents`. I checked it against cases I worked out by hand, such as splitting 100 cents three ways.
- **Test cases:** I used the assistant to draft edge cases, including weekend boundaries and the Friday evening case. I checked the expected timestamps against the time zone rules myself, because a wrong expected value would hide a bug.
- **Bug found by tests:** the first test run showed that the configuration loader read `process.env` directly and ignored the environment object passed in. I fixed this so configuration can be tested in isolation.

Where LLM help was most useful: it produced a complete first version quickly, so I could spend the time on design decisions and on verifying the edge cases. Where it was less reliable: getting time zone boundaries right needed checking, and it does not replace reading the code to understand it.
