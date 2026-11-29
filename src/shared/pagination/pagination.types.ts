export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  orderBy: string;
  order: "asc" | "desc";
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export function createPaginationMeta(
  page: number,
  limit: number,
  total: number,
  orderBy: string,
  order: "asc" | "desc",
): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    orderBy,
    order,
  };
}
