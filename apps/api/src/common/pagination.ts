export interface Pagination {
  page: number;
  limit: number;
  offset: number;
}

export function paginationFromQuery(
  query: Record<string, unknown>,
  defaultLimit = 25,
  maxLimit = 100
): Pagination {
  const page = Math.max(Number(query.page ?? 1) || 1, 1);
  const requestedLimit = Math.max(Number(query.limit ?? defaultLimit) || defaultLimit, 1);
  const limit = Math.min(requestedLimit, maxLimit);

  return {
    page,
    limit,
    offset: (page - 1) * limit
  };
}

