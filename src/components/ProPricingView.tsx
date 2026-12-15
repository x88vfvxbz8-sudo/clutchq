import { useEffect, useState } from 'react';
import { Check, CreditCard, Crown, Info, ShieldCheck, Zap } from 'lucide-react';
import { api } from '../api';
import type { Dictionary } from '../i18n';

type PaymentProvider = 'stripe' | 'lemonsqueezy' | 'yookassa' | 'telegram';

interface ProPricingViewProps {
  isPro: boolean;
  onCheckout: (plan: 'pro' | 'creator', provider: PaymentProvider) => Promise<{
    mode: 'live' | 'demo';
    envHint: string;
  }>;
  onDisableDemoPro: () => Promise<void>;
  t: Dictionary;
}

export function ProPricingView({
  isPro,
  onCheckout,
  onDisableDemoPro,
  t,
}: ProPricingViewProps) {
  const [provider, setProvider] = useState<PaymentProvider>('yookassa');
  const [liveMode, setLiveMode] = useState<'live' | 'demo'>('demo');
  const [envHint, setEnvHint] = useState<string | null>(null);
  const [busyPlan, setBusyPlan] = useState<'pro' | 'creator' | null>(null);

  useEffect(() => {
    api
      .getPaymentConfig()
      .then((cfg) => setLiveMode(cfg.mode))
      .catch(() => {});
  }, []);

  const handleBuy = async (plan: 'pro' | 'creator') => {
    setBusyPlan(plan);
    try {
      const res = await onCheckout(plan, provider);
      if (res.mode === 'demo') {
        setEnvHint(res.envHint);
      } else {
        setEnvHint(null);
      }
    } finally {
      setBusyPlan(null);
    }
  };

  const providers: { id: PaymentProvider; label: string }[] = [
    { id: 'yookassa', label: t.pro.methodYoo },
    { id: 'stripe', label: t.pro.methodStripe },
    { id: 'lemonsqueezy', label: t.pro.methodLemon },
    { id: 'telegram', label: t.pro.methodTelegram },
  ];

  return (
    <section className="space-y-6">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#B8FF2C]/10 border border-[#B8FF2C]/30 text-[#B8FF2C] text-xs font-mono-tech">
          <Zap className="w-3.5 h-3.5" />
          <span>{t.pro.badge}</span>
          <span className="px-1.5 py-0.5 rounded bg-black/40 text-[10px]">
            {liveMode === 'live' ? t.pro.modeLive : t.pro.modeDemo}
          </span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">{t.pro.title}</h2>
        <p className="text-sm text-slate-400">{t.pro.subtitle}</p>
      </div>

      {/* Payment Provider Selector */}
      <div className="cq-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 text-xs font-mono-tech text-slate-300">
          <CreditCard className="w-4 h-4 text-[#00E5FF]" />
          <span>{t.pro.paymentMethodLabel}:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {providers.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setProvider(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                provider === p.id
                  ? 'bg-[#B8FF2C] text-[#090B10] border-[#B8FF2C] font-bold'
                  : 'bg-[#090B10] text-slate-300 border-white/10 hover:border-white/25'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {envHint && (
        <div className="rounded-xl bg-[#00E5FF]/10 border border-[#00E5FF]/35 px-4 py-3 text-xs text-cyan-100 font-mono-tech">
          {t.pro.demoHintPrefix} <span className="text-[#B8FF2C] font-bold">{envHint}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Free Tier */}
        <div className="cq-card rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="font-display font-bold text-lg text-slate-200">{t.pro.freeTitle}</div>
            <div className="flex items-baseline gap-1">
              <span className="font-display text-3xl font-bold text-white">{t.pro.freePrice}</span>
              <span className="text-xs text-slate-400">{t.pro.freePeriod}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">{t.pro.freeDesc}</p>
            <ul className="space-y-2.5 pt-2">
              {t.pro.freeFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2 text-sm text-slate-300">
                  <Check className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-center text-xs font-mono-tech text-slate-300">
            {!isPro ? t.pro.currentPlan : 'FREE'}
          </div>
        </div>

        {/* PRO Tier */}
        <div className="cq-card-pro rounded-2xl p-6 flex flex-col justify-between gap-6 relative">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 font-display font-bold text-lg text-[#B8FF2C]">
                <Crown className="w-5 h-5" />
                <span>{t.pro.proTitle}</span>
              </div>
              {isPro && (
                <span className="px-2 py-0.5 rounded bg-[#B8FF2C] text-[#090B10] text-[10px] font-bold font-mono-tech">
                  {t.pro.proActiveLabel}
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-1">
              <span className="font-display text-4xl font-bold text-white">{t.pro.proPrice}</span>
              <span className="text-xs text-slate-400">{t.pro.proPeriod}</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{t.pro.proDesc}</p>
            <ul className="space-y-2.5 pt-2">
              {t.pro.proFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2 text-sm text-white">
                  <Check className="w-4 h-4 text-[#B8FF2C] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          {isPro ? (
            <button
              type="button"
              onClick={onDisableDemoPro}
              className="w-full py-3 rounded-xl font-bold text-sm bg-[#FF4D6D]/15 hover:bg-[#FF4D6D]/25 text-[#FF4D6D] border border-[#FF4D6D]/40 transition-all cursor-pointer"
            >
              {t.pro.deactivatePro}
            </button>
          ) : (
            <button
              type="button"
              disabled={busyPlan === 'pro'}
              onClick={() => handleBuy('pro')}
              className="w-full py-3 rounded-xl font-bold text-sm bg-[#B8FF2C] hover:bg-[#c8ff57] text-[#090B10] shadow-[0_0_24px_rgba(184,255,44,0.3)] transition-all disabled:opacity-60 cursor-pointer"
            >
              {t.pro.activatePro}
            </button>
          )}
        </div>

        {/* Creator / Org Tier */}
        <div className="cq-card rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 font-display font-bold text-lg text-[#00E5FF]">
              <ShieldCheck className="w-5 h-5" />
              <span>{t.pro.orgTitle}</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="font-display text-3xl font-bold text-white">{t.pro.orgPrice}</span>
              <span className="text-xs text-slate-400">{t.pro.orgPeriod}</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">{t.pro.orgDesc}</p>
            <ul className="space-y-2.5 pt-2">
              {t.pro.orgFeatures.map((feat) => (
                <li key={feat} className="flex items-start gap-2 text-sm text-slate-300">
                  <Check className="w-4 h-4 text-[#00E5FF] shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
          <button
            type="button"
            disabled={busyPlan === 'creator'}
            onClick={() => handleBuy('creator')}
            className="w-full py-2.5 rounded-xl bg-[#00E5FF]/15 hover:bg-[#00E5FF]/25 border border-[#00E5FF]/40 text-center text-xs font-bold font-mono-tech text-[#00E5FF] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {t.pro.activateCreator}
          </button>
        </div>
      </div>

      <div className="cq-card rounded-xl p-4 flex items-start gap-3 text-xs text-slate-300">
        <Info className="w-4 h-4 text-[#00E5FF] shrink-0 mt-0.5" />
        <span>{t.pro.billingNote}</span>
      </div>
    </section>
  );
}
