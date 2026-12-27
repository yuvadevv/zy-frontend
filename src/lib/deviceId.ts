// A random id that stays on this phone/browser. It is sent with every API call so the server can spot one
// device creating many fake accounts. It holds no personal data.
const KEY = 'bl_device_id';

function make(): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  } catch {}
  return Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join('-');
}

export function getDeviceId(): string {
  if (typeof window === 'undefined') return '';
  let id = '';
  try { id = localStorage.getItem(KEY) || ''; } catch {}
  if (!id) {
    const m = document.cookie.match(/(?:^|;\s*)bl_device_id=([^;]+)/);
    if (m) id = decodeURIComponent(m[1]);
  }
  if (!id) id = make();
  // keep both copies in sync, so clearing only one of them does not give a new id
  try { localStorage.setItem(KEY, id); } catch {}
  try { document.cookie = `bl_device_id=${encodeURIComponent(id)}; path=/; max-age=63072000; SameSite=Lax`; } catch {}
  return id;
}
