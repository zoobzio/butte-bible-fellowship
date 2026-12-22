/**
 * Props of the header block, the site's own renderer: the title of a page
 * over what the page says of itself, and its settings, of which it has
 * none.
 */
export type BlockHeaderProps = {
  title: string;
  description?: string;
  draw?: Record<string, never>;
};

declare module "@zoobzio/blocks" {
  interface Renderers {
    header: {
      props: Omit<BlockHeaderProps, "draw">;
      draw: Record<string, never>;
    };
  }
}
