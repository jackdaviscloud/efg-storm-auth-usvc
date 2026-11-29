import type { ObjectLiteral, SelectQueryBuilder } from "typeorm";
import type { PaginationQueryDto } from "./pagination.dto";
import {
  createPaginationMeta,
  PaginatedResponse,
} from "./pagination.types";

interface PaginateQueryOptions {
  defaultOrderBy: string;
  orderColumns: Record<string, string>;
}

export async function paginateQuery<T extends ObjectLiteral>(
  builder: SelectQueryBuilder<T>,
  query: PaginationQueryDto,
  options: PaginateQueryOptions,
): Promise<PaginatedResponse<T>> {
  const requestedOrderBy = query.orderBy ?? options.defaultOrderBy;
  const orderBy = options.orderColumns[requestedOrderBy]
    ? requestedOrderBy
    : options.defaultOrderBy;
  const orderColumn = options.orderColumns[orderBy];
  const order = query.order.toUpperCase() as "ASC" | "DESC";

  const [data, total] = await builder
    .orderBy(orderColumn, order)
    .skip((query.page - 1) * query.limit)
    .take(query.limit)
    .getManyAndCount();

  return {
    data,
    meta: createPaginationMeta(query.page, query.limit, total, orderBy, query.order),
  };
}
