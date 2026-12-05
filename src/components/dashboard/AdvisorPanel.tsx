import { useState, type FormEvent } from 'react';
import { Bot, Send, AlertTriangle, Loader2 } from 'lucide-react';
import { askFairHarvestAdvisor } from '../../services/advisorService';
import { compareSellingOptions, formatINR } from '../../services/earningsService';
import type {
  FarmerProfile,
  MandiPriceRecord,
  MspRecord,
  SellingOptionInput,
} from '../../types/market';

interface AdvisorPanelProps {
  profile: FarmerProfile;
  records: MandiPriceRecord[];
  userOffers: MandiPriceRecord[];
  mspCatalog: MspRecord[];
  options: SellingOptionInput[];
  sourceMode: 'verified_api' | 'demonstration';
}

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant' | 'error';
  content: string;
  timestamp: string;
}

const EXAMPLE_QUESTIONS = [
  'Which mandi gives me the highest estimated return?',
  'Why is a market with a higher price not necessarily more profitable?',
  'How much will transportation reduce my earnings?',
  'How does this price compare with MSP?',
  'Explain my market comparison in simple language.',
];

export function AdvisorPanel({
  profile,
  records,
  userOffers,
  mspCatalog,
  options,
  sourceMode,
}: AdvisorPanelProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Namaste! I am FairHarvest Advisor. I can explain your ${profile.crop} market records in ${profile.district}, your 3-option net earnings calculation, and how rates compare with official Government MSP. Ask a question below or pick a quick topic.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const summary = compareSellingOptions(options);
  const relevantRecords = [...userOffers, ...records].filter(
    (r) => r.commodity === profile.crop
  );
  const relevantMsp = mspCatalog.filter((m) => m.commodity === profile.crop);

  const submitQuery = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', content: trimmed, timestamp: now },
    ]);
    setQuestion('');
    setLoading(true);

    try {
      const answer = await askFairHarvestAdvisor({
        question: trimmed,
        farmerProfile: profile,
        activeMandiRecords: relevantRecords,
        calculatedOptions: summary.options,
        mspRecords: relevantMsp,
        dataSourceMode: sourceMode,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: answer,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach FairHarvest Advisor right now.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'error',
          content: msg,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitQuery(question);
  };

  const bestOption = summary.options.find((o) => o.id === summary.bestOptionId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-stone-900">
          FairHarvest Advisor
        </h1>
        <p className="mt-1 text-sm text-stone-600">
          Gemini-powered agricultural market explanation grounded in your calculated numbers and
          supplied Bihar market records.
        </p>
      </div>

      {/* Active Grounded Context Strip */}
      <div className="rounded-xl border border-stone-200 bg-white p-4 text-xs text-stone-700 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-semibold text-stone-900">Supplied Context:</span>{' '}
          {profile.crop} · {profile.district} ·{' '}
          <span className="font-mono tabular-nums">{profile.availableForSaleQtl} qtl</span> ·{' '}
          {relevantRecords.length} mandi/offer records ·{' '}
          {sourceMode === 'verified_api' ? 'Verified API' : 'Demonstration Sample'}
        </div>
        {bestOption && (
          <div className="font-mono tabular-nums font-semibold text-[#14532D]">
            Top Calculated Option: {bestOption.label} ({formatINR(bestOption.netEarnings)} net)
          </div>
        )}
      </div>

      {/* Example Prompt Chips */}
      <div className="space-y-2">
        <div className="text-xs font-medium text-stone-600">Suggested farmer questions:</div>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => submitQuery(q)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:border-[#14532D] hover:bg-emerald-50/50 transition-colors disabled:opacity-50 text-left"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Thread */}
      <div className="rounded-xl border border-stone-200 bg-white overflow-hidden flex flex-col">
        <div className="p-5 space-y-4 max-h-[460px] overflow-y-auto bg-[#FAFAF7]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-2xl rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#14532D] text-white'
                    : msg.role === 'error'
                      ? 'border border-red-200 bg-red-50 text-red-900'
                      : 'border border-stone-200 bg-white text-stone-800'
                }`}
              >
                <div className="flex items-center justify-between gap-4 mb-1 text-[11px] opacity-75">
                  <span className="font-semibold flex items-center gap-1.5">
                    {msg.role === 'assistant' && <Bot className="h-3.5 w-3.5 text-[#15803D]" />}
                    {msg.role === 'error' && <AlertTriangle className="h-3.5 w-3.5 text-red-700" />}
                    {msg.role === 'user'
                      ? 'You'
                      : msg.role === 'error'
                        ? 'Advisor Notice'
                        : 'FairHarvest Advisor'}
                  </span>
                  <span className="font-mono">{msg.timestamp}</span>
                </div>
                <div>{msg.content}</div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-3 text-xs text-stone-600">
                <Loader2 className="h-4 w-4 animate-spin text-[#14532D]" />
                Reviewing your market comparison and MSP figures...
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="border-t border-stone-200 bg-white p-3.5 flex items-center gap-2.5"
        >
          <label htmlFor="advisor-input" className="sr-only">
            Ask FairHarvest Advisor a question
          </label>
          <input
            id="advisor-input"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about mandi comparison, transport impact, or MSP..."
            maxLength={1200}
            className="flex-1 rounded-lg border border-stone-300 bg-[#FAFAF7] px-3.5 py-2.5 text-sm text-stone-900 focus:border-[#14532D] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="h-4 w-4" />
            Ask
          </button>
        </form>
      </div>

      <p className="text-xs text-stone-500">
        Transparency rule: FairHarvest Advisor uses server-side Gemini reasoning over your exact
        calculated figures and labelled market records. It will not invent buyers, fabricate mandi
        rates, or guarantee future price increases.
      </p>
    </div>
  );
}
