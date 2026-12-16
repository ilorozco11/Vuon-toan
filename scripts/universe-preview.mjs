// Internal, read-only rehearsal. The application/storage adapter still
// rejects v17. E04 must supply a rollback reader before any v17 write.
import { inspectStoredVersion, migrate, validState, normalizeImport } from '../dist/state.js';
import { validSession } from '../dist/session-validation.js';
import { emptyUniverse, validUniverse } from '../dist/universe/schema.js';
import { LOCAL_BACKUP_BYTES } from '../dist/local-backup.js';

export function previewUpgrade(raw, mode = 'local') {
  if (typeof raw !== 'string' || Buffer.byteLength(raw) > LOCAL_BACKUP_BYTES * 2 ||
    !['local','import'].includes(mode)) return null;
  const old = inspectStoredVersion(raw);
  if (old.status !== 'known' || Object.hasOwn(old.parsed, 'universe')) return null;
  try {
    if (Buffer.byteLength(JSON.stringify(old.parsed)) > LOCAL_BACKUP_BYTES) return null;
    const migrated = migrate(structuredClone(old.parsed));
    if (!validSession(migrated.session, migrated)) return null;
    const state = mode === 'local' ? migrated : normalizeImport(old.parsed);
    if (!validSession(state.session, state) || (old.parsed.version >= 14 && migrated.session && !state.session))
      return null;
    const universe = emptyUniverse(state.island.activeWorldId);
    if (!validState(state) || !validUniverse(universe, state.island.activeWorldId)) return null;
    if (Buffer.byteLength(JSON.stringify({...state, version: 17, universe})) > LOCAL_BACKUP_BYTES) return null;
    return { original: raw, state, universe };
  } catch {
    return null;
  }
}
