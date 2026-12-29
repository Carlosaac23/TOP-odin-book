import type { Response } from 'express';

type SuccessStatusCode = 200 | 201 | 202;
type ErrorStatusCode = 400 | 401 | 403 | 404 | 409 | 422 | 429 | 500 | 503;
type ErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'USER_NOT_FOUND'
  | 'NOT_FOUND'
  | 'INVALID_CREDENTIALS'
  | 'CONFLICT'
  | 'BAD_REQUEST'
  | 'INTERNAL_SERVER_ERROR'
  | 'SERVICE_UNAVAILABLE';

interface ErrorObject {
  code: ErrorCode;
  details?: {
    field: string;
    message: string;
  }[];
}

export class JSONResponse {
  public static success<T>(
    res: Response,
    statusCode: SuccessStatusCode,
    message: string,
    data?: T
  ) {
    return res.status(statusCode).json({ success: true, message, data });
  }

  public static error(
    res: Response,
    statusCode: ErrorStatusCode,
    message: string,
    error: ErrorObject
  ) {
    return res.status(statusCode).json({ success: false, message, error });
  }

  public static noContent(res: Response) {
    return res.status(204).end();
  }
}
