export class DomainError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode: number, code: string, details?: unknown) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, details?: unknown) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = 'Yêu cầu xác thực quản trị viên hợp lệ.') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

export class NotFoundError extends DomainError {
  constructor(message = 'Không tìm thấy tài nguyên yêu cầu.') {
    super(message, 404, 'NOT_FOUND');
  }
}

export class YmylConflictError extends DomainError {
  constructor(message: string, details?: unknown) {
    super(message, 409, 'YMYL_VIOLATION', details);
  }
}

export class RateLimitError extends DomainError {
  constructor(message = 'Quá số lần thử sai cho phép. Vui lòng thử lại sau.') {
    super(message, 429, 'RATE_LIMITED');
  }
}

export class QuotaExceededError extends DomainError {
  constructor(message = 'Đã vượt hạn mức gọi trợ lý AI trong ngày.') {
    super(message, 429, 'AI_QUOTA_EXCEEDED');
  }
}
