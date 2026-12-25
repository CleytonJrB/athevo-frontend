export interface ApiProblemDetails {
  code?: string
  errors?: Record<string, string[]>
  instance?: string
  detail?: string
  status?: number
  title?: string
  traceId?: string
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly traceId?: string,
    public readonly code?: string,
    public readonly errors?: Record<string, string[]>,
    public readonly instance?: string
  ) {
    super(message)
    this.name = "ApiError"
  }
}
