import { useEffect, useRef } from 'react';
import { Download, X } from 'lucide-react';
import type { Dictionary } from '../i18n';
import type { MatchSession, UserProfile } from '../types';

interface FlexCardModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  sessions: MatchSession[];
  onDownloaded: () => void;
  t: Dictionary;
}

export function FlexCardModal({
  open,
  onClose,
  profile,
  sessions,
  onDownloaded,
  t,
}: FlexCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1200;
    const H = 630;
    canvas.width = W;
    canvas.height = H;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#090B10');
    bg.addColorStop(0.6, '#111726');
    bg.addColorStop(1, '#090B10');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Accent glow blobs
    const limeGlow = ctx.createRadialGradient(220, 120, 10, 220, 120, 360);
    limeGlow.addColorStop(0, 'rgba(184,255,44,0.22)');
    limeGlow.addColorStop(1, 'rgba(184,255,44,0)');
    ctx.fillStyle = limeGlow;
    ctx.fillRect(0, 0, W, H);

    const cyanGlow = ctx.createRadialGradient(980, 500, 10, 980, 500, 340);
    cyanGlow.addColorStop(0, 'rgba(0,229,255,0.18)');
    cyanGlow.addColorStop(1, 'rgba(0,229,255,0)');
    ctx.fillStyle = cyanGlow;
    ctx.fillRect(0, 0, W, H);

    // Outer frame
    ctx.strokeStyle = 'rgba(184,255,44,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(32, 32, W - 64, H - 64);

    // Top brand badge
    ctx.fillStyle = '#B8FF2C';
    ctx.fillRect(68, 68, 44, 44);
    ctx.fillStyle = '#090B10';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('Q', 80, 99);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('CLUTCHQ', 128, 99);

    ctx.fillStyle = '#00E5FF';
    ctx.font = '600 18px monospace';
    ctx.fillText(`${profile.mainGame.toUpperCase()} · ${profile.region} RANKED CARD`, 68, 150);

    // Player tag
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 64px sans-serif';
    ctx.fillText(profile.gamerTag, 68, 232);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 22px monospace';
    ctx.fillText(profile.epicOrDiscord, 68, 274);

    // Compute stats
    const total = sessions.length || 1;
    const wins = sessions.filter((s) => s.result === 'win').length;
    const winRate = Math.round((wins / total) * 100);
    const avgKills = (sessions.reduce((a, s) => a + s.kills, 0) / total).toFixed(1);
    const avgPing = Math.round(sessions.reduce((a, s) => a + s.avgPing, 0) / total) || profile.avgPing;
    const netRp = sessions.reduce((a, s) => a + s.rankDelta, 0);

    const kpis = [
      { label: 'RANK', val: profile.rank, color: '#00E5FF' },
      { label: 'WIN RATE', val: `${winRate}%`, color: '#FFFFFF' },
      { label: 'AVG KILLS', val: `${avgKills}`, color: '#FFFFFF' },
      { label: 'AVG PING', val: `${avgPing} ms`, color: '#B8FF2C' },
      { label: 'NET RP', val: `${netRp >= 0 ? '+' : ''}${netRp}`, color: netRp >= 0 ? '#B8FF2C' : '#FF4D6D' },
    ];

    const boxW = 200;
    const gap = 16;
    const startX = 68;
    const startY = 340;

    kpis.forEach((k, idx) => {
      const bx = startX + idx * (boxW + gap);
      ctx.fillStyle = 'rgba(12, 16, 24, 0.9)';
      ctx.fillRect(bx, startY, boxW, 130);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, startY, boxW, 130);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 16px monospace';
      ctx.fillText(k.label, bx + 20, startY + 40);

      ctx.fillStyle = k.color;
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(k.val, bx + 20, startY + 95);
    });

    // Footer viral watermark
    ctx.fillStyle = '#64748B';
    ctx.font = '500 18px monospace';
    ctx.fillText('FIND YOUR LOW-PING DUO · CLUTCHQ.GG', 68, 558);

    if (profile.isPro) {
      ctx.fillStyle = '#B8FF2C';
      ctx.fillRect(980, 70, 152, 38);
      ctx.fillStyle = '#090B10';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('CLUTCHQ PRO', 996, 95);
    }
  }, [open, profile, sessions]);

  if (!open) return null;

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `clutchq-${profile.gamerTag.toLowerCase()}.png`;
    a.click();
    onDownloaded();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="cq-card rounded-2xl w-full max-w-3xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">{t.flexModal.title}</h2>
            <p className="text-xs text-slate-400 mt-1">{t.flexModal.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-xl overflow-hidden border border-white/10 bg-[#090B10]">
          <canvas ref={canvasRef} className="w-full h-auto block" />
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-sm font-medium cursor-pointer"
          >
            {t.flexModal.closeBtn}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#B8FF2C] hover:bg-[#c8ff57] text-[#090B10] text-sm font-bold cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t.flexModal.downloadBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
