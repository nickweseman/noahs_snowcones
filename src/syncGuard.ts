/**
 * Decides whether a server snapshot is still safe to show. A snapshot requested before (or during)
 * a local change would undo that change on screen, and a slow snapshot can arrive after a newer one.
 */
export interface SyncGuard {
  /** Call when a local change starts; call the returned function once its request settles. */
  beginMutation(): () => void;
  /** Call when a sync starts; the returned function says whether its result may be applied. */
  beginSync(): () => boolean;
}

export function createSyncGuard(): SyncGuard {
  let mutationVersion = 0;
  let pendingMutations = 0;
  let lastStartedSync = 0;
  let lastAppliedSync = 0;

  return {
    beginMutation() {
      mutationVersion += 1;
      pendingMutations += 1;
      let settled = false;
      return () => {
        if (settled) return;
        settled = true;
        pendingMutations -= 1;
      };
    },
    beginSync() {
      const syncId = ++lastStartedSync;
      const versionAtStart = mutationVersion;
      const startedDuringMutation = pendingMutations > 0;
      return () => {
        if (startedDuringMutation || versionAtStart !== mutationVersion) return false;
        if (syncId < lastAppliedSync) return false;
        lastAppliedSync = syncId;
        return true;
      };
    },
  };
}
