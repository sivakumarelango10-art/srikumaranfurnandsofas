/**
 * Standalone Node.js HTTP server entrypoint for Sri Kumaran Furn and Sofas backend.
 * Defaults to DATA_SOURCE=stub (offline isolated mode — NO live Supabase connection).
 */

import http from 'node:http';
import { loadEnv } from './config/env.ts';
import { createSupabaseTokenVerifier } from './middleware/auth.ts';
import { createInMemoryStubRepository } from './repositories/inMemoryStub.ts';
import { createSupabaseRestRepository } from './repositories/supabaseRest.ts';
import { createRequestHandler } from './routes/router.ts';
import { createLogger } from './utils/logger.ts';

const env = loadEnv();
const logger = createLogger(env.logLevel);

const repo =
  env.dataSource === 'supabase' && env.supabaseUrl && env.supabaseSecretKey
    ? createSupabaseRestRepository(env.supabaseUrl, env.supabaseSecretKey)
    : createInMemoryStubRepository();

const tokenVerifier =
  env.dataSource === 'supabase' && env.supabaseUrl && env.supabaseSecretKey
    ? createSupabaseTokenVerifier(env.supabaseUrl, env.supabaseSecretKey, (id) =>
        repo.getProfileById(id),
      )
    : null;

const server = http.createServer(
  createRequestHandler({
    env,
    repo,
    logger,
    tokenVerifier,
  }),
);

server.listen(env.port, env.host, () => {
  logger.info('Backend server listening', {
    host: env.host,
    port: env.port,
    dataSource: env.dataSource,
    nodeEnv: env.nodeEnv,
  });
});

function shutdown(signal: string): void {
  logger.info('Shutting down server', { signal });
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
