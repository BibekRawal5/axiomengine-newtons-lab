import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, ShieldCheck } from 'lucide-react';
import type { CanonicalProblemIR } from '../physics/ir';

interface IrInspectorDrawerProps {
  ir: CanonicalProblemIR;
}

export function IrInspectorDrawer({ ir }: IrInspectorDrawerProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const jsonText = JSON.stringify(ir, null, 2);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="rounded-lg border border-line bg-surface overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-surface-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-vec-applied"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-medium text-sm text-ink">
            Under the hood: 1,000-question IR inspector
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 px-2.5 py-0.5 text-[11px] font-medium text-emerald-900 dark:text-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            SymPy + Pint verified
          </span>
          <span className="font-mono text-xs text-ink-subtle tabular-nums">
            {ir.id}
          </span>
        </div>
        <span className="text-ink-muted inline-flex items-center gap-1 text-xs font-medium shrink-0">
          {open ? 'Hide schema' : 'Inspect JSON'}
          {open ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
      </button>

      {open && (
        <div className="border-t border-line bg-surface-subtle p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded bg-surface border border-line px-2 py-1 text-ink-muted">
                Gate 1: Schema valid
              </span>
              <span className="rounded bg-surface border border-line px-2 py-1 text-ink-muted">
                Gate 2: {ir.verification_gate.symbolic_engine}
              </span>
              <span className="rounded bg-surface border border-line px-2 py-1 text-ink-muted">
                Gate 3: {ir.verification_gate.unit_check}
              </span>
              <span className="rounded bg-surface border border-line px-2 py-1 text-ink-muted tabular-nums">
                Gate 4: {ir.verification_gate.fuzz_cases_passed} fuzz cases passed
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vec-applied"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy JSON
                </>
              )}
            </button>
          </div>
          <pre className="rounded-md border border-line bg-[#0B1120] dark:bg-[#070B14] text-[#E5E7EB] p-3.5 text-xs font-mono overflow-x-auto max-h-72 leading-relaxed tabular-nums">
            {jsonText}
          </pre>
          <p className="text-xs text-ink-muted leading-relaxed">
            Every live slider value, skin swap, and challenge seed updates this canonical IR directly. In AxiomEngine, the same schema feeds automated SVG rendering, symbolic grading, and Socratic misconception rules across 1,000 STEM problems.
          </p>
        </div>
      )}
    </section>
  );
}
