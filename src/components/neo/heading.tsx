import * as React from "react";

/**
 * neo/ui: headings that fit the page they are placed in.
 *
 * Components title themselves with <Heading level={3} base={3}>: with no provider they render the
 * h3 they always did. Wrap a region in <HeadingLevel level={2}> and the same component starts at h2,
 * with its inner headings shifted by the same amount, so the page outline never skips a level.
 */
const HeadingLevelContext = React.createContext<number | null>(null);

function HeadingLevel({ level, children }: { level: 1 | 2 | 3 | 4 | 5 | 6; children: React.ReactNode }) {
  return <HeadingLevelContext.Provider value={level}>{children}</HeadingLevelContext.Provider>;
}

type HeadingProps = React.ComponentProps<"h2"> & {
  /** The level this heading has inside its component when no provider is present. */
  level: 1 | 2 | 3 | 4 | 5 | 6;
  /** The component's own top heading level; inner headings keep their distance from it. */
  base?: 1 | 2 | 3 | 4 | 5 | 6;
};

function Heading({ level, base = level, ...props }: HeadingProps) {
  const start = React.useContext(HeadingLevelContext);
  const resolved = Math.min(6, Math.max(1, start == null ? level : start + (level - base)));
  const Tag = `h${resolved}` as "h2";
  return <Tag {...props} />;
}

export { Heading, HeadingLevel };
