/** How much of the left and right of the screen the camera notch takes. */
const notch = { left: 0, right: 0 };
function measure(): void {
  const css = getComputedStyle(document.documentElement);
  notch.left = parseFloat(css.getPropertyValue('--notch-l')) || 0;
  notch.right = parseFloat(css.getPropertyValue('--notch-r')) || 0;
}
measure();
addEventListener('resize', measure);

/** Where something `w` wide goes, so that it stays on the screen and beside the list and the buttons in the corner instead of covering them. */
export function keepClear(x: number, y: number, w: number, edge: number): [number, number] {
  const left = edge + notch.left, right = innerWidth - edge - notch.right;
  const list = document.querySelector('#list')?.getBoundingClientRect(), corner = document.querySelector('#corner')?.getBoundingClientRect();
  let from = left, to = list && y < list.bottom + 8 ? list.left - 12 : right;
  if (corner && y < corner.bottom + 8) {
    if (to - corner.right - 12 >= w) from = corner.right + 12;
    else y = corner.bottom + 8; // no room beside it, so under it
  }
  if (to - from < w) to = right;
  return [Math.max(from, Math.min(to - w, x)), y];
}
