import React from 'react';

/**
 * Socialite Brand Logo System
 * - Geometric icon mark legible down to 16px (interlocking warm aperture / connection arcs)
 * - Variants: 'color' (coral + slate), 'monochrome' (currentColor), 'white' (inverted)
 * - Layouts: 'full' (mark + Instrument Serif wordmark), 'mark' (icon only), 'wordmark'
 */
export const BrandMark = ({ size = 28, variant = 'color', className = '' }) => {
  const isMono = variant === 'monochrome';
  const isWhite = variant === 'white';

  const outerColor = isWhite ? '#FFFFFF' : isMono ? 'currentColor' : '#E8634A';
  const accentColor = isWhite ? '#FFFFFF' : isMono ? 'currentColor' : '#475569';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`flex-shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Rounded lens frame */}
      <rect
        x="2.5"
        y="2.5"
        width="27"
        height="27"
        rx="8.5"
        stroke={outerColor}
        strokeWidth="2.6"
      />
      {/* Interlocking warm connection ring */}
      <circle
        cx="14.5"
        cy="17"
        r="5.5"
        stroke={outerColor}
        strokeWidth="2.5"
      />
      {/* Secondary spark node */}
      <circle
        cx="21.5"
        cy="10.5"
        r="2.6"
        fill={accentColor}
      />
    </svg>
  );
};

const BrandLogo = ({
  layout = 'full',
  variant = 'color',
  size = 'md',
  className = '',
}) => {
  const markSizes = {
    xs: 16,
    sm: 22,
    md: 28,
    lg: 40,
    xl: 52,
  };

  const textSizes = {
    xs: 'text-lg',
    sm: 'text-2xl',
    md: 'text-3xl',
    lg: 'text-4xl',
    xl: 'text-5xl',
  };

  const textColor =
    variant === 'white'
      ? 'text-white'
      : variant === 'monochrome'
      ? 'text-[#1A1A1A] dark:text-[#F0EDEA]'
      : 'text-coral-600 dark:text-coral-400';

  if (layout === 'mark') {
    return <BrandMark size={markSizes[size] || 28} variant={variant} className={className} />;
  }

  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      {layout === 'full' && (
        <BrandMark size={markSizes[size] || 28} variant={variant} />
      )}
      <span className={`font-serif italic tracking-tight leading-none ${textSizes[size] || 'text-3xl'} ${textColor}`}>
        Socialite
      </span>
    </span>
  );
};

export default BrandLogo;
