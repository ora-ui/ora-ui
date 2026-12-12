import type { source } from '@/docs/lib/source';

interface SectionLink {
  name: string;
  url: string;
}

export interface SidebarSection {
  title: string;
  pages: SectionLink[];
}

type Tree = typeof source.pageTree;

export function toSections(tree: Tree): SidebarSection[] {
  const sections: SidebarSection[] = [];
  for (const node of tree.children) {
    if (node.type === 'separator') {
      sections.push({ title: String(node.name ?? ''), pages: [] });
    } else if (node.type === 'page') {
      if (sections.length === 0) sections.push({ title: '', pages: [] });
      sections[sections.length - 1].pages.push({ name: String(node.name), url: node.url });
    }
  }
  return sections;
}

export function firstPageUrl(tree: Tree): string | undefined {
  return toSections(tree).flatMap((section) => section.pages)[0]?.url;
}
