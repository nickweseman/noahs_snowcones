import type { StoredOrder } from './orders';
import { getBrowserStorage } from './storage';

export const ADMIN_SOUND_STORAGE_KEY = 'noahs_snowcones_admin_sound_v1';

export function loadAdminSoundEnabled(
  storage: Pick<Storage, 'getItem'> | undefined = getBrowserStorage(),
): boolean {
  if (!storage) return true;
  try {
    const raw = storage.getItem(ADMIN_SOUND_STORAGE_KEY);
    if (raw === 'off') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveAdminSoundEnabled(
  enabled: boolean,
  storage: Pick<Storage, 'setItem'> | undefined = getBrowserStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(ADMIN_SOUND_STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

/**
 * Returns pending orders from an incoming sync that were not previously seen in this Admin session.
 * Sorted newest-first so the most recent order appears first in the banner.
 */
export function detectNewPendingOrders(
  seenOrderIds: ReadonlySet<string>,
  incomingOrders: readonly StoredOrder[],
): StoredOrder[] {
  return incomingOrders
    .filter((order) => order.status === 'pending' && !seenOrderIds.has(order.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * Prepends newly arrived orders to the active alert list, deduplicates by id,
 * and drops any orders that are no longer pending in the latest order snapshot.
 */
export function mergeAlertOrders(
  existingAlerts: readonly StoredOrder[],
  newlyDetected: readonly StoredOrder[],
  latestOrders: readonly StoredOrder[],
): StoredOrder[] {
  const pendingById = new Map<string, StoredOrder>();
  for (const order of latestOrders) {
    if (order.status === 'pending') {
      pendingById.set(order.id, order);
    }
  }

  const merged: StoredOrder[] = [];
  const added = new Set<string>();
  for (const candidate of [...newlyDetected, ...existingAlerts]) {
    if (added.has(candidate.id)) continue;
    const current = pendingById.get(candidate.id);
    if (!current) continue;
    added.add(candidate.id);
    merged.push(current);
  }
  return merged;
}

export function formatOrderItemsShort(order: StoredOrder): string {
  return order.items
    .map((item) => {
      const label = item.secondFlavorName
        ? `1/2 ${item.flavorName} + 1/2 ${item.secondFlavorName}`
        : item.flavorName;
      return `${item.quantity} × ${label}`;
    })
    .join(', ');
}

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/** Call inside a user gesture (like tapping the Admin PIN) so later chimes aren't blocked. */
export function primeOrderChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
  } catch {
    // Ignore audio errors on restricted devices
  }
}

/** Plays a soft, cheerful 3-note chime (C6 -> E6 -> G6). */
export function playNewOrderChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const notes = [1046.5, 1318.51, 1567.98]; // C6, E6, G6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.11;
      const duration = idx === notes.length - 1 ? 0.32 : 0.18;

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    });
  } catch {
    // Ignore audio errors on restricted devices
  }
}
