/**
 * Keep authoritative server-fetched records visible during SSR and while the
 * browser store is still hydrating. Switch to the live store only after a
 * successful client refresh; a failed refresh must not replace good server data.
 */
export function resolveHydratedRecords<T>(
  liveRecords: T[],
  initialRecords: T[] | undefined,
  fetchedOnce: boolean,
  fetchError: string | null,
): T[] {
  if (fetchedOnce && !fetchError) return liveRecords;
  return initialRecords ?? liveRecords;
}
