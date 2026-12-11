import { render, screen } from '@testing-library/react';
import App from './App';

test('renders Socialite sign-in experience', () => {
  localStorage.removeItem('token');
  render(<App />);
  const headings = screen.getAllByText(/Socialite/i);
  expect(headings.length).toBeGreaterThan(0);
});
