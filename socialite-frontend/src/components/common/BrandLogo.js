import React from 'react';

/**
 * Socialite Brand Logo System (Faithful scalable SVG recreation of reference brand mark)
 *
 * Geometry (100x100 viewBox centered at 50,52):
 * - Outer clockwise arc (r=38, stroke 6.4, round cap): -44° to -150° with terminal dot (r=5.2) at top-right
 * - Inner clockwise arc (r=24.5, stroke 4.5, round cap): 135° to 0°
 * - Central 4-pointed concave star
 *
 * Variants:
 * - 'auto' (default): #D1533B mark + #1A1A1A wordmark in light mode; #E8634A + #F0EDEA in dark mode
 * - 'light': #D1533B mark + #1A1A1A wordmark
 * - 'dark': #E8634A mark + #F0EDEA wordmark
 * - 'white': #FFFFFF mark + #FFFFFF wordmark (for coral/dark surfaces)
 * - 'monochrome': currentColor
 *
 * Layouts:
 * - 'horizontal' (or 'full'): mark + lowercase `socialite` side by side
 * - 'stacked': centered mark above `socialite` + optional `A DIFFERENT WAY OF SEEING` tagline
 * - 'icon' (or 'mark'): standalone mark
 * - 'app-icon': rounded dark square (#171717) housing the #E8634A mark
 */

const MARK_PATHS = (
  <>
    {/* Outer clockwise arc (-44 deg to -150 deg) + top-right terminal dot */}
    <path
      d="M 77.33 25.6 A 38 38 0 1 1 17.09 33"
      stroke="currentColor"
      strokeWidth="6.4"
      strokeLinecap="round"
      fill="none"
    />
    <circle cx="77.33" cy="25.6" r="5.2" fill="currentColor" />

    {/* Inner clockwise arc (135 deg to 0 deg) */}
    <path
      d="M 32.68 69.32 A 24.5 24.5 0 1 1 74.5 52"
      stroke="currentColor"
      strokeWidth="4.5"
      strokeLinecap="round"
      fill="none"
    />

    {/* Central 4-pointed star */}
    <path
      d="M 50 39.5 Q 52.4 49.8 63.8 52 Q 52.4 54.2 50 64.5 Q 47.6 54.2 36.2 52 Q 47.6 49.8 50 39.5 Z"
      fill="currentColor"
    />
  </>
);

function resolveColors(variant) {
  switch (variant) {
    case 'light':
      return {
        mark: 'text-[#D1533B]',
        word: 'text-[#1A1A1A]',
        tagline: 'text-[#5C5752]',
      };
    case 'dark':
      return {
        mark: 'text-[#E8634A]',
        word: 'text-[#F0EDEA]',
        tagline: 'text-[#A8A29E]',
      };
    case 'white':
      return {
        mark: 'text-white',
        word: 'text-white',
        tagline: 'text-white/85',
      };
    case 'monochrome':
      return {
        mark: 'text-current',
        word: 'text-current',
        tagline: 'text-current opacity-75',
      };
    case 'auto':
    case 'color':
    default:
      return {
        mark: 'text-[#D1533B] dark:text-[#E8634A]',
        word: 'text-[#1A1A1A] dark:text-[#F0EDEA]',
        tagline: 'text-[#5C5752] dark:text-[#A8A29E]',
      };
  }
}

export const BrandMark = ({ size = 28, variant = 'auto', className = '' }) => {
  const { mark } = resolveColors(variant);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`flex-shrink-0 ${mark} ${className}`}
      aria-hidden="true"
    >
      {MARK_PATHS}
    </svg>
  );
};

export const BrandAppIcon = ({ size = 40, variant = 'dark', className = '' }) => {
  const bg = variant === 'light' ? '#FAFAF8' : '#171717';
  const stroke = variant === 'light' ? '#D1533B' : '#E8634A';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`flex-shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="100" height="100" rx="22" fill={bg} />
      <g
        transform="translate(50 50) scale(0.76) translate(-50 -52)"
        style={{ color: stroke }}
      >
        {MARK_PATHS}
      </g>
    </svg>
  );
};

const BrandLogo = ({
  layout = 'horizontal',
  variant = 'auto',
  size = 'md',
  showTagline = false,
  className = '',
}) => {
  const markSizes = {
    xs: 18,
    sm: 24,
    md: 30,
    lg: 54,
    xl: 68,
  };

  const wordSizes = {
    xs: 'text-base',
    sm: 'text-xl',
    md: 'text-2xl',
    lg: 'text-3xl',
    xl: 'text-4xl',
  };

  const { word, tagline } = resolveColors(variant);
  const resolvedMarkSize = markSizes[size] || 30;
  const resolvedWordSize = wordSizes[size] || 'text-2xl';

  if (layout === 'icon' || layout === 'mark') {
    return <BrandMark size={resolvedMarkSize} variant={variant} className={className} />;
  }

  if (layout === 'app-icon') {
    return (
      <BrandAppIcon
        size={resolvedMarkSize}
        variant={variant === 'light' ? 'light' : 'dark'}
        className={className}
      />
    );
  }

  if (layout === 'stacked') {
    return (
      <div className={`inline-flex flex-col items-center text-center select-none ${className}`}>
        <BrandMark size={resolvedMarkSize} variant={variant} className="mb-2.5" />
        <span
          className={`font-sans font-semibold lowercase tracking-[-0.025em] leading-none ${resolvedWordSize} ${word}`}
        >
          socialite
        </span>
        {showTagline && (
          <span
            className={`mt-2 text-[10px] font-medium uppercase tracking-[0.16em] ${tagline}`}
          >
            A different way of seeing
          </span>
        )}
      </div>
    );
  }

  // Default: 'horizontal' (or legacy 'full')
  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      <BrandMark size={resolvedMarkSize} variant={variant} />
      <span
        className={`font-sans font-semibold lowercase tracking-[-0.025em] leading-none ${resolvedWordSize} ${word}`}
      >
        socialite
      </span>
    </span>
  );
};

export default BrandLogo;
