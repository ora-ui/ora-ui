import { defineDocs, defineConfig } from 'fumadocs-mdx/config';

export const docs = defineDocs({
  dir: 'docs/content/components',
});

interface MdNode {
  type: string;
  depth?: number;
  value?: string;
  children?: MdNode[];
}

const propSectionTitles = new Set(['API Reference', 'Props']);

/*
 * The hand-written prop tables are hidden until they are reworked. Each page
 * keeps its section in the MDX and this drops the whole section, so deleting
 * this plugin brings them all back.
 */
function remarkHidePropTables() {
  return (tree: MdNode) => {
    const nodes = tree.children ?? [];
    const isH2 = (node: MdNode) => node.type === 'heading' && node.depth === 2;
    const start = nodes.findIndex(
      (node) => isH2(node) && propSectionTitles.has(node.children?.[0]?.value ?? '')
    );
    if (start === -1) return;
    const next = nodes.findIndex((node, i) => i > start && isH2(node));
    nodes.splice(start, (next === -1 ? nodes.length : next) - start);
  };
}

export default defineConfig({
  mdxOptions: {
    remarkPlugins: (plugins) => [remarkHidePropTables, ...plugins],
    rehypeCodeOptions: {
      themes: {
        light: 'github-light-default',
        dark: 'github-dark',
      },
    },
  },
});
