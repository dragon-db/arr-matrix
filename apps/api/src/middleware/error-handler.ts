/**
 * Global error handler for Fastify
 */

import { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { config } from '../config/env.js';

/** Standardized error response */
interface ErrorResponse {
  success: false;
  error: string;
  message?: string;
  statusCode: number;
  stack?: string;
}

/** Handle all errors uniformly */
export function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply
): void {
  const statusCode = error.statusCode || 500;

  const response: ErrorResponse = {
    success: false,
    error: error.name || 'InternalServerError',
    message: error.message || 'An unexpected error occurred',
    statusCode,
  };

  // Include stack trace in development
  if (config.isDev && error.stack) {
    response.stack = error.stack;
  }

  request.log.error({
    err: error,
    url: request.url,
    method: request.method,
  });

  reply.status(statusCode).send(response);
}

