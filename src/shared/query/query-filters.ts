import type { ObjectLiteral, SelectQueryBuilder } from "typeorm";

export type QueryFilterType = "like" | "equal";

export interface QueryField {
  name: string;
  type: QueryFilterType;
}

export interface QueryFilter {
  field: QueryField;
  value?: string;
}

interface ApplyQueryFiltersOptions {
  search?: string;
  searchableFields?: QueryField[];
  filters?: QueryFilter[];
}

export function applyQueryFilters<T extends ObjectLiteral>(
  builder: SelectQueryBuilder<T>,
  options: ApplyQueryFiltersOptions,
): SelectQueryBuilder<T> {
  if (options.search && options.searchableFields?.length) {
    const searchConditions = options.searchableFields.map(
      (field, index) => {
        const parameter = `search${index}`;
        builder.setParameter(parameter, `%${options.search!.toLowerCase()}%`);
        return `${toExpression(field)} LIKE :${parameter}`;
      },
    );
    builder.andWhere(`(${searchConditions.join(" OR ")})`);
  }

  options.filters?.forEach((filter, index) => {
    if (filter.value === undefined || filter.value === "") return;

    const parameter = `filter${index}`;
    const expression = toExpression(filter.field, parameter);
    builder.andWhere(expression);
    builder.setParameter(
      parameter,
      filter.field.type === "like"
        ? `%${filter.value.toLowerCase()}%`
        : filter.value,
    );
  });

  return builder;
}

function toExpression(field: QueryField, parameter?: string): string {
  const fieldExpression =
    field.type === "like" ? `LOWER(${field.name})` : field.name;
  if (!parameter) return fieldExpression;
  return field.type === "like"
    ? `${fieldExpression} LIKE :${parameter}`
    : `${fieldExpression} = :${parameter}`;
}
