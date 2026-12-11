// Reusable Loading Spinner Component aligned with Socialite design system
import React from 'react';

const LoadingSpinner = ({
  size = 'medium',
  color = 'coral',
  text = null,
  fullScreen = false,
}) => {
  const sizeClasses = {
    small: 'w-4 h-4 border-2',
    medium: 'w-8 h-8 border-[3px]',
    large: 'w-12 h-12 border-4',
  };

  const colorClasses = {
    coral: 'border-coral-500',
    blue: 'border-calm-600',
    white: 'border-white',
    gray: 'border-calm-500',
  };

  const spinner = (
    <div className="flex flex-col items-center gap-3" role="status" aria-label={text || 'Loading'}>
      <div
        className={`${sizeClasses[size] || sizeClasses.medium} ${colorClasses[color] || colorClasses.coral} border-t-transparent rounded-full animate-spin`}
      />
      {text && (
        <p className="text-xs text-[#5C5752] dark:text-[#A8A29E] font-medium">
          {text}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-[#FAFAF8]/90 dark:bg-[#141414]/90 backdrop-blur-sm flex items-center justify-center z-50">
        {spinner}
      </div>
    );
  }

  return spinner;
};

export const DotSpinner = ({ size = 'medium' }) => {
  const sizeClasses = {
    small: 'w-1.5 h-1.5',
    medium: 'w-2 h-2',
    large: 'w-3 h-3',
  };

  return (
    <div className="flex items-center gap-1" role="status" aria-label="Loading">
      <div
        className={`${sizeClasses[size]} bg-coral-500 rounded-full animate-bounce`}
        style={{ animationDelay: '0ms' }}
      />
      <div
        className={`${sizeClasses[size]} bg-coral-500 rounded-full animate-bounce`}
        style={{ animationDelay: '150ms' }}
      />
      <div
        className={`${sizeClasses[size]} bg-coral-500 rounded-full animate-bounce`}
        style={{ animationDelay: '300ms' }}
      />
    </div>
  );
};

export const SkeletonLoader = ({ lines = 3, className = '' }) => {
  const widths = ['85%', '95%', '72%', '88%', '64%'];
  return (
    <div className={`space-y-3 ${className}`}>
      {[...Array(lines)].map((_, i) => (
        <div
          key={i}
          className="h-3.5 rounded animate-shimmer"
          style={{ width: widths[i % widths.length] }}
        />
      ))}
    </div>
  );
};

export const CardSkeleton = () => {
  return (
    <div className="card-base overflow-hidden shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-3 p-4">
        <div className="w-9 h-9 rounded-full animate-shimmer" />
        <div className="flex-1 space-y-2">
          <div className="h-3 rounded animate-shimmer w-1/3" />
          <div className="h-2.5 rounded animate-shimmer w-1/5" />
        </div>
      </div>

      {/* Image */}
      <div className="w-full aspect-square max-h-[420px] animate-shimmer" />

      {/* Content */}
      <div className="p-4 space-y-3">
        <div className="flex gap-4">
          <div className="h-6 w-6 rounded animate-shimmer" />
          <div className="h-6 w-6 rounded animate-shimmer" />
          <div className="h-6 w-6 rounded animate-shimmer" />
        </div>
        <div className="space-y-2">
          <div className="h-3 rounded animate-shimmer w-full" />
          <div className="h-3 rounded animate-shimmer w-3/4" />
        </div>
      </div>
    </div>
  );
};

export default LoadingSpinner;
