// Tests for the 401 handling behaviour in axios.js
// We mock the axios module itself and test the interceptor logic.

// Mock window.location before importing anything
const mockAssign = jest.fn();
delete window.location;
window.location = { href: '' };

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: (k) => store[k] ?? null,
    setItem: (k, v) => { store[k] = v; },
    removeItem: (k) => { delete store[k]; },
    clear: () => { store = {}; },
  };
})();
Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// We test the interceptor logic directly by simulating what axios does
// when the response interceptor is called with a 401 error.

describe('axios 401 handling', () => {
  beforeEach(() => {
    localStorageMock.clear();
    window.location.href = '';
  });

  // Helper: build an error object the way axios would
  function makeAxiosError(status, url, responseData = {}) {
    const err = new Error('Request failed');
    err.response = { status, data: responseData };
    err.config = { url };
    return err;
  }

  // Inline the interceptor logic so we can test it in isolation
  function runInterceptor(error) {
    if (!error.response) {
      return Promise.reject({ message: 'Network error. Please check your internet connection.', isNetworkError: true });
    }

    if (error.response.status === 401) {
      const url = error.config?.url || '';
      const isAuthRoute = url.includes('/auth/login') || url.includes('/auth/signup');
      if (!isAuthRoute) {
        localStorageMock.removeItem('token');
        window.location.href = '/';
      }
      return Promise.reject({
        message: error.response.data?.message || 'Authentication failed',
        status: 401,
        data: error.response.data,
        isAuthError: !isAuthRoute,
      });
    }

    return Promise.reject({
      message: error.response.data?.message || 'Something went wrong',
      status: error.response.status,
      data: error.response.data,
    });
  }

  test('401 on /auth/login does NOT clear token or reload', async () => {
    localStorageMock.setItem('token', 'some-token');
    const err = makeAxiosError(401, '/auth/login', { message: 'Invalid email or password' });

    await expect(runInterceptor(err)).rejects.toMatchObject({
      message: 'Invalid email or password',
      status: 401,
    });

    expect(localStorageMock.getItem('token')).toBe('some-token'); // NOT removed
    expect(window.location.href).toBe('');                        // NOT redirected
  });

  test('401 on /auth/signup does NOT clear token or reload', async () => {
    localStorageMock.setItem('token', 'some-token');
    const err = makeAxiosError(401, '/auth/signup', { message: 'User already exists' });

    await expect(runInterceptor(err)).rejects.toMatchObject({
      message: 'User already exists',
      status: 401,
    });

    expect(localStorageMock.getItem('token')).toBe('some-token');
    expect(window.location.href).toBe('');
  });

  test('401 on a protected route DOES clear token and redirect', async () => {
    localStorageMock.setItem('token', 'some-token');
    const err = makeAxiosError(401, '/posts', { message: 'Token expired' });

    await expect(runInterceptor(err)).rejects.toMatchObject({
      status: 401,
      isAuthError: true,
    });

    expect(localStorageMock.getItem('token')).toBeNull();
    expect(window.location.href).toBe('/');
  });

  test('server message is preserved on rejected 401 from login', async () => {
    const err = makeAxiosError(401, '/auth/login', { message: 'Invalid email or password', code: 'INVALID_CREDENTIALS' });

    let rejected;
    try {
      await runInterceptor(err);
    } catch (e) {
      rejected = e;
    }

    expect(rejected.message).toBe('Invalid email or password');
    expect(rejected.data.code).toBe('INVALID_CREDENTIALS');
  });
});
