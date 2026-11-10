import type { RequestHandler } from 'msw'

/**
 * Domain handlers are added here only after the corresponding OpenAPI operation exists.
 * An empty list lets the current catalog run without a backend while unhandled requests
 * continue to the configured API.
 */
export const handlers: Array<RequestHandler> = []
