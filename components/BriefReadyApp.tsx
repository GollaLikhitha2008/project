"use client";

import {
  ArrowDown,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clipboard,
  FileCheck2,
  FileText,
  Lightbulb,
  LoaderCircle,
  MessageSquareText,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  TriangleAlert,
  WandSparkles,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type {
  AnalysisResult,
  ProjectBrief,
  ReplyAnalysis,
} from "@/lib/types";

const MAX_LENGTH = 8000;
const examples = [
  "I need a modern website for my bakery. People should be able to order.",
  "Build a simple portfolio website for me as soon as possible.",
  "Create an online shopping website with customer login, product listings and online payments.",
];

type ApiPayload = { error?: string; analysis?: AnalysisResult; comparison?: ReplyAnalysis };

async function postJson(url: string, payload: unknown): Promise<ApiPayload> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("Could not reach BriefReady. Check your connection and try again.");
  }
  let data: ApiPayload;
  try {
    data = (await response.json()) as ApiPayload;
  } catch {
    throw new Error("BriefReady received an invalid server response. Please try again.");
  }
  if (!response.ok) {
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data;
}

function Logo({ small = false }: { small?: boolean }) {
  return (
    <a className="brand" href="#" aria-label="BriefReady home">
      <span className="brand-mark"><FileCheck2 size={small ? 19 : 21} strokeWidth={2.2} /></span>
      <span>Brief<span className="brand-accent">Ready</span></span>
    </a>
  );
}

function EmptyState({ children }: { children: string }) {
  return <p className="empty-state">{children}</p>;
}

function Evidence({ children }: { children: string }) {
  return <blockquote className="evidence">“{children}”</blockquote>;
}

function SectionTitle({
  icon,
  title,
  count,
  tone,
}: {
  icon: ReactNode;
  title: string;
  count: number;
  tone: string;
}) {
  return (
    <div className="section-title">
      <span className={`section-icon ${tone}`}>{icon}</span>
      <h3>{title}</h3>
      <span className="count-badge">{count}</span>
    </div>
  );
}

function EditableList({
  title,
  values,
  onChange,
  onAdd,
  placeholder,
  className = "",
}: {
  title: string;
  values: string[];
  onChange: (index: number, value: string) => void;
  onAdd: () => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div className={`editable-list ${className}`}>
      <div className="editable-heading"><h4>{title}</h4></div>
      {values.map((value, index) => (
        <div className="editable-row" key={`${title}-${index}`}>
          <input
            aria-label={`${title}, item ${index + 1}`}
            value={value}
            onChange={(event) => onChange(index, event.target.value)}
          />
          <button
            className="icon-button danger-hover"
            type="button"
            aria-label={`Remove ${title.toLowerCase()} item ${index + 1}`}
            onClick={() => onChange(index, "")}
          ><Trash2 size={15} /></button>
        </div>
      ))}
      <button className="text-button add-button" type="button" onClick={onAdd}>
        <Plus size={15} /> Add item
      </button>
      {values.length === 0 && <p className="field-hint">{placeholder}</p>}
    </div>
  );
}

export default function BriefReadyApp() {
  const [originalRequest, setOriginalRequest] = useState("");
  const [analyzedRequest, setAnalyzedRequest] = useState("");
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [brief, setBrief] = useState<ProjectBrief | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [clientReply, setClientReply] = useState("");
  const [comparing, setComparing] = useState(false);
  const [comparison, setComparison] = useState<ReplyAnalysis | null>(null);
  const [replyError, setReplyError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);

  const prioritizedQuestions = useMemo(
    () => [...(analysis?.questions ?? [])].sort((a, b) => {
      const rank = { High: 0, Medium: 1, Low: 2 };
      return rank[a.priority] - rank[b.priority];
    }),
    [analysis],
  );

  async function analyzeRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setComparison(null);
    if (!originalRequest.trim()) {
      setError("Paste a client request before starting the analysis.");
      return;
    }
    if (originalRequest.trim().length > MAX_LENGTH) {
      setError(`Keep the request under ${MAX_LENGTH.toLocaleString()} characters.`);
      return;
    }
    setBusy(true);
    try {
      const result = await postJson("/api/analyze", { originalRequest: originalRequest.trim() });
      if (!result.analysis) throw new Error("The analysis response was incomplete. Please try again.");
      setAnalyzedRequest(originalRequest.trim());
      setAnalysis(result.analysis);
      setBrief(result.analysis.brief);
      setClientReply("");
      setNotice("Your evidence-backed brief is ready. Edit any field before sharing it.");
      window.setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth" }), 80);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Analysis failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function compareReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReplyError("");
    if (!clientReply.trim()) {
      setReplyError("Paste the client's follow-up before checking for changes.");
      return;
    }
    if (clientReply.trim().length > MAX_LENGTH) {
      setReplyError(`Keep the reply under ${MAX_LENGTH.toLocaleString()} characters.`);
      return;
    }
    if (!analysis || !brief) return;
    setComparing(true);
    try {
      const result = await postJson("/api/compare", {
        originalRequest: analyzedRequest,
        analysis,
        brief,
        clientReply: clientReply.trim(),
      });
      if (!result.comparison) throw new Error("The comparison response was incomplete. Please try again.");
      setComparison(result.comparison);
    } catch (caught) {
      setReplyError(caught instanceof Error ? caught.message : "Comparison failed. Please try again.");
    } finally {
      setComparing(false);
    }
  }

  function updateBrief<K extends keyof ProjectBrief>(key: K, value: ProjectBrief[K]) {
    setBrief((current) => current ? { ...current, [key]: value } : current);
    setComparison(null);
    setNotice("");
  }

  function updateEditableList(key: "confirmedRequirements" | "unresolvedDecisions" | "clientQuestions", index: number, value: string) {
    if (!brief) return;
    const updated = [...brief[key]];
    if (value === "") updated.splice(index, 1);
    else updated[index] = value;
    updateBrief(key, updated);
  }

  async function copyBrief() {
    if (!brief) return;
    const text = [
      brief.title,
      `Purpose: ${brief.purpose}`,
      "",
      "Confirmed requirements:",
      ...(brief.confirmedRequirements.length ? brief.confirmedRequirements.map((item) => `- ${item}`) : ["- None confirmed yet"]),
      "",
      "Deliverables:",
      ...(brief.deliverables.length ? brief.deliverables.map((item) => `- [${item.completed ? "x" : " "}] ${item.text}`) : ["- To be confirmed"]),
      "",
      "To be confirmed:",
      ...(brief.unresolvedDecisions.length ? brief.unresolvedDecisions.map((item) => `- ${item}`) : ["- No unresolved decisions listed"]),
      "",
      "Questions for the client:",
      ...(brief.clientQuestions.length ? brief.clientQuestions.map((item) => `- ${item}`) : ["- No questions listed"]),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setNotice("Brief copied to your clipboard.");
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard access was blocked. Select and copy the brief manually.");
    }
  }

  function acceptProposedBrief() {
    if (!comparison) return;
    setBrief(comparison.proposedBrief);
    setComparison(null);
    setNotice("Reviewed changes accepted. Your editable brief has been updated.");
  }

  return (
    <main>
      <header className="topbar">
        <div className="topbar-inner">
          <Logo />
          <nav className="top-nav" aria-label="Main navigation">
            <a href="#how-it-works">How it works</a>
            <a href={analysis ? "#results" : "#analyzer"}>Your brief</a>
          </nav>
          <a className="nav-cta" href="#analyzer">Get started <ArrowRight size={15} /></a>
        </div>
      </header>

      <section className="hero" id="analyzer">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-inner">
          <div className="hero-copy">
            <div className="eyebrow"><Sparkles size={14} /> PRIVATE, RULE-BASED REQUIREMENTS ANALYSIS</div>
            <h1>Turn vague project requests into <span>clear project briefs.</span></h1>
            <p className="hero-description">
              Turn a fuzzy client message into a thoughtful, evidence-backed plan.
              Know what&apos;s agreed, what&apos;s missing, and what to ask next.
            </p>
            <div className="hero-points">
              <span><Check size={15} /> Facts stay separate from assumptions</span>
              <span><Check size={15} /> Your brief stays yours to edit</span>
            </div>
          </div>
          <div className="input-card">
            <div className="card-kicker"><span className="step-number">01</span> START WITH THE CLIENT&apos;S WORDS</div>
            <form onSubmit={analyzeRequest}>
              <label className="input-label" htmlFor="request-input">Paste their project request</label>
              <textarea
                id="request-input"
                className="request-textarea"
                value={originalRequest}
                onChange={(event) => {
                  setOriginalRequest(event.target.value);
                  setError("");
                  if (analysis) {
                    setAnalysis(null);
                    setBrief(null);
                    setComparison(null);
                    setClientReply("");
                    setNotice("");
                  }
                }}
                maxLength={MAX_LENGTH + 1}
                placeholder="e.g. I need a website for my bakery. It should look modern and let customers order cakes..."
                aria-describedby="privacy-note request-count"
              />
              <div className="textarea-meta">
                <span id="privacy-note"><span className="privacy-dot" /> Runs locally. No external AI API or request storage.</span>
                <span id="request-count">{originalRequest.length.toLocaleString()}/{MAX_LENGTH.toLocaleString()}</span>
              </div>
              {error && <div className="alert error-alert" role="alert"><TriangleAlert size={17} />{error}</div>}
              <button className="primary-button analyze-button" type="submit" disabled={busy}>
                {busy ? <><LoaderCircle className="spin" size={18} /> Analyzing request...</> : <><WandSparkles size={18} /> Analyze my request <ArrowRight size={17} /></>}
              </button>
            </form>
            <div className="examples">
              <span>TRY AN EXAMPLE</span>
              <div className="example-chips">
                {examples.map((example, index) => (
                  <button type="button" key={example} onClick={() => {
                    setOriginalRequest(example);
                    setError("");
                    if (analysis) {
                      setAnalysis(null);
                      setBrief(null);
                      setComparison(null);
                      setClientReply("");
                      setNotice("");
                    }
                  }}>
                    Example {index + 1}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="hero-scroll"><ArrowDown size={14} /> Less guessing. Better projects.</div>
        </div>
      </section>

      <section className="trust-strip" id="how-it-works">
        <div className="trust-inner">
          <div><span className="trust-icon"><FileText size={17} /></span><span><b>Grounded in evidence</b><small>Every confirmed item has a quote</small></span></div>
          <div><span className="trust-icon"><CircleHelp size={17} /></span><span><b>Questions that matter</b><small>Prioritized by project impact</small></span></div>
          <div><span className="trust-icon"><RefreshCw size={17} /></span><span><b>Stay in control</b><small>Review changes before accepting</small></span></div>
        </div>
      </section>

      {analysis && brief && (
        <section className="results-section" id="results">
          <div className="results-inner">
            <div className="results-heading">
              <div>
                <div className="eyebrow results-eyebrow"><span className="live-dot" /> ANALYSIS COMPLETE</div>
                <h2>Your project, <span>made clearer.</span></h2>
                <p>Everything below is based on the client&apos;s words. Review and edit before sharing.</p>
              </div>
              <button className="secondary-button" type="button" onClick={() => { setAnalysis(null); setBrief(null); setComparison(null); setNotice(""); document.getElementById("analyzer")?.scrollIntoView({ behavior: "smooth" }); }}>
                <RefreshCw size={15} /> Start over
              </button>
            </div>
            {notice && <div className="alert success-alert" role="status"><CheckCircle2 size={17} />{notice}</div>}

            <article className="original-card">
              <div className="original-heading"><span className="mini-icon"><MessageSquareText size={16} /></span><span>ORIGINAL CLIENT REQUEST</span></div>
              <p>{analyzedRequest}</p>
            </article>

            <div className="analysis-grid">
              <article className="analysis-card confirmed-card">
                <SectionTitle icon={<CheckCircle2 size={17} />} title="Confirmed requirements" count={analysis.confirmedRequirements.length} tone="green" />
                <p className="section-intro">Only explicitly stated details, with proof from the request.</p>
                {analysis.confirmedRequirements.length ? <ul className="evidence-list">
                  {analysis.confirmedRequirements.map((item, index) => <li key={`${item.evidenceQuote}-${index}`}>
                    <p>{item.text}</p><Evidence>{item.evidenceQuote}</Evidence>
                  </li>)}
                </ul> : <EmptyState>No requirements could be confirmed from the wording alone.</EmptyState>}
              </article>

              <article className="analysis-card unclear-card">
                <SectionTitle icon={<CircleHelp size={17} />} title="Needs clarification" count={analysis.unclearRequirements.length} tone="amber" />
                <p className="section-intro">These phrases could mean more than one thing.</p>
                {analysis.unclearRequirements.length ? <ul className="plain-list">
                  {analysis.unclearRequirements.map((item, index) => <li key={`${item.phrase}-${index}`}>
                    <div className="phrase-label">&ldquo;{item.phrase}&rdquo;</div><p>{item.clarification}</p><Evidence>{item.evidenceQuote}</Evidence>
                  </li>)}
                </ul> : <EmptyState>No specifically ambiguous phrases were found.</EmptyState>}
              </article>

              <article className="analysis-card missing-card">
                <SectionTitle icon={<CircleHelp size={17} />} title="Still to decide" count={analysis.missingRequirements.length} tone="blue" />
                <p className="section-intro">Important decisions not mentioned yet—not confirmed requirements.</p>
                {analysis.missingRequirements.length ? <ul className="plain-list">
                  {analysis.missingRequirements.map((item, index) => <li key={`${item.decision}-${index}`}>
                    <div className="decision-label">{item.decision}</div><p>{item.whyItMatters}</p>
                  </li>)}
                </ul> : <EmptyState>No other project decisions were flagged.</EmptyState>}
              </article>

              <article className="analysis-card vague-card">
                <SectionTitle icon={<Lightbulb size={17} />} title="Vague words" count={analysis.vagueTerms.length} tone="purple" />
                <p className="section-intro">Words that need a shared, measurable definition.</p>
                {analysis.vagueTerms.length ? <ul className="plain-list">
                  {analysis.vagueTerms.map((item, index) => <li key={`${item.term}-${index}`}>
                    <div className="phrase-label vague-label">&ldquo;{item.term}&rdquo;</div><p>{item.explanation}</p><Evidence>{item.evidenceQuote}</Evidence>
                  </li>)}
                </ul> : <EmptyState>No common vague terms were identified.</EmptyState>}
              </article>
            </div>

            <section className="questions-card">
              <div className="questions-heading">
                <span className="questions-icon"><MessageSquareText size={19} /></span>
                <div><h3>Ask the right questions, first.</h3><p>Ranked by how much the answer could change scope, cost, or timing.</p></div>
              </div>
              {prioritizedQuestions.length ? <div className="question-list">
                {prioritizedQuestions.map((item, index) => <article className="question-row" key={`${item.question}-${index}`}>
                  <span className="question-number">{String(index + 1).padStart(2, "0")}</span>
                  <div className="question-content"><h4>{item.question}</h4><p>{item.whyItMatters}</p></div>
                  <span className={`priority priority-${item.priority.toLowerCase()}`}>{item.priority} priority</span>
                </article>)}
              </div> : <EmptyState>No client questions were generated.</EmptyState>}
            </section>

            <section className="brief-card" id="editable-brief">
              <div className="brief-heading">
                <div className="brief-heading-icon"><FileCheck2 size={20} /></div>
                <div className="brief-heading-copy"><div className="eyebrow">YOUR WORKING DOCUMENT</div><h3>Project brief</h3><p>Edit freely—nothing is final until you say so.</p></div>
                <button className="copy-button" type="button" onClick={copyBrief}>{copied ? <Check size={16} /> : <Clipboard size={16} />}{copied ? "Copied" : "Copy brief"}</button>
              </div>
              <div className="brief-fields">
                <label className="field-label">PROJECT TITLE<input value={brief.title} onChange={(event) => updateBrief("title", event.target.value)} aria-label="Project title" /></label>
                <label className="field-label">PROJECT PURPOSE<textarea rows={2} value={brief.purpose} onChange={(event) => updateBrief("purpose", event.target.value)} aria-label="Project purpose" /></label>
                <EditableList
                  title="Confirmed requirements"
                  values={brief.confirmedRequirements}
                  onChange={(index, value) => updateEditableList("confirmedRequirements", index, value)}
                  onAdd={() => updateBrief("confirmedRequirements", [...brief.confirmedRequirements, ""])}
                  placeholder="No explicitly confirmed requirements yet."
                />
                <div className="editable-list">
                  <div className="editable-heading"><h4>Deliverables checklist</h4></div>
                  {brief.deliverables.map((deliverable, index) => <div className="deliverable-row" key={`deliverable-${index}`}>
                    <input type="checkbox" checked={deliverable.completed} aria-label={`Mark ${deliverable.text} complete`} onChange={(event) => {
                      const updated = [...brief.deliverables];
                      updated[index] = { ...updated[index], completed: event.target.checked };
                      updateBrief("deliverables", updated);
                    }} />
                    <input className="deliverable-text" value={deliverable.text} aria-label={`Deliverable ${index + 1}`} onChange={(event) => {
                      const updated = [...brief.deliverables];
                      updated[index] = { ...updated[index], text: event.target.value };
                      updateBrief("deliverables", updated);
                    }} />
                    <button className="icon-button danger-hover" type="button" aria-label={`Remove deliverable ${index + 1}`} onClick={() => updateBrief("deliverables", brief.deliverables.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={15} /></button>
                  </div>)}
                  {!brief.deliverables.length && <p className="field-hint">Add work products the team plans to deliver.</p>}
                  <button className="text-button add-button" type="button" onClick={() => updateBrief("deliverables", [...brief.deliverables, { text: "", completed: false }])}><Plus size={15} /> Add deliverable</button>
                </div>
                <EditableList
                  title="Unresolved decisions · To be confirmed"
                  values={brief.unresolvedDecisions}
                  onChange={(index, value) => updateEditableList("unresolvedDecisions", index, value)}
                  onAdd={() => updateBrief("unresolvedDecisions", [...brief.unresolvedDecisions, "To be confirmed: "])}
                  placeholder="Nothing unresolved is listed."
                  className="unresolved-editable"
                />
                <EditableList
                  title="Questions for the client"
                  values={brief.clientQuestions}
                  onChange={(index, value) => updateEditableList("clientQuestions", index, value)}
                  onAdd={() => updateBrief("clientQuestions", [...brief.clientQuestions, ""])}
                  placeholder="No client questions yet."
                />
              </div>
            </section>

            <section className="reply-card">
              <div className="reply-heading">
                <span className="reply-icon"><RefreshCw size={19} /></span>
                <div><div className="eyebrow">WHEN THE CLIENT REPLIES</div><h3>Did anything change?</h3><p>Compare their follow-up with the original request and your current brief.</p></div>
              </div>
              <form onSubmit={compareReply}>
                <label className="input-label" htmlFor="reply-input">Paste the client&apos;s latest message</label>
                <textarea id="reply-input" className="reply-textarea" value={clientReply} onChange={(event) => { setClientReply(event.target.value); setReplyError(""); }} maxLength={MAX_LENGTH + 1} placeholder="e.g. By modern, I mean a clean, mobile-friendly design. Customers should order for pickup only." />
                <div className="reply-meta"><span>Up to {MAX_LENGTH.toLocaleString()} characters · Nothing is applied automatically.</span><span>{clientReply.length.toLocaleString()}/{MAX_LENGTH.toLocaleString()}</span></div>
                {replyError && <div className="alert error-alert" role="alert"><TriangleAlert size={17} />{replyError}</div>}
                <button className="primary-button compare-button" type="submit" disabled={comparing}>
                  {comparing ? <><LoaderCircle className="spin" size={17} /> Comparing reply...</> : <><RefreshCw size={16} /> Compare client reply</>}
                </button>
              </form>
              {comparison && <div className="comparison-review" aria-live="polite">
                <div className="review-banner"><TriangleAlert size={18} /><div><b>Review these proposed changes</b><span>Your brief is unchanged. Check the findings and candidate below, then choose whether to apply it.</span></div></div>
                <div className="change-grid">
                  <article><h4><span className="change-dot clarified" />Newly clarified</h4>
                    {comparison.newlyClarified.length ? comparison.newlyClarified.map((item, index) => <div className="change-item" key={`clarified-${index}`}><p>{item.information}</p><Evidence>{item.evidenceQuote}</Evidence></div>) : <EmptyState>No new details were explicitly clarified.</EmptyState>}
                  </article>
                  <article><h4><span className="change-dot changed" />Changed decisions</h4>
                    {comparison.changedDecisions.length ? comparison.changedDecisions.map((item, index) => <div className="change-item" key={`changed-${index}`}><p><s>{item.previousDecision}</s><br /><b>Now:</b> {item.updatedDecision}</p><Evidence>{item.evidenceQuote}</Evidence></div>) : <EmptyState>No changed decisions were identified.</EmptyState>}
                  </article>
                  <article><h4><span className="change-dot unresolved" />Still unresolved</h4>
                    {comparison.unresolved.length ? comparison.unresolved.map((item, index) => <div className="change-item" key={`unresolved-${index}`}><p>{item.decision}</p><span>{item.whyItRemainsUnresolved}</span></div>) : <EmptyState>No unresolved items were returned.</EmptyState>}
                  </article>
                </div>
                <details className="proposed-brief">
                  <summary>Preview the proposed brief <ChevronDown size={16} /></summary>
                  <p><b>{comparison.proposedBrief.title}</b></p>
                  <p>{comparison.proposedBrief.purpose}</p>
                  <b>Confirmed requirements</b>
                  <ul>{comparison.proposedBrief.confirmedRequirements.map((item, index) => <li key={`proposed-confirmed-${index}`}>{item}</li>)}</ul>
                  <b>To be confirmed</b>
                  <ul>{comparison.proposedBrief.unresolvedDecisions.map((item, index) => <li key={`proposed-unresolved-${index}`}>{item}</li>)}</ul>
                  <b>Deliverables</b>
                  <ul>{comparison.proposedBrief.deliverables.map((item, index) => <li key={`proposed-deliverable-${index}`}>[{item.completed ? "x" : " "}] {item.text}</li>)}</ul>
                </details>
                <div className="review-actions">
                  <button className="secondary-button" type="button" onClick={() => setComparison(null)}><X size={15} /> Keep current brief</button>
                  <button className="primary-button accept-button" type="button" onClick={acceptProposedBrief}><Check size={16} /> Accept changes &amp; update brief</button>
                </div>
              </div>}
            </section>
          </div>
        </section>
      )}

      {!analysis && <section className="how-section">
        <div className="how-inner">
          <div className="eyebrow">A BETTER WAY TO GET ALIGNED</div>
          <h2>From &ldquo;something like this&rdquo;<br />to <span>everyone on the same page.</span></h2>
          <div className="steps-grid">
            <article><span className="step-count">01</span><h3>Bring the raw request</h3><p>Paste a client email, note, or message—messy wording is welcome.</p></article>
            <article><span className="step-count">02</span><h3>See what&apos;s really there</h3><p>Separate confirmed facts from vague language and open decisions.</p></article>
            <article><span className="step-count">03</span><h3>Make the next move</h3><p>Share sharper questions, edit your brief, and revisit it as you learn.</p></article>
          </div>
          <a className="text-button how-cta" href="#analyzer">Clarify a project <ArrowRight size={16} /></a>
        </div>
      </section>}

      <footer className="footer">
        <div className="footer-inner">
          <Logo small />
          <p>Clearer conversations. Better projects.</p>
          <span>Rule-based analysis runs locally. No external AI service or database is used.</span>
        </div>
      </footer>
    </main>
  );
}
