import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Dictionary } from '../i18n';
import type { UserProfile } from '../types';

interface PostLfgModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  onSubmit: (payload: {
    gamerTag: string;
    epicOrDiscord: string;
    game: string;
    mode: string;
    region: string;
    rank: string;
    avgPing: number;
    role: string;
    mic: boolean;
    languages: string[];
    note: string;
  }) => Promise<void>;
  t: Dictionary;
}

export function PostLfgModal({ open, onClose, profile, onSubmit, t }: PostLfgModalProps) {
  const [gamerTag, setGamerTag] = useState(profile.gamerTag);
  const [epicOrDiscord, setEpicOrDiscord] = useState(profile.epicOrDiscord);
  const [game, setGame] = useState(profile.mainGame || 'Fortnite');
  const [mode, setMode] = useState('Build Ranked Duo');
  const [region, setRegion] = useState(profile.region || 'EU');
  const [rank, setRank] = useState(profile.rank || 'Champion');
  const [avgPing, setAvgPing] = useState(String(profile.avgPing || 24));
  const [role, setRole] = useState('IGL');
  const [mic, setMic] = useState(profile.mic);
  const [languages, setLanguages] = useState<string[]>(['RU', 'EN']);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const toggleLang = (code: string) => {
    setLanguages((prev) =>
      prev.includes(code)
        ? prev.length > 1
          ? prev.filter((l) => l !== code)
          : prev
        : [...prev, code]
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!gamerTag.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        gamerTag: gamerTag.trim(),
        epicOrDiscord: epicOrDiscord.trim() || gamerTag.trim(),
        game,
        mode: mode.trim() || 'Ranked Duo',
        region,
        rank: rank.trim() || 'Diamond',
        avgPing: Number(avgPing) || 25,
        role,
        mic,
        languages,
        note: note.trim(),
      });
      setNote('');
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
            <h2 className="font-display text-xl font-bold text-white">{t.postLfgModal.title}</h2>
            <p className="text-xs text-slate-400 mt-1">{t.postLfgModal.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.postLfgModal.gamerTag}</label>
              <input
                type="text"
                required
                value={gamerTag}
                onChange={(e) => setGamerTag(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.postLfgModal.contact}</label>
              <input
                type="text"
                required
                value={epicOrDiscord}
                onChange={(e) => setEpicOrDiscord(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.postLfgModal.game}</label>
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
              <label className="block text-xs text-slate-400 mb-1">{t.postLfgModal.region}</label>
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
              <label className="block text-xs text-slate-400 mb-1">{t.postLfgModal.role}</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
              >
                <option value="IGL">IGL</option>
                <option value="Fragger">Fragger</option>
                <option value="Support">Support</option>
                <option value="Chill">Chill</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.postLfgModal.mode}</label>
              <input
                type="text"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.postLfgModal.rank}</label>
              <input
                type="text"
                required
                value={rank}
                onChange={(e) => setRank(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.postLfgModal.avgPing}</label>
              <input
                type="number"
                min={1}
                max={300}
                value={avgPing}
                onChange={(e) => setAvgPing(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white font-mono-tech focus:outline-none focus:border-[#B8FF2C]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div>
              <span className="block text-xs text-slate-400 mb-1.5">{t.postLfgModal.languages}</span>
              <div className="flex gap-2">
                {['RU', 'EN'].map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => toggleLang(code)}
                    className={`px-3 py-1 rounded-lg text-xs font-mono-tech border transition-colors cursor-pointer ${
                      languages.includes(code)
                        ? 'bg-[#00E5FF]/15 border-[#00E5FF] text-[#00E5FF]'
                        : 'bg-[#090B10] border-white/15 text-slate-400'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer select-none pt-4">
              <input
                type="checkbox"
                checked={mic}
                onChange={(e) => setMic(e.target.checked)}
                className="accent-[#B8FF2C] w-4 h-4"
              />
              {t.postLfgModal.mic}
            </label>
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">{t.postLfgModal.note}</label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t.postLfgModal.notePlaceholder}
              className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#B8FF2C]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium cursor-pointer"
            >
              {t.postLfgModal.cancel}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-[#B8FF2C] hover:bg-[#c8ff57] text-[#090B10] text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {t.postLfgModal.submit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
