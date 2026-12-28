import { useEffect, useState } from "react";
import { Icon } from "@/components/site/Icon";
import { Img } from "@/components/site/Img";
import { inputCls } from "@/components/site/ui";
import { deleteItem, listRows, saveItem, validateRecord, type Row } from "@/lib/admin-actions";
import { ENQUIRY_STATUSES, type SiteData } from "@/lib/site-data";
import { formatDate, newId, todayIso } from "@/lib/site-store";
import { commit, ConfirmDialog, FormDialog, ViewDialog } from "./dialogs";
import { fromFormValues, toFormValues, type FormValues, type ModuleDef } from "./modules";
import { btnPrimary, iconBtn, panel } from "./styles";

export interface Intent {
  module: string;
  action?: "create" | "view";
  id?: string;
  query?: string;
}

type Dialog = { kind: "create" } | { kind: "view" | "edit" | "delete"; id: string } | null;

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));

export const rowTitle = (module: ModuleDef, row: Row) => str(row[module.titleField ?? "title"]) || "Untitled";

function sortRows(module: ModuleDef, rows: Row[]): Row[] {
  if (module.key === "sections") return [...rows].sort((a, b) => Number(a["order"]) - Number(b["order"]));
  if (["events", "notices", "enquiries"].includes(module.key)) return [...rows].sort((a, b) => str(b["date"]).localeCompare(str(a["date"])));
  return rows;
}

function newValues(module: ModuleDef, data: SiteData): FormValues {
  const values = toFormValues(module.fields, {});
  if (module.key === "sections") {
    values["type"] = "custom";
    values["order"] = String(Math.max(0, ...data.sections.map((s) => s.order)) + 1);
  }
  if (module.key === "events" || module.key === "notices" || module.key === "enquiries") values["date"] = todayIso();
  if (module.key === "enquiries") {
    values["type"] = "Admission";
    values["status"] = "New";
  }
  return values;
}

export const statusTone: Record<string, string> = {
  New: "bg-gold/30 text-navy",
  Contacted: "bg-secondary text-royal",
  Resolved: "bg-success/15 text-success",
};

export function ListModule({ module, data, intent, onIntentDone }: { module: ModuleDef; data: SiteData; intent: Intent | null; onIntentDone: () => void }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const singular = module.singular ?? "item";
  const isEnquiries = module.key === "enquiries";

  useEffect(() => {
    if (!intent) return;
    if (intent.action === "create") setDialog({ kind: "create" });
    if (intent.action === "view" && intent.id) setDialog({ kind: "view", id: intent.id });
    if (intent.query !== undefined) setQuery(intent.query);
    onIntentDone();
  }, [intent, onIntentDone]);

  const all = sortRows(module, listRows(data, module));
  const q = query.trim().toLowerCase();
  const rows = all.filter(
    (r) => (!q || module.fields.some((f) => f.type !== "image" && str(r[f.key]).toLowerCase().includes(q))) && (!isEnquiries || status === "All" || r["status"] === status),
  );
  const current = dialog && "id" in dialog ? all.find((r) => r.id === dialog.id) : undefined;

  const subtitle = (r: Row) => {
    if (module.key === "galleryCategories") {
      const n = data.gallery.filter((g) => g.category === r["name"]).length;
      return `${n} ${n === 1 ? "picture" : "pictures"}`;
    }
    if (isEnquiries) return `${str(r["type"])} · ${formatDate(str(r["date"]))} · ${str(r["subject"]) || "No subject"}`;
    if (module.key === "notices") return `${str(r["category"])} · ${formatDate(str(r["date"]))}`;
    if (module.key === "events") return `${formatDate(str(r["date"]))} · ${str(r["date"]) >= todayIso() ? "Upcoming" : "Past"}`;
    if (module.key === "gallery") return str(r["category"]) || "No category";
    return module.subtitleField ? str(r[module.subtitleField]) : "";
  };

  const save = (id: string | null, values: FormValues) =>
    commit(
      (d) => saveItem(d, module, id, fromFormValues(module.fields, values), newId),
      `${singular[0]?.toUpperCase()}${singular.slice(1)} ${id ? "updated" : "added"}.`,
    );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-3xl text-navy">{module.label}</h2>
          <p className="mt-1 text-base text-muted-foreground">{module.description}</p>
        </div>
        <button type="button" className={btnPrimary} onClick={() => setDialog({ kind: "create" })}>
          <Icon name="plus" className="h-4 w-4" /> Add {singular}
        </button>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
        <input type="search" className={inputCls} placeholder={`Search ${module.label.toLowerCase()}`} aria-label={`Search ${module.label}`} value={query} onChange={(e) => setQuery(e.target.value)} />
        {isEnquiries && (
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
            {["All", ...ENQUIRY_STATUSES].map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={status === s}
                onClick={() => setStatus(s)}
                className={`rounded-sm border px-3 py-2 text-sm font-semibold transition cursor-pointer ${status === s ? "border-navy bg-navy text-gold" : "border-border bg-card text-navy hover:border-gold"}`}
              >
                {s} ({s === "All" ? all.length : all.filter((r) => r["status"] === s).length})
              </button>
            ))}
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <p className={`${panel} mt-4 p-10 text-center text-muted-foreground`}>
          {all.length === 0 ? `Nothing here yet. Use “Add ${singular}” to create the first one.` : "No entries match your search."}
        </p>
      ) : (
        <ul className={`${panel} mt-4 divide-y divide-border`}>
          {rows.map((r) => {
            const title = rowTitle(module, r);
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-4 p-4">
                {module.imageField &&
                  (str(r[module.imageField]) ? (
                    <Img src={str(r[module.imageField])} alt="" className="h-14 w-20 shrink-0 rounded-sm object-cover" />
                  ) : (
                    <span className="flex h-14 w-20 shrink-0 items-center justify-center rounded-sm bg-muted text-muted-foreground">
                      <Icon name={module.icon} />
                    </span>
                  ))}
                <div className="min-w-0 flex-1 basis-40">
                  <p className="truncate font-semibold text-navy">{title}</p>
                  <p className="truncate text-sm text-muted-foreground">{subtitle(r)}</p>
                </div>
                <div className="ml-auto flex flex-wrap items-center gap-2">
                  {module.key === "sections" && r["enabled"] === false && <span className="rounded-sm bg-muted px-2 py-1 text-xs font-semibold text-muted-foreground">Hidden</span>}
                  {isEnquiries && (
                    <div className="flex overflow-hidden rounded-sm border border-border" role="group" aria-label={`Status for ${title}`}>
                      {ENQUIRY_STATUSES.map((s) => (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={r["status"] === s}
                          onClick={() => r["status"] !== s && commit((d) => saveItem(d, module, r.id, { status: s }, newId), `Marked as ${s}.`)}
                          className={`px-2.5 py-2 text-xs font-semibold transition cursor-pointer ${r["status"] === s ? statusTone[s] : "text-muted-foreground hover:bg-accent"}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                  <button type="button" className={iconBtn} aria-label={`View ${title}`} title="View" onClick={() => setDialog({ kind: "view", id: r.id })}>
                    <Icon name="eye" className="h-4 w-4" />
                  </button>
                  <button type="button" className={iconBtn} aria-label={`Edit ${title}`} title="Edit" onClick={() => setDialog({ kind: "edit", id: r.id })}>
                    <Icon name="pencil" className="h-4 w-4" />
                  </button>
                  <button type="button" className={`${iconBtn} text-destructive`} aria-label={`Delete ${title}`} title="Delete" onClick={() => setDialog({ kind: "delete", id: r.id })}>
                    <Icon name="trash" className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {dialog?.kind === "create" && (
        <FormDialog
          title={`Add ${singular}`}
          fields={module.fields}
          initial={newValues(module, data)}
          data={data}
          validate={(v) => validateRecord(module, module.fields, v, data, null)}
          onSave={(v) => save(null, v)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "edit" && current && (
        <FormDialog
          title={`Edit ${singular}`}
          fields={module.fields}
          initial={toFormValues(module.fields, current)}
          data={data}
          validate={(v) => validateRecord(module, module.fields, v, data, current.id)}
          onSave={(v) => save(current.id, v)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "view" && current && (
        <ViewDialog title={rowTitle(module, current)} fields={module.fields} record={current} onEdit={() => setDialog({ kind: "edit", id: current.id })} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "delete" && current && (
        <ConfirmDialog
          title={`Delete this ${singular}?`}
          text={`“${rowTitle(module, current)}” will be removed from the website. This cannot be undone.${module.key === "galleryCategories" ? " Its pictures stay in the gallery without a category." : ""}`}
          action="Delete"
          onConfirm={() => commit((d) => deleteItem(d, module, current.id), "Deleted.")}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
