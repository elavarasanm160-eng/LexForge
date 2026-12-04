import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { BASE_CORPUS, SIMULATED_AMENDMENT, type StatuteSection } from "@/lib/lexforge/corpus";
import { runAgents, type Citation, type Feature, type RunResult } from "@/lib/lexforge/engine";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "LexForge — Cross-Jurisdictional Regulatory Conflict Resolver" },
      { name: "description", content: "Map a product feature against EU, China and US rules, prove conflicts and draft a compliant spec." },
      { property: "og:title", content: "LexForge — Regulatory Conflict Resolver" },
      { property: "og:description", content: "Conflict matrix, verbatim citations, and amendment re-evaluation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const AGENTS = ["Retriever", "Obligation Mapper", "Conflict Detector", "Rights Guardian", "Architect", "Citation Auditor"];
const REGIONS = [["EU", "European Union"], ["CN", "China (mainland)"], ["US", "United States"]] as const;

function Index() {
  const [f, setF] = useState<Feature>({
    name: "Global Usage Analytics",
    description: "Collect user activity in all regions, centralise in a US-operated analytics cluster, and give the US parent's auditors access.",
    regions: ["EU", "CN", "US"],
    storesPersonalData: true,
    crossBorderAnalytics: true,
    usProviderAuditAccess: true,
    proposals: { skipErasure: true, extendBreachWindow: true },
  });
  const [corpus, setCorpus] = useState<StatuteSection[]>(BASE_CORPUS);
  const [step, setStep] = useState(-1);
  const [result, setResult] = useState<RunResult | null>(null);
  const [previous, setPrevious] = useState<RunResult | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const amended = corpus.some((s) => s.id === SIMULATED_AMENDMENT.id);

  const start = (c: StatuteSection[], keepPrev: boolean) => {
    if (timer.current) clearInterval(timer.current);
    if (keepPrev) setPrevious(result ?? runAgents(f, BASE_CORPUS));
    else setPrevious(null);
    setResult(runAgents(f, c));
    setStep(0);
    timer.current = setInterval(() => {
      setStep((s) => {
        if (s >= AGENTS.length - 1) { if (timer.current) clearInterval(timer.current); return AGENTS.length; }
        return s + 1;
      });
    }, 650);
  };
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  const inject = () => {
    const c = [...BASE_CORPUS, SIMULATED_AMENDMENT];
    setCorpus(c);
    start(c, true);
  };
  const reset = () => { setCorpus(BASE_CORPUS); setResult(null); setPrevious(null); setStep(-1); };
  const done = step >= AGENTS.length;
  const running = step >= 0 && !done;

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-5 py-8">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-primary">Compliance-engineering workbench</p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl">LexForge</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">Analyse a product feature across jurisdictions, prove where clauses collide, and draft an architecture that honours every mandatory right.</p>
        </div>
        <div role="note" className="border-t border-destructive/40 bg-destructive/10">
          <p className="mx-auto max-w-6xl px-5 py-3 text-sm">
            <strong>Disclaimer:</strong> All outputs are compliance-engineering drafts, not legal advice or formal legal counsel. Have qualified counsel in each jurisdiction review them. Statute texts come from the bundled sample corpus; check them against official sources.
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-8 px-5 py-8 lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="space-y-5">
          <section className="rounded border border-border bg-card p-5">
            <h2 className="font-serif text-xl">Proposed feature</h2>
            <label className="mt-4 block text-sm text-muted-foreground" htmlFor="fname">Name</label>
            <input id="fname" className="mt-1 w-full rounded border border-input bg-background px-3 py-2" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            <label className="mt-3 block text-sm text-muted-foreground" htmlFor="fdesc">Description</label>
            <textarea id="fdesc" rows={4} className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-sm" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
            <fieldset className="mt-4">
              <legend className="text-sm text-muted-foreground">Regions of operation</legend>
              {REGIONS.map(([code, label]) => (
                <Check key={code} label={label} checked={f.regions.includes(code)} onChange={(v) => setF({ ...f, regions: v ? [...f.regions, code] : f.regions.filter((r) => r !== code) })} />
              ))}
            </fieldset>
            <fieldset className="mt-4">
              <legend className="text-sm text-muted-foreground">Data flows</legend>
              <Check label="Stores personal data" checked={f.storesPersonalData} onChange={(v) => setF({ ...f, storesPersonalData: v })} />
              <Check label="Centralised cross-border analytics" checked={f.crossBorderAnalytics} onChange={(v) => setF({ ...f, crossBorderAnalytics: v })} />
              <Check label="US provider / auditor access" checked={f.usProviderAuditAccess} onChange={(v) => setF({ ...f, usProviderAuditAccess: v })} />
            </fieldset>
            <fieldset className="mt-4">
              <legend className="text-sm text-muted-foreground">Business requests (checked against mandatory rights)</legend>
              <Check label="Skip erasure to retain data" checked={f.proposals.skipErasure} onChange={(v) => setF({ ...f, proposals: { ...f.proposals, skipErasure: v } })} />
              <Check label="Extend breach notice to 7 days" checked={f.proposals.extendBreachWindow} onChange={(v) => setF({ ...f, proposals: { ...f.proposals, extendBreachWindow: v } })} />
            </fieldset>
            <button onClick={() => start(corpus, false)} className="mt-5 w-full rounded bg-primary px-4 py-2.5 font-medium text-primary-foreground hover:bg-primary/90">Run analysis</button>
          </section>

          <section className="rounded border border-border bg-card p-5">
            <h2 className="font-serif text-xl">Regulatory amendment</h2>
            <p className="mt-1 text-sm text-muted-foreground">Inject a simulated change to GDPR Art. 33(1) (72h → 24h) during or after a run. Every spec is re-evaluated.</p>
            <button disabled={!result || amended} onClick={inject} className="mt-3 w-full rounded border border-primary px-4 py-2 text-primary hover:bg-accent disabled:opacity-40">
              {amended ? "Amendment injected" : "Inject amendment"}
            </button>
            {amended && <button onClick={reset} className="mt-2 w-full text-sm text-muted-foreground underline">Reset corpus</button>}
          </section>
        </aside>

        <div className="min-w-0 space-y-8">
          <section aria-label="Agent pipeline" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {AGENTS.map((a, i) => {
              const state = step < 0 ? "idle" : i < step || done ? "done" : i === step ? "active" : "idle";
              const log = result?.logs.filter((l) => l.agent === a).at(-1);
              return (
                <div key={a} className={`rounded border p-3 transition ${state === "active" ? "border-primary bg-accent" : "border-border bg-card"} ${state === "idle" ? "opacity-50" : ""}`}>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Agent {i + 1}</p>
                  <p className="font-medium">{a}</p>
                  {state === "done" && log && <p className={`mt-1 text-xs ${log.status === "fail" ? "text-destructive" : log.status === "warn" ? "text-primary" : "text-success"}`}>{log.message}</p>}
                  {state === "active" && <p className="mt-1 text-xs text-primary">Working…</p>}
                </div>
              );
            })}
          </section>

          {!result && <p className="rounded border border-dashed border-border p-10 text-center text-muted-foreground">Describe the feature and run the analysis.</p>}
          {running && <p className="text-sm text-muted-foreground">Agents running — you can inject the amendment now.</p>}

          {result && done && <Results r={result} prev={previous} corpus={corpus} />}
        </div>
      </main>
    </div>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="mt-2 flex items-center gap-2 text-sm">
      <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

function Quote({ c, corpus }: { c: Citation; corpus: StatuteSection[] }) {
  const s = corpus.find((x) => x.id === c.sectionId);
  return (
    <figure className="mt-2 border-l-2 border-primary pl-3">
      <blockquote className="font-serif text-sm italic">“{c.quote}”</blockquote>
      <figcaption className="mt-1 font-mono text-[11px] text-muted-foreground">{s?.citation ?? c.sectionId} · verified verbatim</figcaption>
    </figure>
  );
}

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 font-serif text-2xl">{children}</h2>;
}

function Results({ r, prev, corpus }: { r: RunResult; prev: RunResult | null; corpus: StatuteSection[] }) {
  const diffs = useMemo(() => {
    if (!prev) return [];
    return r.spec.filter((s) => {
      const p = prev.spec.find((x) => x.control === s.control);
      return !p || p.detail !== s.detail;
    });
  }, [r, prev]);

  if (!r.passed) {
    return (
      <div role="alert" className="rounded border border-destructive bg-destructive/10 p-5">
        <p className="font-semibold">Run failed: unverifiable citations</p>
        <ul className="mt-2 font-mono text-xs">{r.citationFailures.map((c, i) => <li key={i}>{c.sectionId}: “{c.quote}”</li>)}</ul>
      </div>
    );
  }

  return (
    <>
      <div className="rounded border border-success/50 bg-success/10 p-3 text-sm">Citation audit passed: every claim below quotes a retrieved statute section verbatim.</div>

      {prev && (
        <section className="rounded border border-primary bg-accent p-5">
          <H>Amendment re-evaluation</H>
          <p className="text-sm text-muted-foreground">Specs affected by the simulated amendment to GDPR Art. 33(1):</p>
          <ul className="mt-2 space-y-2 text-sm">
            {diffs.map((d) => {
              const p = prev.spec.find((x) => x.control === d.control);
              return <li key={d.control}><span className="font-mono">{d.control}</span>: <s className="text-muted-foreground">{p?.detail}</s><br />→ {d.detail}</li>;
            })}
            {diffs.length === 0 && <li>No spec changes required.</li>}
          </ul>
        </section>
      )}

      <section>
        <H>Conflict matrix</H>
        {r.conflicts.length === 0 ? <p className="text-muted-foreground">No direct conflicts among retrieved sections.</p> : (
          <div className="space-y-4">
            {r.conflicts.map((c) => (
              <article key={c.id} className="rounded border border-border bg-card p-5">
                <p className="font-mono text-xs text-destructive">{c.id} · DIRECT CONFLICT</p>
                <h3 className="mt-1 font-medium">{c.kind}</h3>
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  <div><p className="text-xs uppercase text-muted-foreground">Clause A</p><Quote c={c.a} corpus={corpus} /></div>
                  <div><p className="text-xs uppercase text-muted-foreground">Clause B</p><Quote c={c.b} corpus={corpus} /></div>
                </div>
                <p className="mt-4 text-xs uppercase text-muted-foreground">Formal proof</p>
                <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">{c.proof.map((p, i) => <li key={i}>{p}</li>)}</ol>
                <p className="mt-4 text-xs uppercase text-muted-foreground">Proposed technical workaround</p>
                <p className="mt-1 text-sm">{c.workaround}</p>
                {c.workaroundCitations.map((w, i) => <Quote key={i} c={w} corpus={corpus} />)}
              </article>
            ))}
          </div>
        )}
      </section>

      {r.rejectedProposals.length > 0 && (
        <section>
          <H>Blocked business requests</H>
          {r.rejectedProposals.map((p) => (
            <div key={p.proposal} className="mb-3 rounded border border-destructive/50 bg-card p-4">
              <p className="font-medium">✕ {p.proposal}</p>
              <p className="text-sm text-muted-foreground">{p.reason}</p>
              <Quote c={p.citation} corpus={corpus} />
            </div>
          ))}
        </section>
      )}

      <section>
        <H>Architecture &amp; policy specification</H>
        <div className="overflow-x-auto rounded border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left"><tr><th className="p-3">Control</th><th className="p-3">Requirement</th><th className="p-3">Legal basis</th></tr></thead>
            <tbody>
              {r.spec.map((s) => (
                <tr key={s.control} className="border-t border-border align-top">
                  <td className="p-3 font-mono text-xs">{s.control}</td>
                  <td className="p-3">{s.detail}</td>
                  <td className="p-3"><Quote c={s.citation} corpus={corpus} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <H>Retrieved statute sections</H>
        <div className="space-y-2">
          {r.retrieved.map((s) => (
            <details key={s.id} className="rounded border border-border bg-card p-3">
              <summary className="cursor-pointer text-sm"><span className="font-mono text-xs text-primary">{s.citation}</span> — {s.title}</summary>
              <p className="mt-2 font-serif text-sm">{s.text}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
