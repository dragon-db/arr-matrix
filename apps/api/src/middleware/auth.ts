/**
 * Authentication middleware and utilities
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';

/**
 * Get the basicAuth hook from the server
 * This returns the onRequest hook that @fastify/basic-auth provides
 */
export function withAuth(server: FastifyInstance) {
  return {
    onRequest: server.basicAuth,
  };
}

