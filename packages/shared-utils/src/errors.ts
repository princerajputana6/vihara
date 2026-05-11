export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const BadRequest = (msg: string, details?: unknown) =>
  new HttpError(400, "BAD_REQUEST", msg, details);
export const Unauthorized = (msg = "Unauthorized") =>
  new HttpError(401, "UNAUTHORIZED", msg);
export const Forbidden = (msg = "Forbidden") => new HttpError(403, "FORBIDDEN", msg);
export const NotFound = (msg = "Not found") => new HttpError(404, "NOT_FOUND", msg);
export const Conflict = (msg: string) => new HttpError(409, "CONFLICT", msg);
export const TooManyRequests = (msg = "Too many requests") =>
  new HttpError(429, "TOO_MANY_REQUESTS", msg);
export const ServerError = (msg = "Internal server error") =>
  new HttpError(500, "INTERNAL", msg);
