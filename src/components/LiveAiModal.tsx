import { useMemo, useState } from 'react';
import { KeyRound, Send, X } from 'lucide-react';
import type { CanonicalProblemIR } from '../physics/ir';

interface LiveAiModalProps {
  open: boolean;
  onClose: () => void;
  ir: CanonicalProblemIR;
}

type Provider = 'openai' | 'gemini';

interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
  provider?: Provider;
}

const OPENAI_STORAGE_KEY = 'newtons_lab_openai_key';
const GEMINI_STORAGE_KEY = 'newtons_lab_gemini_key';

function safeReadStorage(key: string): string {
  try {
    return sessionStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function safeWriteStorage(key: string, val: string): void {
  try {
    if (val.trim()) sessionStorage.setItem(key, val.trim());
    else sessionStorage.removeItem(key);
  } catch {
    // ignore storage restrictions
  }
}

/** Smartly detects pasted key type even if dropped into the other input field. */
function resolveCredentials(
  openaiInput: string,
  geminiInput: string,
  preferred: Provider,
): { provider: Provider; key: string; model: string } | null {
  const oTrim = openaiInput.trim();
  const gTrim = geminiInput.trim();

  // Collect keys accurately regardless of which box they were pasted into
  let openaiKey = '';
  let geminiKey = '';
  for (const candidate of [oTrim, gTrim]) {
    if (!candidate) continue;
    if (candidate.startsWith('AIza') && !geminiKey) geminiKey = candidate;
    else if (candidate.startsWith('sk-') && !openaiKey) openaiKey = candidate;
  }
  // Fallback to field assignment if a custom key format was used
  if (!openaiKey && oTrim && !oTrim.startsWith('AIza')) openaiKey = oTrim;
  if (!geminiKey && gTrim && !gTrim.startsWith('sk-')) geminiKey = gTrim;

  if (preferred === 'openai' && openaiKey) {
    return { provider: 'openai', key: openaiKey, model: 'gpt-6-luna' };
  }
  if (preferred === 'gemini' && geminiKey) {
    return { provider: 'gemini', key: geminiKey, model: 'gemini-2.0-flash' };
  }
  if (openaiKey) {
    return { provider: 'openai', key: openaiKey, model: 'gpt-6-luna' };
  }
  if (geminiKey) {
    return { provider: 'gemini', key: geminiKey, model: 'gemini-2.0-flash' };
  }
  return null;
}

export function LiveAiModal({ open, onClose, ir }: LiveAiModalProps) {
  const [openaiKey, setOpenaiKey] = useState<string>(() => safeReadStorage(OPENAI_STORAGE_KEY));
  const [geminiKey, setGeminiKey] = useState<string>(() => safeReadStorage(GEMINI_STORAGE_KEY));
  const [preferredProvider, setPreferredProvider] = useState<Provider>('openai');
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text: 'Drop either an OpenAI key (defaults to gpt-6-luna) or a Gemini key; I automatically use whichever is available. Every reply is grounded in the verified simulation IR without spoiling the final answer.',
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeCreds = useMemo(
    () => resolveCredentials(openaiKey, geminiKey, preferredProvider),
    [openaiKey, geminiKey, preferredProvider],
  );
  const hasBothKeys = Boolean(
    (openaiKey.trim() || geminiKey.trim()) &&
      resolveCredentials(openaiKey, geminiKey, 'openai')?.provider === 'openai' &&
      resolveCredentials(openaiKey, geminiKey, 'gemini')?.provider === 'gemini',
  );

  if (!open) return null;

  const updateOpenaiKey = (val: string) => {
    setOpenaiKey(val);
    safeWriteStorage(OPENAI_STORAGE_KEY, val);
  };

  const updateGeminiKey = (val: string) => {
    setGeminiKey(val);
    safeWriteStorage(GEMINI_STORAGE_KEY, val);
  };

  const askTutor = async () => {
    const trimmed = question.trim();
    if (!trimmed) return;
    if (!activeCreds) {
      setError('Paste an OpenAI key (gpt-6-luna) or Gemini key, or close this modal to keep using the built-in zero-latency Socratic hints.');
      return;
    }

    setError(null);
    setLoading(true);
    setTurns((prev) => [...prev, { role: 'user', text: trimmed }]);
    setQuestion('');

    const systemPrompt = [
      'You are the Socratic Physics Tutor inside Newton’s Lab (AxiomEngine).',
      'Use ONLY the verified JSON simulation state below for all numeric facts.',
      'Never blurt out a challenge’s final answer; ask one crisp guiding question grounded in the student’s exact numbers.',
      'Keep responses under 80 words.',
      `VERIFIED_STATE_JSON: ${JSON.stringify(ir.evaluated_state)} | PARAMS: ${JSON.stringify(ir.parameters)}`,
    ].join('\n');

    try {
      let reply = '';

      if (activeCreds.provider === 'openai') {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeCreds.key}`,
          },
          body: JSON.stringify({
            model: activeCreds.model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: trimmed },
            ],
            max_completion_tokens: 180,
          }),
        });
        if (!res.ok) {
          throw new Error(`OpenAI API (${activeCreds.model}) returned status ${res.status}. Verify your key.`);
        }
        const data = await res.json();
        reply =
          data?.choices?.[0]?.message?.content?.trim() ||
          'No response text returned from OpenAI. Check your key quota and retry.';
      } else {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${activeCreds.model}:generateContent?key=${encodeURIComponent(activeCreds.key)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ role: 'user', parts: [{ text: trimmed }] }],
            }),
          },
        );
        if (!res.ok) {
          throw new Error(`Gemini API (${activeCreds.model}) returned status ${res.status}. Verify your key.`);
        }
        const data = await res.json();
        reply =
          data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
          'No response text returned from Gemini. Check your key quota and retry.';
      }

      setTurns((prev) => [...prev, { role: 'assistant', text: reply, provider: activeCreds.provider }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error calling AI provider.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="live-ai-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-line bg-surface shadow-xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <h2 id="live-ai-title" className="font-serif text-lg font-medium text-ink">
              Optional Live AI Socratic Tutor
            </h2>
            <p className="text-xs text-ink-subtle">
              Defaults to <span className="font-mono">gpt-6-luna</span> · Uses OpenAI or Gemini, whichever key is set
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Live AI dialog"
            className="rounded-md p-1.5 text-ink-muted hover:text-ink hover:bg-surface-muted"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {/* Active Provider Status Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium ${
                activeCreds
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800/70 text-emerald-900 dark:text-emerald-200'
                  : 'bg-surface-subtle border-line text-ink-subtle'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${activeCreds ? 'bg-emerald-500' : 'bg-slate-400'}`}
              />
              {activeCreds
                ? `Active: ${activeCreds.provider === 'openai' ? 'OpenAI' : 'Gemini'} (${activeCreds.model})`
                : 'No key added yet - session only'}
            </span>

            {hasBothKeys && (
              <div className="inline-flex rounded-md border border-line bg-surface-muted p-0.5">
                {(['openai', 'gemini'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPreferredProvider(p)}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                      preferredProvider === p ? 'bg-surface text-ink shadow-sm' : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {p === 'openai' ? 'gpt-6-luna' : 'Gemini'}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dual Key Inputs (kept strictly in browser sessionStorage) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label htmlFor="openai-key" className="flex items-center gap-1 text-[11.5px] font-medium text-ink mb-1">
                <KeyRound className="w-3 h-3 text-vec-applied" aria-hidden="true" />
                OpenAI key (primary · gpt-6-luna)
              </label>
              <input
                id="openai-key"
                type="password"
                value={openaiKey}
                onChange={(e) => updateOpenaiKey(e.target.value)}
                placeholder="sk-..."
                className="w-full rounded-md border border-line-strong bg-surface px-2.5 py-1.5 font-mono text-xs text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vec-applied"
              />
            </div>
            <div>
              <label htmlFor="gemini-key" className="flex items-center gap-1 text-[11.5px] font-medium text-ink mb-1">
                <KeyRound className="w-3 h-3 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                Gemini key (optional fallback)
              </label>
              <input
                id="gemini-key"
                type="password"
                value={geminiKey}
                onChange={(e) => updateGeminiKey(e.target.value)}
                placeholder="AIza..."
                className="w-full rounded-md border border-line-strong bg-surface px-2.5 py-1.5 font-mono text-xs text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vec-applied"
              />
            </div>
          </div>

          <div className="custom-scroll rounded-lg border border-line bg-surface-subtle p-3 h-48 overflow-y-auto space-y-2.5 text-xs leading-relaxed">
            {turns.map((turn, idx) => (
              <div
                key={idx}
                className={`rounded-md px-3 py-2 ${
                  turn.role === 'user'
                    ? 'bg-blue-50 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 text-blue-950 dark:text-blue-100 ml-8'
                    : 'bg-surface border border-line text-ink mr-4'
                }`}
              >
                {turn.text}
                {turn.provider && (
                  <div className="mt-1 font-mono text-[10px] text-ink-subtle">
                    via {turn.provider === 'openai' ? 'gpt-6-luna' : 'gemini-2.0-flash'}
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <p className="text-ink-subtle italic px-1">
                Thinking via {activeCreds?.model ?? 'AI'} with verified IR…
              </p>
            )}
          </div>

          {error && (
            <p className="text-xs text-red-700 dark:text-red-200 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800 rounded-md px-2.5 py-1.5">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !loading) void askTutor();
              }}
              placeholder="Ask about friction, inertia, or Lunar gravity…"
              className="flex-1 rounded-md border border-line-strong bg-surface px-3 py-2 text-xs text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vec-applied"
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => void askTutor()}
              className="inline-flex items-center gap-1.5 rounded-md bg-ink text-white dark:bg-blue-600 dark:hover:bg-blue-500 px-3 py-2 text-xs font-medium hover:bg-[#1F2937] disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              Ask
            </button>
          </div>
          <p className="text-[10.5px] text-ink-subtle leading-snug">
            Keys stay strictly in your browser’s <span className="font-mono">sessionStorage</span> and are never sent to any AxiomEngine server.
          </p>
        </div>
      </div>
    </div>
  );
}
