export interface PaginationParams {
  limit: number;
  offset: number;
}

export function parseBoundedInteger(
  value: string | null,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  if (value === null || value.trim() === "") return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(maximum, Math.max(minimum, Math.trunc(parsed)));
}

export function parsePaginationParams(
  searchParams: URLSearchParams,
  defaults: PaginationParams = { limit: 100, offset: 0 },
  maximumLimit = 100,
  maximumOffset = 100_000,
): PaginationParams {
  const requestedLimit = searchParams.get("limit");
  return {
    // A zero limit was historically used by the blog endpoint to mean "all";
    // preserve that caller intent as the safe default page rather than 1 or unbounded.
    limit: requestedLimit === "0"
      ? defaults.limit
      : parseBoundedInteger(requestedLimit, defaults.limit, 1, maximumLimit),
    offset: parseBoundedInteger(searchParams.get("offset"), defaults.offset, 0, maximumOffset),
  };
}
