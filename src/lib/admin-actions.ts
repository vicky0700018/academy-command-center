import { validateFields, type Field, type FormValues, type ModuleDef } from "@/components/admin/modules";
import type { SiteData } from "@/lib/site-data";

/** Pure content operations used by the admin panel. */
export type Row = { id: string } & Record<string, unknown>;

export function listRows(data: SiteData, module: ModuleDef): Row[] {
  return data[module.dataKey] as unknown as Row[];
}

export function singleRecord(data: SiteData, module: ModuleDef): Record<string, unknown> {
  return data[module.dataKey] as unknown as Record<string, unknown>;
}

const renameCategory = (data: SiteData, from: string, to: string): SiteData => ({
  ...data,
  gallery: data.gallery.map((g) => (g.category === from ? { ...g, category: to } : g)),
});

/** Adds an item when id is null, otherwise updates that item. */
export function saveItem(data: SiteData, module: ModuleDef, id: string | null, item: Record<string, unknown>, makeId: () => string): SiteData {
  const rows = listRows(data, module);
  const next: Row[] = id ? rows.map((r) => (r.id === id ? { ...r, ...item } : r)) : [...rows, { ...item, id: makeId() }];
  const out = { ...data, [module.dataKey]: next } as SiteData;
  if (module.dataKey === "galleryCategories" && id) {
    const before = data.galleryCategories.find((c) => c.id === id)?.name;
    const after = String(item["name"] ?? "");
    if (before && before !== after) return renameCategory(out, before, after);
  }
  return out;
}

export function deleteItem(data: SiteData, module: ModuleDef, id: string): SiteData {
  const out = { ...data, [module.dataKey]: listRows(data, module).filter((r) => r.id !== id) } as SiteData;
  if (module.dataKey === "galleryCategories") {
    const name = data.galleryCategories.find((c) => c.id === id)?.name;
    // Photos are kept: they stay under "All" without a category.
    if (name) return renameCategory(out, name, "");
  }
  return out;
}

export function saveFields(data: SiteData, module: ModuleDef, patch: Record<string, unknown>): SiteData {
  return { ...data, [module.dataKey]: { ...singleRecord(data, module), ...patch } } as SiteData;
}

export function validateRecord(module: ModuleDef, fields: Field[], values: FormValues, data: SiteData, id: string | null): Record<string, string> {
  const errors = validateFields(fields, values);
  if (module.dataKey === "galleryCategories" && !errors["name"]) {
    const name = String(values["name"] ?? "").trim().toLowerCase();
    if (name === "all" || data.galleryCategories.some((c) => c.id !== id && c.name.toLowerCase() === name)) {
      errors["name"] = "That category name is already used.";
    }
  }
  return errors;
}
