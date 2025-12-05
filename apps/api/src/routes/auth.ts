/**
 * Authentication routes
 */

import { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { config } from '../config/env.js';

/** Auth response type */
interface AuthResponse {
  authenticated: boolean;
  message?: string;
}

interface LoginBody {
  username: string;
  password: string;
}

export async function authRoutes(server: FastifyInstance): Promise<void> {
  /** Login endpoint - validates credentials */
  server.post<{ Body: LoginBody }>(
    '/login',
    async (request: FastifyRequest<{ Body: LoginBody }>, reply: FastifyReply) => {
      const { username, password } = request.body;

      if (username === config.auth.username && password === config.auth.password) {
        const response: AuthResponse = {
          authenticated: true,
          message: 'Login successful',
        };
        return reply.send(response);
      }

      const response: AuthResponse = {
        authenticated: false,
        message: 'Invalid credentials',
      };
      return reply.status(401).send(response);
    }
  );

  /** Verify endpoint - check if current credentials are valid (uses basic auth) */
  server.get(
    '/verify',
    { onRequest: server.basicAuth },
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const response: AuthResponse = {
        authenticated: true,
      };
      return reply.send(response);
    }
  );
}

