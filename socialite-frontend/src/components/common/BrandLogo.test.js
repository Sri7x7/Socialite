import { render, screen } from '@testing-library/react';
import BrandLogo, { BrandMark, BrandAppIcon } from './BrandLogo';

describe('BrandLogo', () => {
  test('renders horizontal variant with lowercase wordmark', () => {
    const { container } = render(<BrandLogo layout="horizontal" variant="light" />);
    expect(screen.getByText('socialite')).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeInTheDocument();
  });

  test('renders stacked variant with tagline', () => {
    render(<BrandLogo layout="stacked" variant="dark" showTagline />);
    expect(screen.getByText('socialite')).toBeInTheDocument();
    expect(screen.getByText(/A different way of seeing/i)).toBeInTheDocument();
  });

  test('renders icon-only mark without wordmark text', () => {
    const { container } = render(<BrandLogo layout="icon" variant="auto" size="xs" />);
    expect(screen.queryByText('socialite')).not.toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('width', '18');
  });

  test('renders app-icon dark tile', () => {
    const { container } = render(<BrandAppIcon size={40} variant="dark" />);
    const rect = container.querySelector('rect');
    expect(rect).toHaveAttribute('fill', '#171717');
  });

  test('BrandMark supports light and dark colors', () => {
    const { container: light } = render(<BrandMark variant="light" />);
    const { container: dark } = render(<BrandMark variant="dark" />);
    expect(light.querySelector('svg')).toHaveClass('text-[#D1533B]');
    expect(dark.querySelector('svg')).toHaveClass('text-[#E8634A]');
  });
});
