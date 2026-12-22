/**
 * What the header block draws, the site's own renderer: the title of a
 * page over what the page says of itself.
 */
export type BlockHeaderContent = {
  title: string;
  description?: string;
};

/**
 * What an edit of the header block changed of what it draws: the members
 * that were edited alone, a `description` that is `undefined` one that
 * was taken away.
 */
export type BlockHeaderEdit = Partial<BlockHeaderContent>;

/**
 * Props of the header block: what it draws, its settings, of which it
 * has none, and whether it is edited where it is drawn.
 */
export type BlockHeaderProps = BlockHeaderContent & {
  draw?: Record<string, never>;
  editing?: boolean;
};

declare module "@zoobzio/blocks" {
  interface Renderers {
    header: {
      props: BlockHeaderContent;
      draw: Record<string, never>;
    };
  }
}
