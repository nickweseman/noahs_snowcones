/** Reading `localStorage` itself throws when a browser blocks site data, so never touch it bare. */
export function getBrowserStorage(): Storage | undefined {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}
