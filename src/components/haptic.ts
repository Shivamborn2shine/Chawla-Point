/** A tiny tap on phones that support it (Android). Silent everywhere else, and off when reduced motion is on. */
export const tick = (ms = 9) => {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) navigator.vibrate?.(ms);
};
