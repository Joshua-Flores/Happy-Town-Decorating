import { touch } from '../device';

/** On a phone or a tablet you tap instead of click. */
export const forTouch = (text: string): string => (touch ? text.replace(/\bClick/g, 'Tap').replace(/\bclick/g, 'tap') : text);
