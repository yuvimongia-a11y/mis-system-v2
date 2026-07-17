export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

export function parsePagination(query: Record<string, unknown>): PaginationParams {
  const rawPage = query.page;
  const rawPageSize = query.pageSize;

  let page = DEFAULT_PAGE;
  let pageSize = DEFAULT_PAGE_SIZE;

  if (typeof rawPage === 'string' && rawPage.trim().length > 0) {
    const parsed = parseInt(rawPage, 10);
    if (!Number.isNaN(parsed) && parsed > 0) page = parsed;
  }

  if (typeof rawPageSize === 'string' && rawPageSize.trim().length > 0) {
    const parsed = parseInt(rawPageSize, 10);
    if (!Number.isNaN(parsed) && parsed > 0) pageSize = Math.min(parsed, MAX_PAGE_SIZE);
  }

  return { page, pageSize };
}

export function toSkipTake(params: PaginationParams): { skip: number; take: number } {
  return { skip: (params.page - 1) * params.pageSize, take: params.pageSize };
}

export function buildPaginatedResult<T>(
  items: T[],
  total: number,
  params: PaginationParams
): PaginatedResult<T> {
  return {
    items,
    total,
    page: params.page,
    pageSize: params.pageSize,
    totalPages: Math.max(1, Math.ceil(total / params.pageSize)),
  };
}
