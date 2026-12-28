import { Icon } from "@/components/site/Icon";
import type { SiteData } from "@/lib/site-data";
import { formatDate, todayIso } from "@/lib/site-store";
import { statusTone, type Intent } from "./ListModule";
import { btnSmall, panel } from "./styles";

const QUICK: { label: string; icon: string; intent: Intent }[] = [
  { label: "Add event", icon: "calendar", intent: { module: "events", action: "create" } },
  { label: "Add notice", icon: "bell", intent: { module: "notices", action: "create" } },
  { label: "Add gallery image", icon: "image", intent: { module: "gallery", action: "create" } },
  { label: "Add training program", icon: "book", intent: { module: "programs", action: "create" } },
  { label: "Edit hero banners", icon: "home", intent: { module: "banners" } },
  { label: "Edit contact details", icon: "phone", intent: { module: "branding" } },
];

export function Dashboard({ data, open, onReset }: { data: SiteData; open: (intent: Intent) => void; onReset: () => void }) {
  const cards = [
    { label: "Training programs", value: data.programs.length, icon: "book", module: "programs" },
    { label: "Upcoming events", value: data.events.filter((e) => e.date >= todayIso()).length, icon: "calendar", module: "events" },
    { label: "News & notices", value: data.notices.length, icon: "bell", module: "notices" },
    { label: "Gallery images", value: data.gallery.length, icon: "image", module: "gallery" },
    { label: "Faculty members", value: data.faculty.length, icon: "users", module: "faculty" },
    { label: "New enquiries", value: data.enquiries.filter((e) => e.status === "New").length, icon: "inbox", module: "enquiries" },
  ];
  const recent = [...data.enquiries].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const usedKb = Math.round(JSON.stringify(data).length / 1024);

  return (
    <div className="grid gap-8">
      <div>
        <h2 className="text-3xl text-navy">Welcome back</h2>
        <p className="mt-1 text-muted-foreground">Changes appear on the website straight away and are saved in this browser only.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
        {cards.map((c) => (
          <button key={c.label} type="button" onClick={() => open({ module: c.module })} className={`${panel} group p-5 text-left transition hover:-translate-y-0.5 hover:border-gold hover:shadow-elegant cursor-pointer`}>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-navy text-gold">
              <Icon name={c.icon} />
            </span>
            <span className="mt-4 block font-display text-4xl text-navy">{c.value}</span>
            <span className="block text-sm font-semibold text-muted-foreground">{c.label}</span>
          </button>
        ))}
      </div>

      <section className={`${panel} p-6`}>
        <h3 className="text-xl text-navy">Quick actions</h3>
        <div className="mt-4 flex flex-wrap gap-3">
          {QUICK.map((a) => (
            <button key={a.label} type="button" className={btnSmall} onClick={() => open({ ...a.intent })}>
              <Icon name={a.icon} className="h-4 w-4 text-gold-deep" /> {a.label}
            </button>
          ))}
        </div>
      </section>

      <section className={`${panel} p-6`}>
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-xl text-navy">Recent enquiries</h3>
          <button type="button" className={btnSmall} onClick={() => open({ module: "enquiries" })}>
            View all
          </button>
        </div>
        {recent.length === 0 ? (
          <p className="mt-4 text-muted-foreground">No enquiries yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {recent.map((e) => (
              <li key={e.id}>
                <button type="button" onClick={() => open({ module: "enquiries", action: "view", id: e.id })} className="flex w-full items-center justify-between gap-4 py-3 text-left transition hover:bg-accent/50 cursor-pointer">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-navy">{e.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {e.type} · {formatDate(e.date)} · {e.subject || "No subject"}
                    </span>
                  </span>
                  <span className={`shrink-0 rounded-sm px-2 py-1 text-xs font-semibold ${statusTone[e.status] ?? ""}`}>{e.status}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${panel} flex flex-wrap items-center justify-between gap-4 p-6`}>
        <div className="min-w-0">
          <h3 className="text-xl text-navy">Demo data</h3>
          <p className="text-sm text-muted-foreground">Content size: about {usedKb} KB of the roughly 5,000 KB a browser allows.</p>
        </div>
        <button type="button" className={`${btnSmall} text-destructive`} onClick={onReset}>
          <Icon name="reset" className="h-4 w-4" /> Reset to demo data
        </button>
      </section>
    </div>
  );
}
