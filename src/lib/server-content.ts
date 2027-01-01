/**
 * Route-level server snapshots are authoritative for the current request.
 * The shared browser store may contain records fetched on an earlier route,
 * so its "fetched once" flag cannot prove that its data is newer. Use the
 * client store only when the server did not provide a snapshot.
 */
export function preferServerRecords<T>(serverRecords: T[] | undefined, clientRecords: T[]): T[] {
  return serverRecords ?? clientRecords;
}
