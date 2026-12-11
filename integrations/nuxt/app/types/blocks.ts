import type { HeaderProps } from "@bbf/schema/types";

/*
 * The renderers the site has of its own, beside Foundation's: what each
 * draws, and every setting it has. A block of `@bbf/schema` names one as
 * its `renderer`, and `SITE_RENDERERS` holds the component that draws it.
 */
declare module "@zoobzio/blocks" {
  interface Renderers {
    header: { props: HeaderProps; draw: Record<string, never> };
  }
}

/**
 * Props of the header block: what it draws, and its settings, of which
 * it has none. Written out, and not read from `HeaderProps`: the compiler
 * of a component's props cannot follow a type inferred from a schema. The
 * renderer's entry above holds the two to one another, as an adapter's
 * fetch is checked against it.
 */
export type BlockHeaderProps = {
  title: string;
  description?: string;
  draw?: Record<string, never>;
};
