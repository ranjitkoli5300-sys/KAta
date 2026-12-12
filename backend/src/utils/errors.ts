export class AppError extends Error {
  statusCode: number;
  details: unknown;

  constructor(statusCode: number, message: string, details: unknown = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isPrismaUniqueConstraintError(value: unknown): value is Record<string, unknown> & { code: 'P2002' } {
  return isRecord(value) && value.code === 'P2002';
}

export function getUniqueConstraintTarget(value: unknown): string {
  if (!isRecord(value) || !isRecord(value.meta) || !Array.isArray(value.meta.target)) {
    return 'record';
  }
  return value.meta.target.join(', ');
}
