import { useEffect, useState } from "react";
import { Icon } from "@/components/site/Icon";
import { saveFields, singleRecord, validateRecord } from "@/lib/admin-actions";
import type { SiteData } from "@/lib/site-data";
import { commit, ConfirmDialog, FormDialog, ViewDialog } from "./dialogs";
import { FieldValue } from "./FieldInput";
import type { Intent } from "./ListModule";
import { fromFormValues, toFormValues, type Field, type FormValues, type ModuleDef } from "./modules";
import { btnPrimary, iconBtn, panel } from "./styles";

type Dialog = { kind: "all" } | { kind: "view" | "edit" | "delete"; field: Field } | null;

const hasValue = (v: unknown) => (Array.isArray(v) ? v.length > 0 : String(v ?? "").trim() !== "");

/** Editor for content that exists once (branding, about, director, admissions…). */
export function SingleModule({ module, data, intent, onIntentDone }: { module: ModuleDef; data: SiteData; intent: Intent | null; onIntentDone: () => void }) {
  const [dialog, setDialog] = useState<Dialog>(null);
  const record = singleRecord(data, module);

  useEffect(() => {
    if (!intent) return;
    const field = module.fields.find((f) => f.key === intent.id);
    if (intent.action === "view" && field) setDialog({ kind: "view", field });
    onIntentDone();
  }, [intent, onIntentDone, module]);

  const save = (fields: Field[], values: FormValues) => commit((d) => saveFields(d, module, fromFormValues(fields, values)), "Changes saved.");

  const form = (fields: Field[], title: string) => (
    <FormDialog
      title={title}
      fields={fields}
      initial={toFormValues(fields, record)}
      data={data}
      validate={(v) => validateRecord(module, fields, v, data, null)}
      onSave={(v) => save(fields, v)}
      onClose={() => setDialog(null)}
    />
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-3xl text-navy">{module.label}</h2>
          <p className="mt-1 text-base text-muted-foreground">{module.description}</p>
        </div>
        <button type="button" className={btnPrimary} onClick={() => setDialog({ kind: "all" })}>
          <Icon name="pencil" className="h-4 w-4" /> Edit all
        </button>
      </div>

      <ul className={`${panel} mt-6 divide-y divide-border`}>
        {module.fields.map((f) => {
          const filled = hasValue(record[f.key]);
          return (
            <li key={f.key} className="flex flex-wrap items-center gap-4 p-4">
              <div className="min-w-0 flex-1 basis-56">
                <p className="eyebrow text-gold-deep">{f.label}</p>
                <div className="mt-1 min-w-0 text-base">
                  <FieldValue field={f} value={record[f.key]} compact />
                </div>
              </div>
              <div className="ml-auto flex gap-2">
                <button type="button" className={iconBtn} aria-label={`View ${f.label}`} title="View" onClick={() => setDialog({ kind: "view", field: f })}>
                  <Icon name="eye" className="h-4 w-4" />
                </button>
                <button type="button" className={iconBtn} aria-label={`${filled ? "Edit" : "Add"} ${f.label}`} title={filled ? "Edit" : "Add"} onClick={() => setDialog({ kind: "edit", field: f })}>
                  <Icon name={filled ? "pencil" : "plus"} className="h-4 w-4" />
                </button>
                {!f.required && filled ? (
                  <button type="button" className={`${iconBtn} text-destructive`} aria-label={`Delete ${f.label}`} title="Delete" onClick={() => setDialog({ kind: "delete", field: f })}>
                    <Icon name="trash" className="h-4 w-4" />
                  </button>
                ) : (
                  <span className="flex w-10 items-center justify-center text-[0.65rem] uppercase text-muted-foreground">{f.required ? "Req." : ""}</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {dialog?.kind === "all" && form(module.fields, `Edit ${module.label}`)}
      {dialog?.kind === "edit" && form([dialog.field], `Edit ${dialog.field.label}`)}
      {dialog?.kind === "view" && (
        <ViewDialog title={dialog.field.label} fields={[dialog.field]} record={record} onEdit={() => setDialog({ kind: "edit", field: dialog.field })} onClose={() => setDialog(null)} />
      )}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title={`Delete ${dialog.field.label}?`}
          text="This content will be removed from the website. You can add it again at any time."
          action="Delete"
          onConfirm={() => commit((d) => saveFields(d, module, { [dialog.field.key]: dialog.field.type === "list" ? [] : "" }), "Deleted.")}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}
