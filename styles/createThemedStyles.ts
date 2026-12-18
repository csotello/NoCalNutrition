import { themeRevision } from './colors';

export function createThemedStyles<T extends Record<string, unknown>>(
  create: () => T,
): T {
  let cachedRevision = -1;
  let cachedStyles: T | null = null;

  return new Proxy({} as T, {
    get(_target, key) {
      if (cachedStyles === null || cachedRevision !== themeRevision) {
        cachedStyles = create();
        cachedRevision = themeRevision;
      }
      return Reflect.get(cachedStyles, key);
    },
    ownKeys() {
      if (cachedStyles === null || cachedRevision !== themeRevision) {
        cachedStyles = create();
        cachedRevision = themeRevision;
      }
      return Reflect.ownKeys(cachedStyles);
    },
    getOwnPropertyDescriptor(_target, key) {
      if (cachedStyles === null || cachedRevision !== themeRevision) {
        cachedStyles = create();
        cachedRevision = themeRevision;
      }
      return Object.getOwnPropertyDescriptor(cachedStyles, key);
    },
  });
}
