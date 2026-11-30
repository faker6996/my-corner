import type { Paginated } from "@/lib/models";

export const iso = (value: Date | string | null | undefined): string | null => (value ? new Date(value).toISOString() : null);

export function paginate<T>(items: T[], total: number, page: number, pageSize: number): Paginated<T> {
  return { items, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Builds `$n` placeholders while collecting params, so dynamic WHERE clauses stay readable. */
export class Params {
  readonly values: unknown[] = [];

  add(value: unknown): string {
    this.values.push(value);
    return `$${this.values.length}`;
  }
}
