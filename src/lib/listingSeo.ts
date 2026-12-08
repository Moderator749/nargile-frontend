/**
 * Which title, description and H1 a category page uses, in order: the
 * panel's own (Kategoriler › SEO, stored per language by the API), then the
 * shop's written ones (lib/categorySeo, `own`), then the generated defaults.
 * A panel title is written whole, so it stands as the <title> (absolute).
 */

export interface PanelSeo {
  meta_title?: string | null;
  meta_description?: string | null;
  h1?: string | null;
}

export interface WrittenSeo {
  title: string;
  description: string;
  absolute?: boolean;
  h1?: string;
}

export function categoryHead(
  panel: PanelSeo,
  own: WrittenSeo | null | undefined,
  defaults: { title: string; description: string },
): { title: string; absolute?: boolean; description: string; h1?: string } {
  const title = panel.meta_title?.trim();
  return {
    title: title || own?.title || defaults.title,
    absolute: title ? true : own?.absolute,
    description: panel.meta_description?.trim() || own?.description || defaults.description,
    h1: panel.h1?.trim() || own?.h1,
  };
}
