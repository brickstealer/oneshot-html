import { useState } from 'react';
import type { DiscId, VirtualFile } from '../../types';
import { retroAudio } from '../../utils/retroAudio';

interface MyComputerAppProps {
  files: VirtualFile[];
  insertedDisc: DiscId | null;
  onOpenTextFile: (fileId: string) => void;
  onLaunchApp: (appId: 'winamp' | 'minesweeper' | 'snake' | 'arkanoid') => void;
  onEjectDisc: () => void;
  onRebootToInstallXp: () => void;
}

export function MyComputerApp({
  files,
  insertedDisc,
  onOpenTextFile,
  onLaunchApp,
  onEjectDisc,
  onRebootToInstallXp,
}: MyComputerAppProps) {
  const [view, setView] = useState<'root' | 'C:\\Мои документы' | 'C:\\Windows' | 'D:\\'>('root');
  const [previewBmp, setPreviewBmp] = useState<{ name: string; src: string } | null>(null);

  const discTitle =
    insertedDisc === 'winxp'
      ? 'WINXP_PRO_SP2 (D:)'
      : insertedDisc === 'games2003'
        ? '100_GAMES_2003 (D:)'
        : insertedDisc === 'mp3hits'
          ? 'MP3_HITS_2003 (D:)'
          : 'CD-дисковод (D:) — пусто';

  return (
    <div className="bg-white h-full flex flex-col xp-font text-black text-xs">
      <div className="flex items-center gap-1.5 px-2 py-1.5 bg-[#ece9d8] border-b border-[#aca899]">
        <button
          type="button"
          onClick={() => {
            setView('root');
            setPreviewBmp(null);
            retroAudio.playClick();
          }}
          className="xp-btn px-2 py-0.5"
        >
          ← Мой компьютер
        </button>
        <div className="flex-1 bg-white border border-[#7f9db9] px-2 py-0.5 xp-mono text-[11px] truncate">
          {view === 'root' ? 'Мой компьютер' : view}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {previewBmp ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <strong>{previewBmp.name}</strong>
              <button type="button" onClick={() => setPreviewBmp(null)} className="xp-btn px-2 py-0.5">
                Закрыть просмотр
              </button>
            </div>
            <img
              src={previewBmp.src}
              alt={previewBmp.name}
              className="border border-[#94a3b8] max-w-full"
            />
          </div>
        ) : view === 'root' ? (
          <div className="space-y-4">
            <div>
              <div className="font-bold text-[#003c9d] border-b border-[#cbd5e1] pb-1 mb-2">
                Жёсткие диски и папки
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setView('C:\\Мои документы')}
                  className="flex items-center gap-2 p-2 border border-transparent hover:border-[#93c5fd] hover:bg-[#eff6ff] text-left"
                >
                  <span className="text-2xl" aria-hidden="true">📁</span>
                  <div>
                    <div className="font-semibold">Мои документы</div>
                    <div className="text-[10px] text-[#64748b]">C:\Мои документы</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setView('C:\\Windows')}
                  className="flex items-center gap-2 p-2 border border-transparent hover:border-[#93c5fd] hover:bg-[#eff6ff] text-left"
                >
                  <span className="text-2xl" aria-hidden="true">💾</span>
                  <div>
                    <div className="font-semibold">Локальный диск (C:)</div>
                    <div className="text-[10px] text-[#64748b]">40 ГБ NTFS</div>
                  </div>
                </button>
              </div>
            </div>

            <div>
              <div className="font-bold text-[#003c9d] border-b border-[#cbd5e1] pb-1 mb-2">
                Устройства со съёмными носителями
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setView('D:\\')}
                  className="flex items-center gap-2 p-2 border border-transparent hover:border-[#93c5fd] hover:bg-[#eff6ff] text-left"
                >
                  <span className="text-2xl" aria-hidden="true">💿</span>
                  <div>
                    <div className="font-semibold">{discTitle}</div>
                    <div className="text-[10px] text-[#64748b]">
                      {insertedDisc ? 'Нажмите, чтобы открыть диск' : 'Вставьте CD со стола'}
                    </div>
                  </div>
                </button>
                {insertedDisc && (
                  <button
                    type="button"
                    onClick={onEjectDisc}
                    className="xp-btn px-2.5 py-1 text-xs"
                  >
                    Извлечь диск
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : view === 'D:\\' ? (
          <div>
            {!insertedDisc ? (
              <div className="p-4 text-center text-[#475569] space-y-2">
                <div className="text-2xl">💿</div>
                <div className="font-semibold">Вставьте диск в CD-дисковод (D:)</div>
                <p className="text-[11px]">
                  Вы можете выбрать любой CD на 3D-столе и нажать «Вставить в CD-ROM» (или перетащить его прямо к системному блоку).
                </p>
              </div>
            ) : insertedDisc === 'winxp' ? (
              <div className="space-y-3">
                <div className="bg-[#eff6ff] border border-[#3b82f6] p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#1e3a8a]">Загрузочный диск Windows XP Professional SP2</div>
                    <div className="text-[11px] text-[#334155]">
                      Перезагрузите компьютер с этим диском в приводе, чтобы полностью переустановить Windows XP!
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onRebootToInstallXp}
                    className="xp-btn px-3 py-1 font-bold text-[#003c9d]"
                  >
                    Перезагрузить и переустановить XP
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {['setup.exe (1 240 КБ)', 'I386 (Папка ОС)', 'autorun.inf (1 КБ)', 'README.HTM (18 КБ)'].map((name) => (
                    <div key={name} className="p-2 border border-[#e2e8f0] bg-[#f8fafc] xp-mono text-[11px]">
                      📄 {name}
                    </div>
                  ))}
                </div>
              </div>
            ) : insertedDisc === 'games2003' ? (
              <div className="space-y-2">
                <div className="font-bold text-[#991b1b] mb-2">Сборник «100 Игр — Хиты 2003»</div>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => onLaunchApp('minesweeper')} className="xp-btn p-2 text-left">
                    💣 Запустить Сапёр XP
                  </button>
                  <button type="button" onClick={() => onLaunchApp('snake')} className="xp-btn p-2 text-left">
                    🐍 Запустить Змейку 2003
                  </button>
                  <button type="button" onClick={() => onLaunchApp('arkanoid')} className="xp-btn p-2 text-left">
                    🧱 Запустить Арканоид XP
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="font-bold text-[#0f766e] mb-2">Диск «MP3 Хиты 2003»</div>
                <p className="text-xs text-[#334155] mb-2">
                  Обнаружены дополнительные аудиодорожки 192 kbps! Откройте Winamp, чтобы послушать треки с диска.
                </p>
                <button type="button" onClick={() => onLaunchApp('winamp')} className="xp-btn px-3 py-1 font-bold">
                  ▶ Открыть в Winamp 2.91
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            {files
              .filter((f) => f.folder === view)
              .map((file) => (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => {
                    if (file.type === 'txt') {
                      onOpenTextFile(file.id);
                    } else if (file.type === 'bmp') {
                      setPreviewBmp({ name: file.name, src: file.content });
                    }
                  }}
                  className="w-full flex items-center justify-between px-2 py-1.5 border border-transparent hover:border-[#93c5fd] hover:bg-[#eff6ff] text-left"
                >
                  <span className="flex items-center gap-2">
                    <span aria-hidden="true">
                      {file.type === 'txt' ? '📝' : file.type === 'bmp' ? '🖼️' : '⚙️'}
                    </span>
                    <span className="font-medium">{file.name}</span>
                  </span>
                  <span className="text-[10px] text-[#64748b] tabular-nums">
                    {file.sizeKb} КБ · {file.createdAt}
                  </span>
                </button>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
