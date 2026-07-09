'use client';

import { useReducedMotion as useFramerReducedMotion } from 'framer-motion';

/**
 * Returns true if the user prefers reduced motion.
 * Use this to conditionally disable or simplify animations.
 */
export function useReducedMotion(): boolean {
  return useFramerReducedMotion() ?? false;
}

