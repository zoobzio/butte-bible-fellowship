/** Whether a path is a section's own page, or a page under it. */
export const isWithin = (path: string, section: string): boolean =>
  path === section || path.startsWith(`${section}/`);

/** The page a page is under: its path without its last segment. */
export const parentPath = (path: string): string => {
  return path.slice(0, path.lastIndexOf("/")) || "/";
};
