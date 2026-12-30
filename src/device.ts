/** A phone or a tablet: fingers instead of a mouse. */
export const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
