/** Motion runs unless the visitor's device asks for less, or they pressed "Pause motion". */
export const motionAllowed = () =>
  document.documentElement.dataset.motion !== 'off' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
