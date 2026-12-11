import React from 'react';
import { motion } from 'framer-motion';
import BrandLogo from './BrandLogo';
import { usePrefersReducedMotion } from '../../utils/hooks';

/**
 * Launch / Splash Screen (~1.0s on initial mount or during auth bootstrap).
 * Uses the exact Socialite stacked mark + lowercase wordmark + tagline lockup.
 */
const SplashScreen = ({ statusText = 'A different way of seeing' }) => {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Socialite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FAFAF8] dark:bg-[#141414] text-[#1A1A1A] dark:text-[#F0EDEA] px-6"
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: reducedMotion ? 0 : 0.28, ease: 'easeOut' }}
        className="flex flex-col items-center text-center"
      >
        <BrandLogo layout="stacked" variant="auto" size="xl" showTagline className="mb-6" />

        <p className="text-[11px] font-medium text-[#5C5752] dark:text-[#A8A29E] tracking-wide mb-5">
          {statusText}
        </p>

        {/* Progress indicator */}
        <div className="w-40 h-1 rounded-full bg-[#E8E4DF] dark:bg-[#262626] overflow-hidden">
          <motion.div
            initial={reducedMotion ? { width: '100%' } : { x: '-100%' }}
            animate={reducedMotion ? { width: '100%' } : { x: '100%' }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { repeat: Infinity, duration: 1.0, ease: 'easeInOut' }
            }
            className="h-full w-2/3 rounded-full bg-[#D1533B] dark:bg-[#E8634A]"
          />
        </div>
      </motion.div>
    </div>
  );
};

export default SplashScreen;
