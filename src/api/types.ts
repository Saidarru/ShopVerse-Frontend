/**
 * Standard RFC 7807 Problem Detail schema returned by ShopVerse microservices and Gateway
 */
export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  timestamp?: string;
  correlationId?: string;
  invalidParams?: Array<{
    name: string;
    reason: string;
  }>;
}

/**
 * Standard paginated response envelope
 */
export interface PaginatedResponse<T> {
  content: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}
