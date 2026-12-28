import { Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Emblem } from "@/components/site/Emblem";
import { Icon } from "@/components/site/Icon";
import { inputCls } from "@/components/site/ui";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { listRows, singleRecord } from "@/lib/admin-actions";
import { signOut, useAdminSession, useHydrated } from "@/lib/auth";
import type { SiteData } from "@/lib/site-data";
import { resetSite, useSite } from "@/lib/site-store";
import { Dashboard } from "./Dashboard";
import { ConfirmDialog } from "./dialogs";
import { ListModule, rowTitle, type Intent } from "./ListModule";
import { MODULES } from "./modules";
import { SingleModule } from "./SingleModule";
import { btnSmall, iconBtn } from "./styles";

const GROUPS = [...new Set(MODULES.map((m) => m.group))];

export function AdminApp(props: { module: string; onModule: (m: string) => void }) {
  const hydrated = useHydrated();
  const session = useAdminSession();
  const navigate = useNavigate();

  useEffect(() => {
    if (hydrated && !session) void navigate({ to: "/admin/login", replace: true });
  }, [hydrated, session, navigate]);

  if (!hydrated || !session) {
    return (
      <div role="status" className="flex min-h-screen items-center justify-center bg-navy text-offwhite">
        Checking your sign-in…
      </div>
    );
  }
  return <Shell {...props} />;
}

function Nav({ active, newCount, go, onReset }: { active: string; newCount: number; go: (m: string) => void; onReset: () => void }) {
  const { settings } = useSite();
  const item = (key: string, label: string, icon: string, badge?: number) => (
    <button
      key={key}
      type="button"
      onClick={() => go(key)}
      aria-current={active === key ? "page" : undefined}
      className={`flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left text-[0.95rem] transition cursor-pointer ${active === key ? "bg-gold font-semibold text-navy" : "text-offwhite/80 hover:bg-royal/40 hover:text-offwhite"}`}
    >
      <Icon name={icon} className="h-4 w-4 shrink-0" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {!!badge && <span className="rounded-full bg-offwhite px-2 text-xs font-bold text-navy">{badge}</span>}
    </button>
  );
  return (
    <div className="flex h-full flex-col bg-navy-deep text-offwhite">
      <div className="flex items-center gap-3 border-b border-gold/30 p-4">
        <Emblem className="h-11 w-11 shrink-0" />
        <div className="min-w-0">
          <p className="truncate font-display text-lg">{settings.name}</p>
          <p className="eyebrow text-[0.6rem] text-gold">Admin panel</p>
        </div>
      </div>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto p-3">
        {item("dashboard", "Dashboard", "dashboard")}
        {GROUPS.map((g) => (
          <div key={g} className="mt-4">
            <p className="eyebrow px-3 pb-1 text-[0.6rem] text-offwhite/45">{g}</p>
            {MODULES.filter((m) => m.group === g).map((m) => item(m.key, m.label, m.icon, m.key === "enquiries" ? newCount : undefined))}
          </div>
        ))}
      </nav>
      <div className="border-t border-gold/30 p-3">
        <button type="button" onClick={onReset} className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left text-sm text-offwhite/70 transition hover:text-gold cursor-pointer">
          <Icon name="reset" className="h-4 w-4" /> Reset to demo data
        </button>
      </div>
    </div>
  );
}

interface Hit {
  key: string;
  title: string;
  where: string;
  intent: Intent;
}

function findContent(data: SiteData, query: string): Hit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const has = (v: unknown) => !String(v ?? "").startsWith("data:") && String(v ?? "").toLowerCase().includes(q);
  const hits: Hit[] = [];
  for (const m of MODULES) {
    if (m.label.toLowerCase().includes(q)) hits.push({ key: m.key, title: m.label, where: "Section", intent: { module: m.key } });
    if (m.kind === "list") {
      for (const r of listRows(data, m)) {
        if (m.fields.some((f) => has(r[f.key]))) hits.push({ key: `${m.key}-${r.id}`, title: rowTitle(m, r), where: m.label, intent: { module: m.key, action: "view", id: r.id } });
      }
    } else {
      const record = singleRecord(data, m);
      for (const f of m.fields) {
        if (f.label.toLowerCase().includes(q) || has(record[f.key])) hits.push({ key: `${m.key}-${f.key}`, title: f.label, where: m.label, intent: { module: m.key, action: "view", id: f.key } });
      }
    }
  }
  return hits.slice(0, 10);
}

function GlobalSearch({ data, open }: { data: SiteData; open: (intent: Intent) => void }) {
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const hits = findContent(data, query);
  return (
    <div className="relative w-full" onFocus={() => setFocused(true)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)} onKeyDown={(e) => e.key === "Escape" && setQuery("")}>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
        <Icon name="search" className="h-4 w-4" />
      </span>
      <input type="search" className={`${inputCls} py-2 pl-9`} placeholder="Search all content" aria-label="Search all content" value={query} onChange={(e) => setQuery(e.target.value)} />
      {focused && query.trim().length >= 2 && (
        <ul className="absolute inset-x-0 top-full z-30 mt-1 max-h-96 overflow-y-auto rounded-sm border border-gold/60 bg-card shadow-elegant">
          {hits.length === 0 && <li className="p-3 text-sm text-muted-foreground">No matches.</li>}
          {hits.map((h) => (
            <li key={h.key}>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left transition hover:bg-accent cursor-pointer"
                onClick={() => {
                  setQuery("");
                  open({ ...h.intent });
                }}
              >
                <span className="block truncate font-semibold text-navy">{h.title}</span>
                <span className="block text-xs text-muted-foreground">{h.where}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Shell({ module, onModule }: { module: string; onModule: (m: string) => void }) {
  const data = useSite();
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const [intent, setIntent] = useState<Intent | null>(null);
  const [resetting, setResetting] = useState(false);
  const def = MODULES.find((m) => m.key === module);
  const active = def?.key ?? "dashboard";
  const newCount = data.enquiries.filter((e) => e.status === "New").length;
  const clearIntent = useCallback(() => setIntent(null), []);

  const go = (key: string) => {
    setMenu(false);
    onModule(key);
  };
  const open = (next: Intent) => {
    setIntent(next);
    go(next.module);
  };
  const logout = () => {
    signOut();
    toast.success("You have signed out.");
    void navigate({ to: "/admin/login" });
  };
  const nav = (
    <Nav
      active={active}
      newCount={newCount}
      go={go}
      onReset={() => {
        setMenu(false);
        setResetting(true);
      }}
    />
  );
  const pending = def && intent?.module === def.key ? intent : null;

  return (
    <div className="min-h-screen bg-background lg:pl-72">
      <aside className="fixed inset-y-0 left-0 hidden w-72 lg:block">{nav}</aside>
      <Sheet open={menu} onOpenChange={setMenu}>
        <SheetContent side="left" className="w-72 border-gold/40 bg-navy-deep p-0 text-offwhite [&>button]:right-2 [&>button]:top-2">
          <SheetTitle className="sr-only">Admin menu</SheetTitle>
          <SheetDescription className="sr-only">Choose what to manage.</SheetDescription>
          {nav}
        </SheetContent>
      </Sheet>

      <header className="sticky top-0 z-20 border-b border-gold/40 bg-card">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-8">
          <button type="button" className={`${iconBtn} lg:hidden`} aria-label="Open admin menu" onClick={() => setMenu(true)}>
            <Icon name="menu" />
          </button>
          <h1 className="min-w-0 flex-1 truncate text-2xl text-navy">{def?.label ?? "Dashboard"}</h1>
          <Link to="/" className={btnSmall} aria-label="View website">
            <Icon name="external" className="h-4 w-4" /> <span className="hidden sm:inline">View website</span>
          </Link>
          <button type="button" className={btnSmall} onClick={logout} aria-label="Log out">
            <Icon name="logout" className="h-4 w-4" /> <span className="hidden sm:inline">Log out</span>
          </button>
          <div className="order-last w-full md:order-none md:w-72">
            <GlobalSearch data={data} open={open} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        {!def ? (
          <Dashboard data={data} open={open} onReset={() => setResetting(true)} />
        ) : def.kind === "list" ? (
          <ListModule key={def.key} module={def} data={data} intent={pending} onIntentDone={clearIntent} />
        ) : (
          <SingleModule key={def.key} module={def} data={data} intent={pending} onIntentDone={clearIntent} />
        )}
      </main>

      {resetting && (
        <ConfirmDialog
          title="Reset to demo data?"
          text="All your changes, uploaded pictures and saved enquiries in this browser will be replaced by the original demo content."
          action="Reset everything"
          onConfirm={() => {
            resetSite();
            toast.success("Demo data restored.");
          }}
          onClose={() => setResetting(false)}
        />
      )}
    </div>
  );
}
