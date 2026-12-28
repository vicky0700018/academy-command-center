import { useRef, useState } from "react";
import { Icon } from "@/components/site/Icon";
import { Img } from "@/components/site/Img";
import { inputCls, labelCls } from "@/components/site/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { SiteData } from "@/lib/site-data";
import { processImage } from "./image-upload";
import type { Field } from "./modules";
import { btnSmall } from "./styles";

export function FieldInput({
  field,
  value,
  error,
  data,
  onChange,
}: {
  field: Field;
  value: string | boolean;
  error: string | undefined;
  data: SiteData;
  onChange: (v: string | boolean) => void;
}) {
  const id = `field-${field.key}`;
  const text = typeof value === "string" ? value : "";
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const options = field.options?.(data) ?? [];

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setUploadError("");
    const result = await processImage(file);
    setBusy(false);
    if ("error" in result) setUploadError(result.error);
    else onChange(result.url);
    if (fileRef.current) fileRef.current.value = "";
  };

  const label = (
    <label htmlFor={id} id={`${id}-label`} className={labelCls}>
      {field.label}
      {field.required && <span className="ml-1 text-destructive" aria-hidden="true">*</span>}
    </label>
  );
  const common = { id, className: inputCls, "aria-invalid": !!error, "aria-required": !!field.required };

  let control;
  if (field.type === "toggle") {
    control = (
      <div className="flex items-center gap-3">
        <Switch id={id} checked={Boolean(value)} onCheckedChange={(v) => onChange(v)} />
        <span className="text-sm text-muted-foreground">{value ? "Yes" : "No"}</span>
      </div>
    );
  } else if (field.type === "textarea" || field.type === "list") {
    control = <textarea {...common} rows={field.type === "list" ? 6 : 5} value={text} onChange={(e) => onChange(e.target.value)} />;
  } else if (field.type === "select") {
    control = (
      <Select value={options.includes(text) ? text : ""} onValueChange={(v) => onChange(v)}>
        <SelectTrigger id={id} aria-invalid={!!error} className="h-[46px] rounded-sm border-input bg-card text-base">
          <SelectValue placeholder="Choose one" />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              <span className="flex items-center gap-2">
                {field.key === "icon" && <Icon name={o} className="h-4 w-4" />}
                {o}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  } else if (field.type === "image") {
    control = (
      <div className="grid gap-3">
        {text && <Img src={text} alt="Current picture preview" className="h-36 w-full max-w-xs rounded-sm border border-gold/50 object-cover" />}
        <input {...common} type="text" placeholder="/images/… or https://…" value={text.startsWith("data:") ? "" : text} onChange={(e) => onChange(e.target.value)} />
        <div className="flex flex-wrap items-center gap-2">
          <input ref={fileRef} type="file" accept="image/*" className="sr-only" aria-label={`Upload ${field.label}`} onChange={(e) => void onFile(e.target.files?.[0])} />
          <button type="button" className={btnSmall} disabled={busy} onClick={() => fileRef.current?.click()}>
            <Icon name="upload" className="h-4 w-4" /> {busy ? "Preparing…" : "Upload picture"}
          </button>
          {text && (
            <button type="button" className={btnSmall} onClick={() => onChange("")}>
              <Icon name="close" className="h-4 w-4" /> Remove picture
            </button>
          )}
          {text.startsWith("data:") && <span className="text-sm text-muted-foreground">Uploaded picture</span>}
        </div>
        <p className="text-sm text-muted-foreground">Up to 5 MB. Large photos are resized to fit this browser's storage.</p>
        {uploadError && (
          <p role="alert" className="text-sm text-destructive">
            {uploadError}
          </p>
        )}
      </div>
    );
  } else {
    const type = field.type === "date" ? "date" : field.type === "number" ? "number" : field.type === "email" ? "email" : field.type === "phone" ? "tel" : "text";
    control = <input {...common} type={type} value={text} onChange={(e) => onChange(e.target.value)} />;
  }

  return (
    <div>
      {label}
      {control}
      {field.help && <p className="mt-1 text-sm text-muted-foreground">{field.help}</p>}
      {error && <p className="mt-1 text-sm font-semibold text-destructive">{error}</p>}
    </div>
  );
}

/** Read-only rendering of one stored value. */
export function FieldValue({ field, value, compact = false }: { field: Field; value: unknown; compact?: boolean }) {
  const empty = <span className="italic text-muted-foreground">Not set</span>;
  if (field.type === "toggle") return <span>{value === false ? "No" : "Yes"}</span>;
  if (Array.isArray(value)) {
    if (!value.length) return empty;
    if (compact) return <span className="line-clamp-1">{value.join(" · ")}</span>;
    return (
      <ul className="list-disc pl-5">
        {value.map((v, i) => (
          <li key={i}>{String(v)}</li>
        ))}
      </ul>
    );
  }
  const text = value === undefined || value === null ? "" : String(value);
  if (!text) return empty;
  if (field.type === "image") {
    return (
      <span className="grid gap-1">
        <Img src={text} alt={field.label} className={compact ? "h-14 w-20 rounded-sm object-cover" : "max-h-64 w-full rounded-sm object-contain"} />
        {!compact && !text.startsWith("data:") && <span className="break-all text-sm text-muted-foreground">{text}</span>}
      </span>
    );
  }
  return <span className={compact ? "line-clamp-2 break-words" : "whitespace-pre-line break-words"}>{text}</span>;
}
