const PX_PER_MM = 96 / 25.4;

/** Height of one A4 page, in millimetres. */
export const A4_HEIGHT_MM = 297;

/** How far a sheet of `heightPx` CSS pixels goes past one A4 page, in mm (0 when it fits). */
export function overflowMm(heightPx: number) {
  // One pixel of tolerance: the browser rounds the 297mm minimum height.
  const excess = heightPx / PX_PER_MM - A4_HEIGHT_MM;
  return excess > 1 / PX_PER_MM ? Math.round(excess * 10) / 10 : 0;
}
