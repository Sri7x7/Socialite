// Tests for src/utils/media.js
import { mediaUrl } from './media';

describe('mediaUrl', () => {
  test('returns empty string for falsy values', () => {
    expect(mediaUrl('')).toBe('');
    expect(mediaUrl(null)).toBe('');
    expect(mediaUrl(undefined)).toBe('');
  });

  test('passes through absolute http URLs unchanged', () => {
    const url = 'http://cdn.example.com/img/x.jpg';
    expect(mediaUrl(url)).toBe(url);
  });

  test('passes through absolute https URLs unchanged (Cloudinary etc.)', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/sample.jpg';
    expect(mediaUrl(url)).toBe(url);
  });

  test('passes through blob: URLs unchanged', () => {
    const url = 'blob:http://localhost:3000/abc-123';
    expect(mediaUrl(url)).toBe(url);
  });

  test('prefixes relative paths with backend origin', () => {
    const result = mediaUrl('/uploads/posts/x.jpg');
    expect(result).toBe('http://localhost:5000/uploads/posts/x.jpg');
  });

  test('handles relative paths without leading slash', () => {
    const result = mediaUrl('uploads/posts/x.jpg');
    expect(result).toBe('http://localhost:5000/uploads/posts/x.jpg');
  });

  test('strips /api suffix from REACT_APP_API_URL for media origin', () => {
    // The module reads process.env.REACT_APP_API_URL at load time.
    // Default is http://localhost:5000/api → origin is http://localhost:5000
    const result = mediaUrl('/uploads/profiles/avatar.png');
    expect(result).toContain('/uploads/profiles/avatar.png');
    expect(result).not.toContain('/api/uploads');
  });
});
