import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Dictionary } from '../i18n';

interface CreateTournamentModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    title: string;
    game: string;
    region: string;
    format: string;
    entryFee: string;
    prizePool: string;
    maxSlots: number;
    startsIn: string;
    rulesEn: string;
    rulesRu: string;
    isProOnly: boolean;
  }) => Promise<void>;
  t: Dictionary;
}

export function CreateTournamentModal({
  open,
  onClose,
  onSubmit,
  t,
}: CreateTournamentModalProps) {
  const [title, setTitle] = useState('');
  const [game, setGame] = useState('Fortnite');
  const [region, setRegion] = useState('EU');
  const [format, setFormat] = useState('Duo Zone Wars · 5 Games');
  const [entryFee, setEntryFee] = useState('FREE');
  const [prizePool, setPrizePool] = useState('$50');
  const [maxSlots, setMaxSlots] = useState('32');
  const [startsIn, setStartsIn] = useState('1h 30m');
  const [rulesRu, setRulesRu] = useState('EU сервер, без тиминга. Победитель определяется по сумме поинтов.');
  const [rulesEn, setRulesEn] = useState('EU server, no teaming. Winner decided by total elimination + placement points.');
  const [isProOnly, setIsProOnly] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        game,
        region,
        format: format.trim() || 'Duo Custom',
        entryFee: entryFee.trim() || 'FREE',
        prizePool: prizePool.trim() || '$25',
        maxSlots: Number(maxSlots) || 32,
        startsIn: startsIn.trim() || '2h 00m',
        rulesEn: rulesEn.trim(),
        rulesRu: rulesRu.trim(),
        isProOnly,
      });
      setTitle('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="cq-card rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">{t.createTourModal.title}</h2>
            <p className="text-xs text-slate-400 mt-1">{t.createTourModal.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs text-slate-400 mb-1">{t.createTourModal.tourTitle}</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.createTourModal.tourTitlePlaceholder}
              className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#B8FF2C]"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.createTourModal.game}</label>
              <select
                value={game}
                onChange={(e) => setGame(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
              >
                <option value="Fortnite">Fortnite</option>
                <option value="Valorant">Valorant</option>
                <option value="CS2">CS2</option>
                <option value="Apex">Apex</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.createTourModal.region}</label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
              >
                <option value="EU">EU</option>
                <option value="CIS">CIS</option>
                <option value="NA">NA</option>
              </select>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs text-slate-400 mb-1">{t.createTourModal.maxSlots}</label>
              <input
                type="number"
                min={4}
                max={128}
                value={maxSlots}
                onChange={(e) => setMaxSlots(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white font-mono-tech focus:outline-none focus:border-[#B8FF2C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.createTourModal.format}</label>
              <input
                type="text"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.createTourModal.entryFee}</label>
              <input
                type="text"
                value={entryFee}
                onChange={(e) => setEntryFee(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white font-mono-tech focus:outline-none focus:border-[#B8FF2C]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.createTourModal.prizePool}</label>
              <input
                type="text"
                value={prizePool}
                onChange={(e) => setPrizePool(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white font-mono-tech focus:outline-none focus:border-[#B8FF2C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.createTourModal.startsIn}</label>
              <input
                type="text"
                value={startsIn}
                onChange={(e) => setStartsIn(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white font-mono-tech focus:outline-none focus:border-[#B8FF2C]"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer select-none pt-5">
              <input
                type="checkbox"
                checked={isProOnly}
                onChange={(e) => setIsProOnly(e.target.checked)}
                className="accent-[#B8FF2C] w-4 h-4"
              />
              {t.createTourModal.proOnly}
            </label>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">{t.createTourModal.rulesRu}</label>
            <input
              type="text"
              value={rulesRu}
              onChange={(e) => setRulesRu(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">{t.createTourModal.rulesEn}</label>
            <input
              type="text"
              value={rulesEn}
              onChange={(e) => setRulesEn(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium cursor-pointer"
            >
              {t.createTourModal.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-[#B8FF2C] hover:bg-[#c8ff57] text-[#090B10] text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {t.createTourModal.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
