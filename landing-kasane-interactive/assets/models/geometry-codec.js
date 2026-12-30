// Lossless byte-plane transport. Restore the original arrays before scene setup.
function unshuffle(encoded) {
  const source = atob(encoded);
  if (source.length % 4) throw new Error('Invalid geometry byte planes');
  const count = source.length / 4;
  const bytes = new Uint8Array(source.length);
  for (let i = 0; i < count; i++) {
    for (let channel = 0; channel < 4; channel++) {
      bytes[i * 4 + channel] = source.charCodeAt(channel * count + i);
    }
  }
  return bytes;
}
export function restoreGeometry(value) {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(restoreGeometry);
  if (value.planes) {
    const bytes = unshuffle(value.planes);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 16384) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
    }
    return { type: value.type, bytes: btoa(binary) };
  }
  if (value.packedArray) {
    const bytes = unshuffle(value.packedArray);
    const view = new DataView(bytes.buffer);
    return Array.from({ length: bytes.length / 4 }, (_, i) => view.getInt32(i * 4, true) / value.scale);
  }
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, restoreGeometry(entry)]));
}
