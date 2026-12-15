import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Dictionary } from '../i18n';
import type { UserProfile } from '../types';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  onSave: (payload: Partial<UserProfile>) => Promise<void>;
  t: Dictionary;
}

export function ProfileModal({ open, onClose, profile, onSave, t }: ProfileModalProps) {
  const [gamerTag, setGamerTag] = useState(profile.gamerTag);
  const [epicOrDiscord, setEpicOrDiscord] = useState(profile.epicOrDiscord);
  const [mainGame, setMainGame] = useState(profile.mainGame);
  const [region, setRegion] = useState(profile.region);
  const [rank, setRank] = useState(profile.rank);
  const [avgPing, setAvgPing] = useState(String(profile.avgPing));
  const [bio, setBio] = useState(profile.bio);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setGamerTag(profile.gamerTag);
      setEpicOrDiscord(profile.epicOrDiscord);
      setMainGame(profile.mainGame);
      setRegion(profile.region);
      setRank(profile.rank);
      setAvgPing(String(profile.avgPing));
      setBio(profile.bio);
    }
  }, [open, profile]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        gamerTag: gamerTag.trim() || profile.gamerTag,
        epicOrDiscord: epicOrDiscord.trim() || profile.epicOrDiscord,
        mainGame,
        region,
        rank: rank.trim() || profile.rank,
        avgPing: Number(avgPing) || profile.avgPing,
        bio: bio.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="cq-card rounded-2xl w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">{t.profileModal.title}</h2>
            <p className="text-xs text-slate-400 mt-1">{t.profileModal.subtitle}</p>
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
            <label className="block text-xs text-slate-400 mb-1">{t.profileModal.gamerTag}</label>
            <input
              type="text"
              required
              value={gamerTag}
              onChange={(e) => setGamerTag(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-400 mb-1">{t.profileModal.contact}</label>
            <input
              type="text"
              required
              value={epicOrDiscord}
              onChange={(e) => setEpicOrDiscord(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.profileModal.mainGame}</label>
              <select
                value={mainGame}
                onChange={(e) => setMainGame(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
              >
                <option value="Fortnite">Fortnite</option>
                <option value="Valorant">Valorant</option>
                <option value="CS2">CS2</option>
                <option value="Apex">Apex</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.profileModal.region}</label>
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
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.profileModal.rank}</label>
              <input
                type="text"
                value={rank}
                onChange={(e) => setRank(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">{t.profileModal.avgPing}</label>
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

          <div>
            <label className="block text-xs text-slate-400 mb-1">{t.profileModal.bio}</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#090B10] border border-white/15 text-sm text-white focus:outline-none focus:border-[#B8FF2C]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium cursor-pointer"
            >
              {t.profileModal.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#B8FF2C] hover:bg-[#c8ff57] text-[#090B10] text-sm font-bold disabled:opacity-60 cursor-pointer"
            >
              {t.profileModal.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
