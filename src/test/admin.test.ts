import { beforeEach, describe, expect, it } from "vitest";

import { checkUpload } from "@/components/admin/image-upload";
import { MODULES, validateFields } from "@/components/admin/modules";
import { validateEnquiry } from "@/components/site/EnquiryForm";
import { deleteItem, saveItem } from "@/lib/admin-actions";
import { checkCredentials } from "@/lib/auth";
import { defaultData, ENQUIRY_STATUSES, type SiteData } from "@/lib/site-data";
import { mergeWithDefaults, resetSite, updateSite } from "@/lib/site-store";

const moduleFor = (key: string) => {
  const found = MODULES.find((m) => m.key === key);
  if (!found) throw new Error(`missing module ${key}`);
  return found;
};
const stored = (): SiteData => mergeWithDefaults(JSON.parse(window.localStorage.getItem("pa-demo-site-data-v1") ?? "null"));

describe("admin rules", () => {
  beforeEach(() => resetSite());

  it("accepts only the demo credentials", () => {
    expect(checkCredentials("admin", "Academy@$4939")).toBe(true);
    expect(checkCredentials("admin", "Academy@4939")).toBe(false);
    expect(checkCredentials("root", "Academy@$4939")).toBe(false);
  });

  it("keeps changes in the browser and restores demo data on reset", () => {
    updateSite((d) => saveItem(d, moduleFor("programs"), null, { title: "Cyber Awareness" }, () => "new"));
    expect(stored().programs.map((p) => p.title)).toContain("Cyber Awareness");
    updateSite((d) => deleteItem(d, moduleFor("programs"), "new"));
    expect(stored().programs.map((p) => p.title)).not.toContain("Cyber Awareness");
    resetSite();
    expect(window.localStorage.getItem("pa-demo-site-data-v1")).toBeNull();
  });

  it("offers the New, Contacted and Resolved enquiry statuses", () => {
    expect([...ENQUIRY_STATUSES]).toEqual(["New", "Contacted", "Resolved"]);
  });

  it("rejects missing required details and unsafe links", () => {
    const fields = moduleFor("banners").fields;
    const errors = validateFields(fields, { image: "", alt: "", heading: "", cta1Link: "javascript:alert(1)", cta2Link: "/training" });
    expect(Object.keys(errors).sort()).toEqual(["alt", "cta1Link", "heading", "image"]);
    expect(Object.keys(validateEnquiry({ name: "", email: "x", message: "hi" })).sort()).toEqual(["email", "message", "name"]);
  });

  it("limits the size of uploaded pictures", () => {
    expect(checkUpload({ type: "image/jpeg", size: 1024 })).toBeNull();
    expect(checkUpload({ type: "image/jpeg", size: 20 * 1024 * 1024 })).not.toBeNull();
    expect(checkUpload({ type: "application/pdf", size: 1024 })).not.toBeNull();
  });

  it("keeps gallery pictures when their category is renamed or deleted", () => {
    const categories = moduleFor("galleryCategories");
    const campus = defaultData.gallery.filter((g) => g.category === "Campus").length;
    const renamed = saveItem(defaultData, categories, "gc1", { name: "Grounds" }, () => "x");
    expect(renamed.gallery.filter((g) => g.category === "Grounds")).toHaveLength(campus);
    const removed = deleteItem(defaultData, categories, "gc1");
    expect(removed.gallery).toHaveLength(defaultData.gallery.length);
    expect(removed.gallery.filter((g) => g.category === "Campus")).toHaveLength(0);
  });
});
