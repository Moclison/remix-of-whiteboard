import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Plus, SquarePen, CheckCheck, CircleX, CircleCheck, Timer, ChevronDown, ArrowDown, Square, Play, Palette, Trash2 } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Whiteboard — Study Plans, Tasks & Timer" },
      { name: "description", content: "Plan multi-day study sessions, check off one-and-done tasks, and set a focus timer." },
      { property: "og:title", content: "Whiteboard — Study Plans, Tasks & Timer" },
      { property: "og:description", content: "Plan multi-day study sessions, check off one-and-done tasks, and set a focus timer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

type Plan = { id: string; date: string; title: string; details: string };
type Task = { id: string; title: string };
const THEMES = ["chalk", "forest", "ocean", "sunset", "midnight", "obsidian", "dracula", "ember", "deep-sea"] as const;

function useStored<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const raw = localStorage.getItem(key);
    if (raw) try { setV(JSON.parse(raw)); } catch {}
    setLoaded(true);
  }, [key]);
  useEffect(() => { if (loaded) localStorage.setItem(key, JSON.stringify(v)); }, [loaded, key, v]);
  return [v, setV] as const;
}

const uid = () => Math.random().toString(36).slice(2);
const fmtDate = (d: string) => { const [y, m, day] = d.split("-"); return y ? `${m}/${day}/${y.slice(2)}` : d; };

function Index() {
  const [theme, setTheme] = useStored<string>("wb-theme", "chalk");
  const [flipped, setFlipped] = useState(false);
  useEffect(() => { document.documentElement.dataset["theme"] = theme; }, [theme]);
  return (
    <main className="mx-auto min-h-screen max-w-7xl p-4 md:p-8">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-4xl md:text-5xl">Whiteboard</h1>
        <label className="flex items-center gap-2 text-sm">
          <Palette className="h-5 w-5" />
          <select value={theme} onChange={(e) => setTheme(e.target.value)} className="rounded border bg-input px-2 py-1 capitalize">
            {THEMES.map((t) => <option key={t} value={t}>{t.replace("-", " ")}</option>)}
          </select>
        </label>
      </header>
      <div className="flip-scene">
        <div className={`flip-card grid ${flipped ? "flip-flipped" : ""}`}>
          <div className={`flip-face col-start-1 row-start-1 ${flipped ? "pointer-events-none" : ""}`}>
            <Board title="Study Plans" storageKey="wb-plans" tasksKey="wb-tasks" seed={[{ id: "1", date: "2026-12-13", title: "Read Circuit Analysis book", details: "Read chapter 3, take notes on Kirchhoff's laws, and do 5 practice problems." }]} />
          </div>
          <div className={`flip-face flip-back col-start-1 row-start-1 ${flipped ? "" : "pointer-events-none"}`}>
            <Board title="Project Plan" storageKey="wb-projects" tasksKey="wb-project-tasks" seed={[{ id: "p1", date: "2026-12-20", title: "Build a breadboard radio", details: "Order parts, follow the schematic, test each stage." }]} />
          </div>
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <button aria-label="Flip board" onClick={() => setFlipped(!flipped)}
          className="grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground">
          <ArrowDown className={`h-7 w-7 transition-transform duration-500 ${flipped ? "rotate-180" : ""}`} strokeWidth={3} />
        </button>
      </div>
    </main>
  );
}

function Board({ title, storageKey, seed, tasksKey }: { title: string; storageKey: string; seed: Plan[]; tasksKey: string }) {
  const [plans, setPlans] = useStored<Plan[]>(storageKey, seed);
  const [tasks, setTasks] = useStored<Task[]>(tasksKey, tasksKey === "wb-tasks" ? [{ id: "t1", title: "Open a bank account" }, { id: "t2", title: "Buy a book" }] : []);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState<Plan | null>(null); // new or editing
  const [newTask, setNewTask] = useState("");


  const sel = draft ?? plans.find((p) => p.id === selected) ?? null;
  const isNew = draft && !plans.some((p) => p.id === draft.id);

  const save = () => {
    if (!draft || !draft.title.trim()) return;
    setPlans((ps) => (isNew ? [...ps, draft] : ps.map((p) => (p.id === draft.id ? draft : p))).sort((a, b) => a.date.localeCompare(b.date)));
    setSelected(draft.id);
    setDraft(null);
  };


  return (
      <div className="grid gap-4 lg:grid-cols-2 lg:h-[calc(100vh-11rem)]">
        {/* Study Plans */}
        <section className="relative flex min-h-[400px] flex-col rounded-lg bg-panel p-4 text-panel-foreground">
          <div className="flex items-start justify-between">
            <h2 className="font-display text-4xl">{title}</h2>
            <button aria-label={`Add to ${title}`} onClick={() => setDraft({ id: uid(), date: new Date().toISOString().slice(0, 10), title: "", details: "" })}
              className="grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-foreground transition hover:scale-105">
              <Plus className="h-8 w-8" strokeWidth={3} />
            </button>
          </div>
          <ul className="mt-4 flex-1 space-y-2 overflow-y-auto pr-2">
            {plans.map((p) => draft?.id === p.id ? null : (
              <li key={p.id} onClick={() => { setDraft(null); setSelected(p.id); }}
                className={`animate-pop flex cursor-pointer items-center gap-4 rounded px-2 py-1 ${selected === p.id ? "bg-muted" : "hover:bg-muted/60"}`}>
                <span>•</span>
                <span className="w-20 shrink-0">{fmtDate(p.date)}</span>
                <span className="flex-1 uppercase">{p.title}</span>
                <button aria-label="Edit" onClick={(e) => { e.stopPropagation(); setDraft({ ...p }); }}><SquarePen className="h-5 w-5" /></button>
                <button aria-label="Complete" onClick={(e) => { e.stopPropagation(); setPlans((ps) => ps.filter((x) => x.id !== p.id)); if (selected === p.id) setSelected(null); }}><CheckCheck className="h-5 w-5" /></button>
              </li>
            ))}
            {draft && (
              <li className="animate-pop flex flex-wrap items-center gap-3 rounded bg-muted px-2 py-2">
                <span>•</span>
                <input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} className="rounded border bg-input px-1" />
                <input autoFocus placeholder="Type task..." value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && save()} className="min-w-0 flex-1 rounded border bg-input px-2" />
                <button aria-label="Cancel" onClick={() => setDraft(null)}><CircleX className="h-6 w-6" /></button>
                <button aria-label="Save" onClick={save}><CircleCheck className="h-6 w-6" /></button>
              </li>
            )}
            {!plans.length && !draft && <p className="text-muted-foreground">Nothing here yet. Press + to add one.</p>}
          </ul>
        </section>

        <div className="flex flex-col gap-4">
          {(<>
          <section className="flex min-h-[250px] flex-1 flex-col rounded-lg bg-panel p-4 text-panel-foreground">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-4xl">Tasks</h2>
              <TimerWidget />
            </div>
            <ul className="mt-3 flex-1 space-y-1 overflow-y-auto pr-2">
              {tasks.map((t) => (
                <li key={t.id} className="animate-pop flex items-center gap-3 px-2">
                  <span>•</span><span className="flex-1">{t.title}</span>
                  <button aria-label="Complete task" onClick={() => setTasks((ts) => ts.filter((x) => x.id !== t.id))}><CheckCheck className="h-5 w-5" /></button>
                  <button aria-label="Remove task" onClick={() => setTasks((ts) => ts.filter((x) => x.id !== t.id))}><Trash2 className="h-5 w-5 text-destructive" /></button>
                </li>
              ))}
            </ul>
            <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newTask.trim()) { setTasks((ts) => [...ts, { id: uid(), title: newTask.trim() }]); setNewTask(""); } }}>
              <input placeholder="Add a one-and-done task..." value={newTask} onChange={(e) => setNewTask(e.target.value)} className="flex-1 rounded border bg-input px-2 py-1" />
              <button className="rounded bg-primary px-3 text-primary-foreground"><Plus className="h-4 w-4" /></button>
            </form>
          </section>
          </>)}

          {/* Details */}
          <section className="flex min-h-[250px] flex-1 flex-col rounded-lg bg-panel p-4 text-panel-foreground">
            <h2 className="font-display text-4xl">Details</h2>
            {sel ? (
              <>
                <p className="uppercase">{sel.title || "New item"}</p>
                <textarea
                  placeholder="How do you want to consume this information?"
                  value={sel.details}
                  onChange={(e) => draft ? setDraft({ ...draft, details: e.target.value }) : setPlans((ps) => ps.map((p) => p.id === sel.id ? { ...p, details: e.target.value } : p))}
                  className="mt-3 flex-1 resize-none rounded border bg-input p-2"
                />
              </>
            ) : <p className="mt-2 text-muted-foreground">Click an item to see its details.</p>}
          </section>
        </div>
      </div>
  );
}

const PRESETS = [["8:00 hour", 8 * 3600], ["4:00 hour", 4 * 3600], ["2:00 hour", 2 * 3600], ["1:00 hour", 3600], ["30 min", 1800]] as const;
const toHMS = (s: number) => [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, "0")).join(":");
const parseHMS = (t: string) => { const p = t.split(":").map(Number).reverse(); return (p[0] || 0) + (p[1] || 0) * 60 + (p[2] || 0) * 3600; };

function TimerWidget() {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [text, setText] = useState("00:30:00");
  const [left, setLeft] = useState<number | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (left === null) return;
    if (left <= 0) { setLeft(null); setDone(true); return; }
    const id = setTimeout(() => setLeft((l) => (l ?? 1) - 1), 1000);
    return () => clearTimeout(id);
  }, [left]);

  if (!open) return (
    <button aria-label="Open timer" onClick={() => setOpen(true)} className="grid h-14 w-14 place-items-center rounded-full border bg-muted"><Timer className="h-8 w-8" /></button>
  );
  return (
    <div className="relative flex items-center gap-2 rounded-full border bg-muted p-1.5">
      <input aria-label="Time" value={left !== null ? toHMS(left) : text} readOnly={left !== null}
        onChange={(e) => setText(e.target.value)} className={`w-28 rounded-full border bg-input px-3 py-2 text-center text-lg ${done ? "text-destructive" : ""}`} />
      <button aria-label="Presets" onClick={() => setMenu(!menu)} className="grid h-10 w-10 place-items-center rounded-full border bg-input"><ChevronDown /></button>
      {left !== null
        ? <button aria-label="Stop" onClick={() => setLeft(null)}><Square className="h-5 w-5 fill-destructive text-destructive" /></button>
        : <button aria-label="Start" onClick={() => { setDone(false); setLeft(parseHMS(text)); }}><Play className="h-5 w-5 fill-current" /></button>}
      <button aria-label="Close timer" onClick={() => setOpen(false)}><Timer className="h-8 w-8" /></button>
      {menu && (
        <ul className="absolute left-24 top-full z-10 mt-1 rounded border bg-input p-1 shadow">
          {PRESETS.map(([l, s]) => (
            <li key={l}><button onClick={() => { setText(toHMS(s)); setLeft(null); setMenu(false); }} className="w-full px-4 py-0.5 font-display text-lg hover:bg-muted">{l}</button></li>
          ))}
        </ul>
      )}
      {done && <span className="absolute right-0 top-full mt-1 text-sm text-destructive">Time's up!</span>}
    </div>
  );
}
