// media.js — centralised media URL helper
// Converts relative API paths (/uploads/...) to absolute URLs.
// Pass-through for:
//   - empty/falsy values → ''
//   - absolute http(s) URLs (Cloudinary, CDN, etc.)
//   - blob: URLs (local file previews)

const API_ORIGIN = (process.env.REACT_APP_API_URL || 'http://localhost:5000/api')
  .replace(/\/api\/?$/, '');

/**
 * @param {string|null|undefined} path
 * @returns {string}
 */
export function mediaUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path; // already absolute (Cloudinary etc.)
  if (/^blob:/.test(path)) return path;         // local blob preview
  // relative path — prefix with backend origin
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`;
}

export default mediaUrl;
