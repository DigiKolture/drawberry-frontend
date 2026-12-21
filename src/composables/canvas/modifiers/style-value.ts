/**
 * Reads a stored style at a breakpoint. Most styles are stored per breakpoint
 * (`{ desktop, mobile }`), but some are stored as one plain value for every
 * breakpoint, such as the corner radius and shadow that card layouts set.
 * A style the element doesn't store reads as undefined.
 */
export const styleValueAt = (stored: unknown, breakpoint: string) => {
  if (stored === null || stored === undefined) return undefined;
  if (typeof stored === "object") {
    return (stored as Record<string, string | undefined>)[breakpoint];
  }
  return stored as string;
};
