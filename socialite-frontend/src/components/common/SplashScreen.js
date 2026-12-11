import React from 'react';
import { motion } from 'framer-motion';
import BrandLogo from './BrandLogo';
import { usePrefersReducedMotion } from '../../utils/hooks';

/**
 * Polished Launch / Splash Screen (~1.2s on initial mount or during auth bootstrap).
 * Light mode: warm coral surface with white mark/wordmark.
 * Dark mode: #141414 charcoal surface with coral/white mark & progress feedback.
 */
const SplashScreen = ({ statusText = 'Connecting your circle…' }) => {
  const reducedMotion = usePrefersReducedMotion();

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Socialite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-coral-600 dark:bg-[#141414] text-white dark:text-[#F0EDEA] px-6"
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: reducedMotion ? 0 : 0.28, ease: 'easeOut' }}
        className="flex flex-col items-center text-center"
      >
        <div className="mb-4 p-3 rounded-2xl bg-white/15 dark:bg-[#1E1E1E] dark:border dark:border-[#2E2E2E] shadow-lg">
          <BrandLogo layout="mark" variant="white" size="xl" className="dark:hidden" />
          <BrandLogo layout="mark" variant="color" size="xl" className="hidden dark:inline-block" />
        </div>

        <h1 className="font-serif italic text-5xl sm:text-6xl tracking-tight text-white dark:text-[#F0EDEA] mb-2">
          Socialite
        </h1>
        <p className="text-xs font-medium text-white/90 dark:text-[#A8A29E] tracking-wide mb-6">
          {statusText}
        </p>

        {/* Progress indicator */}
        <div className="w-40 h-1 rounded-full bg-white/25 dark:bg-[#262626] overflow-hidden">
          <motion.div
            initial={reducedMotion ? { width: '100%' } : { x: '-100%' }}
            animate={reducedMotion ? { width: '100%' } : { x: '100%' }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { repeat: Infinity, duration: 1.0, ease: 'easeInOut' }
            }
            className="h-full w-2/3 rounded-full bg-white dark:bg-coral-500"
          />
        </div>
      </motion.div>
    </div>
  );
};

export default SplashScreen;
