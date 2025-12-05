/**
 * Fastify server setup
 * Configures plugins, middleware, and routes
 */

import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import fastifyBasicAuth from '@fastify/basic-auth';
import fastifyStatic from '@fastify/static';
import { config } from './config/env.js';
import { registerRoutes } from './routes/index.js';
import { errorHandler } from './middleware/error-handler.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Create and configure the Fastify server */
export async function createServer(): Promise<FastifyInstance> {
  const loggerConfig = config.isDev
    ? {
        level: 'debug',
        transport: {
          target: 'pino-pretty',
          options: { colorize: true },
        },
      }
    : { level: 'info' };

  const server = Fastify({
    logger: loggerConfig,
  });

  // Register CORS
  await server.register(cors, {
    origin: config.isDev ? true : false,
    credentials: true,
  });

  // Register basic auth using callback-style validate function
  // The @fastify/basic-auth plugin internally uses callbacks
  await server.register(fastifyBasicAuth, {
    validate: (username, password, _req, _reply, done) => {
      if (username === config.auth.username && password === config.auth.password) {
        done(); // Success - no error
      } else {
        done(new Error('Invalid credentials'));
      }
    },
    authenticate: { realm: 'arr-matrix' },
  });

  // Set error handler
  server.setErrorHandler(errorHandler);

  // Register API routes
  await registerRoutes(server);

  // Serve static frontend files in production
  if (config.isProd) {
    const staticPath = path.join(__dirname, '../../web/dist');
    await server.register(fastifyStatic, {
      root: staticPath,
      prefix: '/',
    });

    // SPA fallback - serve index.html for non-API routes
    server.setNotFoundHandler(async (request, reply) => {
      if (!request.url.startsWith('/api')) {
        return reply.sendFile('index.html');
      }
      return reply.status(404).send({ error: 'Not found' });
    });
  } else {
    // Development mode: Add helpful root route
    server.get('/', async (_request, reply) => {
      return reply.send({
        message: 'arr-matrix API is running',
        mode: 'development',
        frontend: 'http://localhost:5173',
        api: 'http://localhost:3000/api',
        hint: 'Access the frontend at http://localhost:5173',
        endpoints: {
          health: '/api/health',
          ping: '/api/ping',
        },
      });
    });
  }

  return server;
}

