import { useEffect, useState } from 'react';
import type { DiscId } from '../../types';
import { retroAudio } from '../../utils/retroAudio';

interface Track {
  id: string;
  title: string;
  artist: string;
  duration: string;
  seed: number;
}

interface WinampAppProps {
  tracks: Track[];
  insertedDisc: DiscId | null;
}

const CD_MP3_TRACKS: Track[] = [
  { id: 'cd-1', title: 'CD: Лунная трасса (192kbps)', artist: 'EuroTrance 2003', duration: '03:40', seed: 4 },
  { id: 'cd-2', title: 'CD: Модемный блюз', artist: 'DialUp Crew', duration: '02:51', seed: 2 },
];

export function WinampApp({ tracks, insertedDisc }: WinampAppProps) {
  const allTracks = insertedDisc === 'mp3hits' ? [...tracks, ...CD_MP3_TRACKS] : tracks;
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(65);
  const [elapsed, setElapsed] = useState(0);
  const [bars, setBars] = useState<number[]>(() => Array.from({ length: 14 }, () => 20));

  const currentTrack = allTracks[trackIndex % allTracks.length] ?? allTracks[0];

  useEffect(() => {
    return () => {
      retroAudio.stopWinampTrack();
    };
  }, []);

  useEffect(() => {
    if (!playing) {
      setBars(Array.from({ length: 14 }, () => 8));
      return;
    }
    const id = window.setInterval(() => {
      setElapsed((e) => e + 1);
      setBars(
        Array.from({ length: 14 }, (_, i) =>
          Math.floor(24 + Math.abs(Math.sin(Date.now() * 0.008 + i * 0.7)) * 72),
        ),
      );
    }, 180);
    return () => window.clearInterval(id);
  }, [playing]);

  const handlePlay = (idx = trackIndex) => {
    const t = allTracks[idx % allTracks.length];
    if (!t) return;
    setTrackIndex(idx % allTracks.length);
    setPlaying(true);
    setElapsed(0);
    retroAudio.setVolume(volume / 100);
    retroAudio.startWinampTrack(t.seed);
  };

  const handleStop = () => {
    setPlaying(false);
    setElapsed(0);
    retroAudio.stopWinampTrack();
  };

  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  return (
    <div className="bg-[#23262e] text-[#a3e635] h-full flex flex-col p-2.5 xp-mono select-none">
      {/* Classic Winamp top LCD deck */}
      <div className="bg-[#0d1115] border border-[#475569] p-2 mb-2">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="text-[#4ade80] text-lg font-bold tabular-nums bg-black px-2 py-0.5 border border-[#1e293b]">
            {mm}:{ss}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[11px] text-[#bef264] truncate font-semibold">
              {currentTrack ? `${currentTrack.artist} - ${currentTrack.title}` : 'Нет треков'}
            </div>
            <div className="text-[10px] text-[#64748b] mt-0.5">
              192 kbps · 44 kHz · STEREO {insertedDisc === 'mp3hits' ? '· CD-ROM' : ''}
            </div>
          </div>
        </div>

        {/* Animated spectrum analyzer */}
        <div className="h-10 bg-black border border-[#1e293b] flex items-end gap-0.5 px-1.5 pb-1">
          {bars.map((val, idx) => (
            <div
              key={idx}
              className="flex-1 transition-all duration-150"
              style={{
                height: `${val}%`,
                background:
                  val > 72
                    ? 'linear-gradient(180deg, #ef4444 0%, #facc15 40%, #22c55e 100%)'
                    : 'linear-gradient(180deg, #facc15 0%, #22c55e 100%)',
              }}
            />
          ))}
        </div>
      </div>

      {/* Transport controls + volume */}
      <div className="flex flex-wrap items-center gap-1.5 mb-2">
        <button
          type="button"
          onClick={() => handlePlay((trackIndex - 1 + allTracks.length) % allTracks.length)}
          className="bg-[#334155] hover:bg-[#475569] text-white px-2.5 py-1 text-xs border border-[#64748b]"
          aria-label="Предыдущий трек"
        >
          ⏮
        </button>
        <button
          type="button"
          onClick={() => handlePlay(trackIndex)}
          className="bg-[#15803d] hover:bg-[#16a34a] text-white px-3 py-1 text-xs font-bold border border-[#4ade80]"
          aria-label="Воспроизвести"
        >
          ▶ Play
        </button>
        <button
          type="button"
          onClick={handleStop}
          className="bg-[#334155] hover:bg-[#475569] text-white px-2.5 py-1 text-xs border border-[#64748b]"
          aria-label="Остановить"
        >
          ⏹ Stop
        </button>
        <button
          type="button"
          onClick={() => handlePlay((trackIndex + 1) % allTracks.length)}
          className="bg-[#334155] hover:bg-[#475569] text-white px-2.5 py-1 text-xs border border-[#64748b]"
          aria-label="Следующий трек"
        >
          ⏭
        </button>
        <label className="flex items-center gap-1 ml-auto text-[10px] text-[#cbd5e1]">
          VOL
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              retroAudio.setVolume(v / 100);
            }}
            className="w-16"
          />
        </label>
      </div>

      {/* Playlist */}
      <div className="flex-1 bg-[#0a0d11] border border-[#334155] overflow-y-auto p-1 text-[11px]">
        {allTracks.map((t, idx) => (
          <button
            key={t.id}
            type="button"
            onClick={() => handlePlay(idx)}
            className={`w-full text-left px-1.5 py-1 flex items-center justify-between gap-2 ${
              idx === trackIndex
                ? 'bg-[#1d4ed8] text-white'
                : 'text-[#86efac] hover:bg-[#1e293b]'
            }`}
          >
            <span className="truncate">
              {idx + 1}. {t.artist} — {t.title}
            </span>
            <span className="tabular-nums shrink-0 opacity-80">{t.duration}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
