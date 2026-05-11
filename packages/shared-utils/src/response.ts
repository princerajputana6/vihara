import type { Response } from "express";
import type { ApiResponse } from "@atithira/shared-types";
import { HttpError } from "./errors.js";

export function ok<T>(res: Response, data: T, status = 200): Response {
  const body: ApiResponse<T> = { success: true, data };
  return res.status(status).json(body);
}

export function fail(res: Response, err: unknown): Response {
  if (err instanceof HttpError) {
    const body: ApiResponse<never> = {
      success: false,
      error: { code: err.code, message: err.message, details: err.details },
    };
    return res.status(err.status).json(body);
  }
  const message = err instanceof Error ? err.message : "Unknown error";
  const body: ApiResponse<never> = {
    success: false,
    error: { code: "INTERNAL", message },
  };
  return res.status(500).json(body);
}
