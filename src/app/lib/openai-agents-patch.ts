/**
 * Patch pentru funcția lipsă din @openai/agents/utils
 * Această funcție este necesară pentru @openai/agents-extensions
 */

export function encodeUint8ArrayToBase64(uint8Array: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    // Node.js environment
    return Buffer.from(uint8Array).toString('base64');
  } else {
    // Browser environment
    const binary = String.fromCharCode(...uint8Array);
    return btoa(binary);
  }
}
