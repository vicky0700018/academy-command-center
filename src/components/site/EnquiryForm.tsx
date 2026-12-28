import { createContext, useContext, useEffect, useState, type FormEvent } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { newId, todayIso, updateSite, useSite } from "@/lib/site-store";
import { Icon } from "./Icon";
import { btnNavy, inputCls, labelCls } from "./ui";

export const AdmissionEnquiryContext = createContext<((defaultSubject?: string) => void) | null>(null);

export function useOpenAdmissionEnquiry() {
  return useContext(AdmissionEnquiryContext);
}

export function validateEnquiry(v: { name: string; email: string; message: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  if (v.name.trim().length < 2) errors["name"] = "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) errors["email"] = "Please enter a valid email address.";
  if (v.message.trim().length < 10) errors["message"] = "Please write at least 10 characters.";
  return errors;
}

export function EnquiryForm({
  type,
  defaultSubject = "",
  embedded = false,
  idPrefix,
  onClose,
}: {
  type: "Admission" | "Contact";
  defaultSubject?: string;
  embedded?: boolean;
  idPrefix?: string;
  onClose?: () => void;
}) {
  const { programs } = useSite();
  const fieldPrefix = idPrefix ?? type;
  const empty = { name: "", email: "", phone: "", subject: defaultSubject, message: "" };
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  const set = (k: keyof typeof empty, v: string) => setValues((s) => ({ ...s, [k]: v }));

  useEffect(() => {
    setValues((s) => (s.subject ? s : { ...s, subject: defaultSubject }));
  }, [defaultSubject]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const errs = validateEnquiry(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const ok = updateSite((d) => ({
      ...d,
      enquiries: [
        {
          id: newId(),
          type,
          name: values.name.trim().slice(0, 100),
          email: values.email.trim().slice(0, 200),
          phone: values.phone.trim().slice(0, 30),
          subject: values.subject.trim().slice(0, 150),
          message: values.message.trim().slice(0, 2000),
          status: "New",
          date: todayIso(),
        },
        ...d.enquiries,
      ],
    }));
    setFailed(!ok);
    if (ok) {
      setDone(true);
      setValues({ ...empty, subject: defaultSubject });
    }
  };

  if (done) {
    return (
      <div
        role="status"
        className={embedded ? "py-4 text-center" : "rounded-sm border border-gold/60 bg-card p-8 text-center shadow-elegant"}
      >
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-navy text-gold">
          <Icon name="check" className="h-7 w-7" />
        </span>
        <h3 className="mt-5 text-2xl text-navy">Enquiry recorded</h3>
        <p className="mt-3 text-muted-foreground">
          Thank you. This is a demo: your enquiry was saved in this browser only and no email was sent. It now appears in the admin panel under Enquiries.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <button type="button" onClick={() => setDone(false)} className="font-semibold text-royal underline-offset-4 hover:underline cursor-pointer">
            Send another enquiry
          </button>
          {onClose && (
            <button type="button" onClick={onClose} className={btnNavy}>
              Close
            </button>
          )}
        </div>
      </div>
    );
  }

  const err = (k: string) => (errors[k] ? <p className="mt-1 text-sm text-destructive">{errors[k]}</p> : null);
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={embedded ? "grid gap-4" : "grid gap-5 rounded-sm border border-border bg-card p-6 shadow-elegant sm:p-8"}
    >
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <div>
          <label htmlFor={`${fieldPrefix}-name`} className={labelCls}>Full name</label>
          <input id={`${fieldPrefix}-name`} className={inputCls} maxLength={100} value={values.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors["name"]} />
          {err("name")}
        </div>
        <div>
          <label htmlFor={`${fieldPrefix}-email`} className={labelCls}>Email</label>
          <input id={`${fieldPrefix}-email`} type="email" className={inputCls} maxLength={200} value={values.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors["email"]} />
          {err("email")}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        <div>
          <label htmlFor={`${fieldPrefix}-phone`} className={labelCls}>Phone (optional)</label>
          <input id={`${fieldPrefix}-phone`} type="tel" className={inputCls} maxLength={30} value={values.phone} onChange={(e) => set("phone", e.target.value)} />
        </div>
        <div>
          {type === "Admission" ? (
            <>
              <span id={`${fieldPrefix}-program-label`} className={labelCls}>Program of interest</span>
              <Select value={values.subject} onValueChange={(v) => set("subject", v)}>
                <SelectTrigger aria-labelledby={`${fieldPrefix}-program-label`} className="h-[46px] rounded-sm border-input bg-card text-base">
                  <SelectValue placeholder="Select a program" />
                </SelectTrigger>
                <SelectContent className="z-[60]">
                  {programs.map((p) => (
                    <SelectItem key={p.id} value={p.title}>
                      {p.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          ) : (
            <>
              <label htmlFor={`${fieldPrefix}-subject`} className={labelCls}>Subject (optional)</label>
              <input id={`${fieldPrefix}-subject`} className={inputCls} maxLength={150} value={values.subject} onChange={(e) => set("subject", e.target.value)} />
            </>
          )}
        </div>
      </div>
      <div>
        <label htmlFor={`${fieldPrefix}-message`} className={labelCls}>Message</label>
        <textarea id={`${fieldPrefix}-message`} rows={embedded ? 4 : 5} className={inputCls} maxLength={2000} value={values.message} onChange={(e) => set("message", e.target.value)} aria-invalid={!!errors["message"]} />
        {err("message")}
      </div>
      {failed && <p className="text-sm text-destructive">Your browser's storage is full, so the enquiry could not be saved.</p>}
      <div className="grid gap-3 sm:flex sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">Demo form: enquiries are stored in this browser, not emailed.</p>
        <button type="submit" className={btnNavy}>
          {type === "Admission" ? "Submit Admission Enquiry" : "Send Message"}
        </button>
      </div>
    </form>
  );
}

export function AdmissionEnquiryDialog({
  open,
  defaultSubject = "",
  onOpenChange,
}: {
  open: boolean;
  defaultSubject?: string;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-full w-full max-w-2xl flex-col gap-0 overflow-hidden border-gold/50 bg-card p-0 shadow-elegant sm:rounded-sm">
        <DialogHeader className="shrink-0 border-b border-border bg-card px-5 py-4 pr-12 text-left sm:px-6 sm:py-5">
          <p className="eyebrow text-gold-deep">Admission Enquiry</p>
          <DialogTitle className="font-display text-2xl font-normal text-navy sm:text-3xl">Ask the Admissions Desk</DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Submit your details and program of interest to get started.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5">
          <EnquiryForm
            key={open ? `open-${defaultSubject}` : "closed"}
            type="Admission"
            idPrefix="AdmissionModal"
            defaultSubject={defaultSubject}
            embedded
            onClose={() => onOpenChange(false)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
