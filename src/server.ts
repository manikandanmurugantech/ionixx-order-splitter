import { createApp } from './app';
import { loadConfig } from './config';

const config = loadConfig();
const app = createApp({ config });

const server = app.listen(config.port, () => {
  console.log(
    `Order splitter listening on port ${config.port} ` +
      `(share decimals: ${config.shareDecimalPlaces}, default price: ${config.defaultStockPrice})`,
  );
});

function shutdown(signal: string): void {
  console.log(`${signal} received, shutting down`);
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
