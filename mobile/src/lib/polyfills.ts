/**
 * Android and iOS have no Web Crypto in Hermes. Neon Auth calls crypto.randomUUID() as soon
 * as it loads, so without this the app closes on open. The browser already has crypto.
 */
import { getRandomValues, randomUUID } from 'expo-crypto';

const g = globalThis as { crypto?: Partial<Crypto> };
if (!g.crypto) g.crypto = {};
if (typeof g.crypto.getRandomValues !== 'function') {
  g.crypto.getRandomValues = getRandomValues as Crypto['getRandomValues'];
}
if (typeof g.crypto.randomUUID !== 'function') {
  g.crypto.randomUUID = randomUUID as Crypto['randomUUID'];
}
