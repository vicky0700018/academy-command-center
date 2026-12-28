import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { SiteData } from "@/lib/site-data";
import { updateSite } from "@/lib/site-store";
import { FieldInput, FieldValue } from "./FieldInput";
import type { Field, FormValues } from "./modules";
import { btnDanger, btnPrimary, btnSmall } from "./styles";

const contentCls = "max-h-[90vh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto";

/** Saves a change and tells the admin whether it worked. */
export function commit(fn: (d: SiteData) => SiteData, message: string): boolean {
  const ok = updateSite(fn);
  if (ok) toast.success(message);
  else toast.error("Not saved: this browser's storage is full or blocked. Remove some uploaded pictures or use image links.");
  return ok;
}

export function FormDialog({
  title,
  fields,
  initial,
  data,
  validate,
  onSave,
  onClose,
}: {
  title: string;
  fields: Field[];
  initial: FormValues;
  data: SiteData;
  validate: (values: FormValues) => Record<string, string>;
  /** Returns true when the change was stored. */
  onSave: (values: FormValues) => boolean;
  onClose: () => void;
}) {
  const [values, setValues] = useState<FormValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error("Please correct the highlighted fields.");
      return;
    }
    if (onSave(values)) onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={contentCls}>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-normal text-navy">{title}</DialogTitle>
          <DialogDescription>Fields marked * are required.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="grid gap-5">
          {fields.map((f) => (
            <FieldInput
              key={f.key}
              field={f}
              value={values[f.key] ?? ""}
              error={errors[f.key]}
              data={data}
              onChange={(v) => setValues((s) => ({ ...s, [f.key]: v }))}
            />
          ))}
          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <button type="button" className={btnSmall} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={btnPrimary}>
              Save changes
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ViewDialog({
  title,
  fields,
  record,
  onEdit,
  onClose,
}: {
  title: string;
  fields: Field[];
  record: Record<string, unknown>;
  onEdit: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={contentCls}>
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-normal text-navy">{title}</DialogTitle>
          <DialogDescription>Preview of the saved details.</DialogDescription>
        </DialogHeader>
        <dl className="grid gap-4">
          {fields.map((f) => (
            <div key={f.key} className="border-b border-border pb-3">
              <dt className="eyebrow text-gold-deep">{f.label}</dt>
              <dd className="mt-1 min-w-0 text-base">
                <FieldValue field={f} value={record[f.key]} />
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={btnSmall} onClick={onClose}>
            Close
          </button>
          <button type="button" className={btnPrimary} onClick={onEdit}>
            Edit
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmDialog({
  title,
  text,
  action,
  onConfirm,
  onClose,
}: {
  title: string;
  text: string;
  action: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent className="w-[calc(100%-1.5rem)]">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-2xl font-normal text-navy">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-base">{text}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2">
          <AlertDialogCancel className={btnSmall}>Cancel</AlertDialogCancel>
          <AlertDialogAction className={btnDanger} onClick={onConfirm}>
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
