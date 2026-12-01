import { useEffect, useRef, useState } from 'react';
import {
  Disc3,
  LogOut,
  Power,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  DialUpStatus,
  DiscId,
  PcSystemState,
  XpAppId,
  XpWallpaperId,
  XpWindowState,
} from '../types';
import { VALID_XP_PRODUCT_KEY, validateProductKey } from './pcStateMachine';
import { MinesweeperApp } from './apps/MinesweeperApp';
import { SnakeApp } from './apps/SnakeApp';
import { ArkanoidApp } from './apps/ArkanoidApp';
import { PaintApp } from './apps/PaintApp';
import { NotepadApp } from './apps/NotepadApp';
import { CalculatorApp } from './apps/CalculatorApp';
import { WinampApp } from './apps/WinampApp';
import { DialUpModal } from './apps/DialUpModal';
import { InternetExplorerApp } from './apps/InternetExplorerApp';
import { MyComputerApp } from './apps/MyComputerApp';
import { CmdApp } from './apps/CmdApp';
import { retroAudio } from '../utils/retroAudio';

interface WindowsXPMonitorProps {
  pcState: PcSystemState;
  windows: XpWindowState[];
  speakersOn: boolean;
  onExitMonitor: () => void;
  onToggleSpeakers: () => void;
  onPressPower: () => void;
  onPressReset: () => void;
  onToggleMonitorPower: () => void;
  onInsertDisc: (discId: DiscId) => void;
  onEjectDisc: () => void;
  onBiosComplete: () => void;
  onBootFromCd: () => void;
  onSkipCdBoot: () => void;
  onSetupStartFormat: () => void;
  onSetupFormatDone: () => void;
  onSetupCopyDone: () => void;
  onSetupGuiInstallDone: () => void;
  onSetupCompleteOobe: (userName: string, computerName: string) => void;
  onBootComplete: () => void;
  onLoginUser: () => void;
  onShutdownRequest: (restart: boolean) => void;
  onShutdownComplete: (restart: boolean) => void;
  onFormatC: () => void;
  onSetWallpaper: (wp: XpWallpaperId) => void;
  onSetDialUp: (status: DialUpStatus, speedKbps?: number) => void;
  onSaveFile: (name: string, content: string, type: 'txt' | 'bmp') => void;
  onAddGuestbookPost: (author: string, text: string) => void;
  onAddTrack: (title: string, artist: string, seed: number) => void;
  onHighScore: (game: 'snake' | 'arkanoid' | 'minesweeper', value: number) => void;
  onOpenApp: (appId: XpAppId, payload?: Record<string, string>) => void;
  onFocusWindow: (id: string) => void;
  onCloseWindow: (id: string) => void;
  onToggleMinWindow: (id: string) => void;
  onToggleMaxWindow: (id: string) => void;
  onMoveWindow: (id: string, x: number, y: number) => void;
}

const DESKTOP_ICONS: { appId: XpAppId; label: string; icon: string }[] = [
  { appId: 'my_computer', label: 'Мой компьютер', icon: '💻' },
  { appId: 'ie6', label: 'Internet Explorer', icon: '🌐' },
  { appId: 'dialup', label: 'Модем 56k', icon: '📞' },
  { appId: 'minesweeper', label: 'Сапёр', icon: '💣' },
  { appId: 'snake', label: 'Змейка 2003', icon: '🐍' },
  { appId: 'arkanoid', label: 'Арканоид XP', icon: '🧱' },
  { appId: 'paint', label: 'Paint', icon: '🎨' },
  { appId: 'notepad', label: 'Блокнот', icon: '📝' },
  { appId: 'calculator', label: 'Калькулятор', icon: '🧮' },
  { appId: 'winamp', label: 'Winamp 2.91', icon: '🎵' },
  { appId: 'cmd', label: 'cmd.exe', icon: '⬛' },
];

const COPY_FILES = [
  'ntoskrnl.exe',
  'hal.dll',
  'explorer.exe',
  'luna.msstyles',
  'winmine.exe',
  'mspaint.exe',
  'iexplore.exe',
  'modem56k.sys',
  'bliss.bmp',
];

const XP_SETUP_SLIDES = [
  {
    title: 'Удобно устройтесь и откиньтесь на спинку кресла',
    body: 'Удобно устройтесь и откиньтесь на спинку кресла, пока Windows XP устанавливается на ваш компьютер. Сейчас программа установки автоматически настроит оборудование и системные файлы.',
    task: 'Установка устройств (CRT-монитор, звук, модем USR 56K)...',
    etaMin: 39,
  },
  {
    title: 'Захватывающий новый внешний вид',
    body: 'Windows XP Professional имеет простой и понятный интерфейс, в котором легко находить нужные программы, игры и документы. Обновлённое меню «Пуск» всегда под рукой.',
    task: 'Установка сетевых компонентов и удалённого доступа 56k...',
    etaMin: 23,
  },
  {
    title: 'Ещё быстрее, надёжнее и удобнее',
    body: 'Повышенная стабильность системы, встроенный Internet Explorer 6, Сапёр, Paint, Winamp и всё необходимое для ламповых вечеров за компьютером.',
    task: 'Регистрация компонентов и сохранение параметров...',
    etaMin: 7,
  },
];

export function WindowsXPMonitor(props: WindowsXPMonitorProps) {
  const { pcState, windows } = props;
  const [startOpen, setStartOpen] = useState(false);
  const [shutdownDialog, setShutdownDialog] = useState(false);
  const [pendingRestart, setPendingRestart] = useState(false);
  const [degaussing, setDegaussing] = useState(false);
  const [discMenuOpen, setDiscMenuOpen] = useState(false);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }),
  );

  // Setup progress bars & OOBE form state
  const [progress, setProgress] = useState(0);
  const [cdCountdown, setCdCountdown] = useState(5);
  const [oobeUser, setOobeUser] = useState(pcState.userName || 'Пользователь');
  const [oobeComp, setOobeComp] = useState('HOME-XP-2003');
  const [oobeKey, setOobeKey] = useState('');
  const [oobeError, setOobeError] = useState('');

  const desktopRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);
  const callbacksRef = useRef(props);

  useEffect(() => {
    callbacksRef.current = props;
  });

  // Update taskbar clock
  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }));
    }, 5000);
    return () => window.clearInterval(id);
  }, []);

  // Automatic progression timers for BIOS, CD prompt, Setup Format, Setup Copy, GUI Install, Boot, Shutdown
  useEffect(() => {
    if (pcState.phase === 'bios') {
      retroAudio.playBiosBeep();
      const id = window.setTimeout(() => callbacksRef.current.onBiosComplete(), 1700);
      return () => window.clearTimeout(id);
    }

    if (pcState.phase === 'boot_cd_prompt') {
      let remaining = 5;
      setCdCountdown(remaining);
      if (pcState.insertedDisc !== 'winxp') return;
      const tickId = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          window.clearInterval(tickId);
          setCdCountdown(0);
          callbacksRef.current.onSkipCdBoot();
          return;
        }
        setCdCountdown(remaining);
      }, 1000);
      return () => window.clearInterval(tickId);
    }

    if (pcState.phase === 'setup_tui_format') {
      let current = 0;
      setProgress(0);
      const id = window.setInterval(() => {
        current = Math.min(100, current + 10);
        setProgress(current);
        if (current >= 100) {
          window.clearInterval(id);
          callbacksRef.current.onSetupFormatDone();
        }
      }, 170);
      return () => window.clearInterval(id);
    }

    if (pcState.phase === 'setup_tui_copy') {
      let current = 0;
      setProgress(0);
      const id = window.setInterval(() => {
        current = Math.min(100, current + 8);
        setProgress(current);
        if (current >= 100) {
          window.clearInterval(id);
          callbacksRef.current.onSetupCopyDone();
        }
      }, 160);
      return () => window.clearInterval(id);
    }

    if (pcState.phase === 'setup_gui_install') {
      let current = 0;
      setProgress(0);
      const id = window.setInterval(() => {
        current = Math.min(100, current + 2);
        setProgress(current);
        if (current >= 100) {
          window.clearInterval(id);
          callbacksRef.current.onSetupGuiInstallDone();
        }
      }, 210);
      return () => window.clearInterval(id);
    }

    if (pcState.phase === 'booting') {
      const id = window.setTimeout(() => callbacksRef.current.onBootComplete(), 2100);
      return () => window.clearTimeout(id);
    }

    if (pcState.phase === 'shutting_down') {
      retroAudio.playXpShutdown();
      const id = window.setTimeout(() => callbacksRef.current.onShutdownComplete(pendingRestart), 1500);
      return () => window.clearTimeout(id);
    }
  }, [pcState.phase, pcState.insertedDisc, pendingRestart]);

  // Keyboard listener for BIOS Boot-from-CD & Setup TUI Enter
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pcState.phase === 'boot_cd_prompt' && pcState.insertedDisc === 'winxp') {
        e.preventDefault();
        props.onBootFromCd();
      } else if (pcState.phase === 'setup_tui_welcome' && e.key === 'Enter') {
        e.preventDefault();
        props.onSetupStartFormat();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pcState.phase, pcState.insertedDisc, props]);

  // Window drag handling
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!dragRef.current || !desktopRef.current) return;
      const rect = desktopRef.current.getBoundingClientRect();
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      const nx = Math.max(0, Math.min(rect.width - 180, dragRef.current.origX + dx));
      const ny = Math.max(0, Math.min(rect.height - 90, dragRef.current.origY + dy));
      props.onMoveWindow(dragRef.current.id, nx, ny);
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [props]);

  const handleDegauss = () => {
    retroAudio.playDegauss();
    setDegaussing(true);
    window.setTimeout(() => setDegaussing(false), 980);
  };

  const handleOobeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!oobeUser.trim()) {
      setOobeError('Введите имя пользователя.');
      retroAudio.playXpError();
      return;
    }
    if (!validateProductKey(oobeKey)) {
      setOobeError('Неверный формат ключа продукта (нужно 5 групп по 5 символов). Подсмотрите ключ в блокноте!');
      retroAudio.playXpError();
      return;
    }
    setOobeError('');
    retroAudio.playClick();
    props.onSetupCompleteOobe(oobeUser, oobeComp);
  };

  const triggerRestart = () => {
    setShutdownDialog(false);
    setStartOpen(false);
    setPendingRestart(true);
    props.onShutdownRequest(true);
  };

  const triggerPowerOff = () => {
    setShutdownDialog(false);
    setStartOpen(false);
    setPendingRestart(false);
    props.onShutdownRequest(false);
  };

  const activeTopZ = windows.reduce((m, w) => (w.minimized ? m : Math.max(m, w.zIndex)), 0);
  const setupSlideIdx = progress < 40 ? 0 : progress < 74 ? 1 : 2;
  const activeSetupSlide = XP_SETUP_SLIDES[setupSlideIdx];
  const setupApproxMin = Math.max(1, Math.round(39 - (progress / 100) * 37));

  const renderWallpaperBackground = () => {
    if (pcState.wallpaper === 'autumn') {
      return 'linear-gradient(180deg, #b45309 0%, #d97706 45%, #7c2d12 100%)';
    }
    if (pcState.wallpaper === 'space_2003') {
      return 'radial-gradient(circle at 65% 35%, #3730a3 0%, #1e1b4b 42%, #070b1a 100%)';
    }
    if (pcState.wallpaper === 'classic_teal') {
      return '#008080';
    }
    const blissSvg = encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 750' preserveAspectRatio='none'>
        <defs>
          <linearGradient id='sky' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stop-color='#1958c7'/>
            <stop offset='52%' stop-color='#4e95e6'/>
            <stop offset='88%' stop-color='#b5d8fa'/>
            <stop offset='100%' stop-color='#e4f1fd'/>
          </linearGradient>
          <linearGradient id='hillBack' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stop-color='#4a9f27'/>
            <stop offset='100%' stop-color='#2f6e18'/>
          </linearGradient>
          <linearGradient id='hillFront' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stop-color='#82cf3d'/>
            <stop offset='45%' stop-color='#58ac27'/>
            <stop offset='100%' stop-color='#357a17'/>
          </linearGradient>
        </defs>
        <rect width='1200' height='750' fill='url(#sky)'/>
        <g fill='#ffffff' opacity='0.78'>
          <ellipse cx='260' cy='140' rx='170' ry='42'/>
          <ellipse cx='340' cy='125' rx='120' ry='38'/>
          <ellipse cx='820' cy='175' rx='210' ry='48'/>
          <ellipse cx='930' cy='158' rx='135' ry='38'/>
          <ellipse cx='610' cy='250' rx='140' ry='26' opacity='0.45'/>
        </g>
        <path d='M0,455 Q310,330 640,425 T1200,390 L1200,750 L0,750 Z' fill='url(#hillBack)'/>
        <path d='M0,520 Q420,395 860,510 T1200,485 L1200,750 L0,750 Z' fill='url(#hillFront)'/>
      </svg>`,
    );
    return `url("data:image/svg+xml,${blissSvg}") center/cover no-repeat`;
  };

  const renderAppContent = (win: XpWindowState) => {
    switch (win.appId) {
      case 'minesweeper':
        return <MinesweeperApp onWinTime={(sec) => props.onHighScore('minesweeper', sec)} />;
      case 'snake':
        return (
          <SnakeApp
            bestScore={pcState.highScores.snake}
            onHighScore={(s) => props.onHighScore('snake', s)}
          />
        );
      case 'arkanoid':
        return (
          <ArkanoidApp
            bestScore={pcState.highScores.arkanoid}
            onHighScore={(s) => props.onHighScore('arkanoid', s)}
          />
        );
      case 'paint':
        return (
          <PaintApp
            onSaveDrawing={(name, dataUrl) => props.onSaveFile(name, dataUrl, 'bmp')}
          />
        );
      case 'notepad':
        return (
          <NotepadApp
            files={pcState.files}
            initialFileId={win.payload?.fileId}
            onSaveFile={(name, content) => props.onSaveFile(name, content, 'txt')}
          />
        );
      case 'calculator':
        return <CalculatorApp />;
      case 'winamp':
        return (
          <WinampApp
            tracks={pcState.downloadedTracks}
            insertedDisc={pcState.insertedDisc}
          />
        );
      case 'dialup':
        return (
          <DialUpModal
            status={pcState.dialUpStatus}
            speedKbps={pcState.dialUpSpeedKbps}
            onStatusChange={props.onSetDialUp}
            onOpenBrowser={() => props.onOpenApp('ie6')}
          />
        );
      case 'ie6':
        return (
          <InternetExplorerApp
            dialUpStatus={pcState.dialUpStatus}
            speedKbps={pcState.dialUpSpeedKbps}
            userName={pcState.userName}
            guestbookPosts={pcState.guestbookPosts}
            onOpenDialUp={() => props.onOpenApp('dialup')}
            onAddGuestbookPost={props.onAddGuestbookPost}
            onApplyWallpaper={props.onSetWallpaper}
            onDownloadTrack={props.onAddTrack}
          />
        );
      case 'my_computer':
        return (
          <MyComputerApp
            files={pcState.files}
            insertedDisc={pcState.insertedDisc}
            onOpenTextFile={(fileId) => props.onOpenApp('notepad', { fileId })}
            onLaunchApp={(appId) => props.onOpenApp(appId)}
            onEjectDisc={props.onEjectDisc}
            onRebootToInstallXp={triggerRestart}
          />
        );
      case 'cmd':
        return (
          <CmdApp
            computerName={pcState.computerName}
            userName={pcState.userName}
            dialUpStatus={pcState.dialUpStatus}
            files={pcState.files}
            onRestartPc={triggerRestart}
            onFormatC={props.onFormatC}
          />
        );
    }
  };

  return (
    <div
      data-testid="xp-monitor-overlay"
      className="fixed inset-0 z-30 bg-[#14100d]/95 flex flex-col items-center justify-center p-1.5 sm:p-4"
    >
      {/* Vintage 17" Beige CRT Monitor Shell */}
      <div className="w-full max-w-[1060px] h-full max-h-[820px] flex flex-col rounded-2xl bg-gradient-to-b from-[#ded6c3] via-[#cfc6b1] to-[#b8ae97] p-2 sm:p-4 shadow-2xl border-2 border-[#ede6d6]">
        {/* Inner sunken CRT bezel */}
        <div
          className={`relative flex-1 rounded-xl overflow-hidden bg-[#0a0c0f] border-[5px] sm:border-[8px] border-[#302e2a] shadow-inner ${
            degaussing ? 'animate-degauss' : ''
          }`}
        >
          {/* SCREEN STATES */}
          {!pcState.monitorPower || pcState.phase === 'off' ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-[#0d1014] text-[#94a3b8] p-6 text-center gap-3">
              {pcState.monitorPower && pcState.phase === 'off' ? (
                <>
                  <div className="border-2 border-[#38bdf8] px-5 py-3 text-[#38bdf8] xp-mono text-sm font-bold tracking-widest">
                    NO SIGNAL · CHECK PC POWER
                  </div>
                  <p className="text-xs text-[#cbd5e1] max-w-xs">
                    Системный блок выключен. Нажмите кнопку питания компьютера, чтобы запустить BIOS и Windows XP.
                  </p>
                  <button
                    type="button"
                    onClick={props.onPressPower}
                    className="px-4 py-2 rounded-lg bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold"
                  >
                    Включить системный блок
                  </button>
                </>
              ) : (
                <>
                  <div className="text-xs text-[#64748b] xp-mono">ЭКРАН МОНИТОРА ВЫКЛЮЧЕН</div>
                  <button
                    type="button"
                    onClick={props.onToggleMonitorPower}
                    className="px-4 py-2 rounded-lg bg-[#334155] hover:bg-[#475569] text-white text-xs font-semibold"
                  >
                    Включить монитор
                  </button>
                </>
              )}
            </div>
          ) : pcState.phase === 'bios' ? (
            <div className="w-full h-full bg-black text-[#e4e4e7] p-4 sm:p-6 xp-mono text-xs sm:text-sm space-y-2">
              <div className="flex items-center justify-between border-b border-[#3f3f46] pb-2">
                <div>
                  <div className="font-bold text-white">Award Modular BIOS v6.00PG</div>
                  <div className="text-[#a1a1aa]">Copyright (C) 1984-2003, Award Software, Inc.</div>
                </div>
                <div className="text-[#facc15] font-bold text-right">Energy Star</div>
              </div>
              <div className="pt-2 space-y-1">
                <div>Main Processor : Intel(R) Pentium(R) 4 CPU 2.40GHz</div>
                <div>Memory Testing : 524288K OK</div>
                <div className="pt-2">Detecting IDE drives ...</div>
                <div className="pl-4">Primary Master   : MAXTOR 6E040L0 (40.0 GB)</div>
                <div className="pl-4">
                  Secondary Master : SONY CD-RW CRX225E [{pcState.insertedDisc ? pcState.insertedDisc.toUpperCase() : 'NO DISC'}]
                </div>
                <div className="pl-4">External COM1    : USRobotics 56K FaxModem</div>
              </div>
              <div className="pt-6 text-[#a1a1aa]">Checking NVRAM.. Booting...</div>
            </div>
          ) : pcState.phase === 'boot_cd_prompt' ? (
            <div className="w-full h-full bg-black text-[#e4e4e7] p-4 sm:p-6 xp-mono text-xs sm:text-sm flex flex-col justify-between">
              <div className="space-y-3">
                <div>Verifying DMI Pool Data ...........</div>
                <div>Boot from ATAPI CD-ROM :</div>
                {pcState.insertedDisc === 'winxp' ? (
                  <div className="space-y-4 pt-2">
                    <div className="text-[#fef08a] font-bold text-sm sm:text-base">
                      Press any key to boot from CD..... ({cdCountdown})
                    </div>
                    <p className="text-[#a1a1aa] text-xs">
                      Обнаружен загрузочный диск Windows XP Professional SP2! Нажмите любую клавишу или кнопку ниже, чтобы начать переустановку ОС.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={props.onBootFromCd}
                        className="px-4 py-2 bg-[#1d4ed8] hover:bg-[#2563eb] text-white font-bold text-xs rounded"
                      >
                        Загрузиться с CD (Установить Windows XP)
                      </button>
                      {pcState.osInstalled && (
                        <button
                          type="button"
                          onClick={props.onSkipCdBoot}
                          className="px-4 py-2 bg-[#27272a] hover:bg-[#3f3f46] text-[#e4e4e7] text-xs rounded"
                        >
                          Пропустить и загрузить с HDD
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 pt-2">
                    <div className="text-[#f87171] font-bold">
                      DISK BOOT FAILURE, INSERT SYSTEM DISK AND PRESS ENTER
                    </div>
                    <p className="text-[#a1a1aa] text-xs">
                      Операционная система на диске C: отсутствует. Вставьте загрузочный диск Windows XP Pro SP2 в CD-ROM и перезагрузите ПК.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          props.onInsertDisc('winxp');
                          props.onPressReset();
                        }}
                        className="px-4 py-2 bg-[#1d4ed8] hover:bg-[#2563eb] text-white font-bold text-xs rounded"
                      >
                        Вставить диск Windows XP и перезагрузить
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : pcState.phase === 'setup_tui_welcome' ||
            pcState.phase === 'setup_tui_format' ||
            pcState.phase === 'setup_tui_copy' ? (
            <div className="w-full h-full bg-[#0000aa] text-[#e5e7eb] xp-mono text-xs sm:text-sm flex flex-col justify-between p-4 sm:p-6">
              <div>
                <div className="font-bold text-white border-b-2 border-[#d4d4d8] pb-1.5 mb-4">
                  Установка Windows XP Professional SP2
                </div>

                {pcState.phase === 'setup_tui_welcome' && (
                  <div className="space-y-3 max-w-xl">
                    <div className="text-white font-bold text-sm sm:text-base">
                      Вас приветствует программа установки!
                    </div>
                    <p>
                      Эта часть программы установки подготавливает Microsoft(R) Windows(R) XP к работе на этом компьютере.
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5 text-[#fef08a]">
                      <li>Чтобы приступить к чистой установке Windows XP на раздел C: (NTFS), нажмите ВВОД (ENTER).</li>
                      <li>Все старые файлы на диске C:\ будут удалены и заменены чистой системой.</li>
                    </ul>
                    <div className="pt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={props.onSetupStartFormat}
                        className="px-4 py-2 bg-[#e5e7eb] text-[#0000aa] font-bold hover:bg-white"
                      >
                        ENTER — Форматировать C: и установить Windows XP
                      </button>
                      <button
                        type="button"
                        onClick={props.onPressReset}
                        className="px-3 py-2 border border-white text-white hover:bg-white/10"
                      >
                        F3 — Отмена / Перезагрузка
                      </button>
                    </div>
                  </div>
                )}

                {pcState.phase === 'setup_tui_format' && (
                  <div className="space-y-4 max-w-lg mx-auto pt-6">
                    <div className="text-center text-white font-bold">
                      Подождите, пока программа установки форматирует раздел...
                    </div>
                    <div className="border-2 border-white p-4 space-y-2">
                      <div>Раздел C: [NTFS] — 40958 МБ на диске 0</div>
                      <div className="text-center font-bold tabular-nums">{progress}%</div>
                      <div className="w-full h-5 border border-white p-0.5">
                        <div className="h-full bg-[#facc15] transition-all duration-150" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  </div>
                )}

                {pcState.phase === 'setup_tui_copy' && (
                  <div className="space-y-4 max-w-lg mx-auto pt-6">
                    <div className="text-center text-white font-bold">
                      Копирование системных файлов Windows XP...
                    </div>
                    <div className="border-2 border-white p-4 space-y-2">
                      <div>
                        Копируется: {COPY_FILES[Math.min(COPY_FILES.length - 1, Math.floor((progress / 100) * COPY_FILES.length))]}
                      </div>
                      <div className="text-center font-bold tabular-nums">{progress}%</div>
                      <div className="w-full h-5 border border-white p-0.5">
                        <div className="h-full bg-[#facc15] transition-all duration-150" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-[#d4d4d8] text-[#111] px-3 py-1 text-xs font-bold -mx-4 -mb-4 sm:-mx-6 sm:-mb-6">
                ENTER=Продолжить   F3=Выход   CD-ROM: WINXP_PRO_SP2
              </div>
            </div>
          ) : pcState.phase === 'setup_gui_install' || pcState.phase === 'setup_gui_oobe' ? (
            <div className="w-full h-full bg-gradient-to-b from-[#0b3388] via-[#2c62c9] to-[#0b3388] text-white xp-font flex flex-col">
              <div className="px-4 py-3 border-b border-white/25 flex items-center justify-between gap-2">
                <div className="font-bold text-base sm:text-lg">Установка Windows XP Professional</div>
                <div className="text-xs text-[#bfdbfe] tabular-nums">
                  {pcState.phase === 'setup_gui_install'
                    ? `Осталось приблизительно: ${setupApproxMin} мин.`
                    : 'Почти готово'}
                </div>
              </div>

              <div className="flex-1 grid sm:grid-cols-[220px_1fr] overflow-y-auto">
                <div className="hidden sm:flex flex-col justify-between p-4 border-r border-white/20 text-xs bg-[#0a2d7a]/45">
                  <div className="space-y-2.5">
                    <div className="text-[#86efac]">✓ Сбор сведений</div>
                    <div className="text-[#86efac]">✓ Динамическое обновление</div>
                    <div className="text-[#86efac]">✓ Подготовка к установке</div>
                    <div className={pcState.phase === 'setup_gui_install' ? 'text-[#fef08a] font-bold' : 'text-[#86efac]'}>
                      {pcState.phase === 'setup_gui_install' ? '▶ Установка Windows' : '✓ Установка Windows'}
                    </div>
                    <div className={pcState.phase === 'setup_gui_oobe' ? 'text-[#fef08a] font-bold' : 'text-white/60'}>
                      {pcState.phase === 'setup_gui_oobe' ? '▶ Завершение установки' : '• Завершение установки'}
                    </div>
                  </div>

                  {pcState.phase === 'setup_gui_install' && (
                    <div className="pt-4 border-t border-white/15 space-y-1.5 text-[11px] text-[#dbeafe]">
                      <div>Установка будет завершена приблизительно через:</div>
                      <div className="text-sm font-bold text-[#fef08a] tabular-nums">
                        {setupApproxMin} мин.
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 sm:p-6 flex items-center justify-center">
                  {pcState.phase === 'setup_gui_install' ? (
                    <div className="max-w-lg w-full space-y-4">
                      <div className="text-xs uppercase tracking-wider text-[#fde68a] font-semibold">
                        Слайд {setupSlideIdx + 1} из {XP_SETUP_SLIDES.length}
                      </div>
                      <h2 className="text-xl sm:text-2xl font-bold leading-snug text-white drop-shadow-sm">
                        {activeSetupSlide.title}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#e0ecff] leading-relaxed">
                        {activeSetupSlide.body}
                      </p>
                      <div className="bg-black/25 p-3.5 rounded border border-white/20 space-y-2">
                        <div className="flex justify-between gap-2 text-xs">
                          <span>{activeSetupSlide.task}</span>
                          <span className="tabular-nums font-bold shrink-0">{progress}%</span>
                        </div>
                        <div className="w-full h-3.5 bg-white/20 rounded-sm overflow-hidden p-0.5">
                          <div
                            className="h-full bg-[#4ade80] transition-all duration-200"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={props.onSetupGuiInstallDone}
                          className="text-[11px] text-[#bfdbfe] hover:text-white underline"
                        >
                          Перейти к вводу ключа →
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleOobeSubmit}
                      className="bg-[#ece9d8] text-black p-4 rounded border-2 border-[#0055e5] w-full max-w-md space-y-3 shadow-xl"
                    >
                      <div className="font-bold text-sm text-[#003c9d] border-b border-[#c5c2b4] pb-1.5">
                        Завершение установки Windows XP
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="oobe-user" className="block text-xs font-semibold">
                          Ваше имя (учётная запись):
                        </label>
                        <input
                          id="oobe-user"
                          type="text"
                          value={oobeUser}
                          onChange={(e) => setOobeUser(e.target.value)}
                          className="w-full bg-white border border-[#7f9db9] px-2 py-1 text-xs"
                          placeholder="Например: Алексей"
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="oobe-comp" className="block text-xs font-semibold">
                          Имя компьютера:
                        </label>
                        <input
                          id="oobe-comp"
                          type="text"
                          value={oobeComp}
                          onChange={(e) => setOobeComp(e.target.value)}
                          className="w-full bg-white border border-[#7f9db9] px-2 py-1 text-xs xp-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label htmlFor="oobe-key" className="text-xs font-semibold">
                            Ключ продукта (25 символов):
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setOobeKey(VALID_XP_PRODUCT_KEY);
                              setOobeError('');
                              retroAudio.playClick();
                            }}
                            className="text-[11px] text-[#0055e5] underline font-semibold"
                          >
                            Подсмотреть в блокноте на столе
                          </button>
                        </div>
                        <input
                          id="oobe-key"
                          type="text"
                          value={oobeKey}
                          onChange={(e) => setOobeKey(e.target.value.toUpperCase())}
                          placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"
                          className="w-full bg-white border border-[#7f9db9] px-2 py-1 text-xs xp-mono"
                        />
                      </div>
                      {oobeError && (
                        <div className="text-[11px] text-[#b91c1c] bg-[#fee2e2] border border-[#f87171] px-2 py-1">
                          {oobeError}
                        </div>
                      )}
                      <div className="flex justify-end pt-1">
                        <button type="submit" className="xp-btn px-4 py-1.5 text-xs font-bold text-[#003c9d]">
                          Далее → Запустить Windows XP
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </div>
          ) : pcState.phase === 'booting' || pcState.phase === 'shutting_down' ? (
            <div className="w-full h-full bg-black text-white flex flex-col items-center justify-center gap-6 p-6 xp-font">
              <div className="flex items-center gap-3">
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="w-7 h-7 bg-[#f25022] rounded-sm" />
                  <div className="w-7 h-7 bg-[#7fba00] rounded-sm" />
                  <div className="w-7 h-7 bg-[#00a4ef] rounded-sm" />
                  <div className="w-7 h-7 bg-[#ffb900] rounded-sm" />
                </div>
                <div>
                  <div className="text-xs tracking-wider text-[#cbd5e1]">Microsoft</div>
                  <div className="text-3xl font-bold leading-none">
                    Windows<span className="text-[#f97316] align-super text-sm ml-0.5">XP</span>
                  </div>
                  <div className="text-xs text-[#94a3b8]">Professional</div>
                </div>
              </div>

              <div className="w-48 h-4 border border-[#64748b] rounded-sm p-0.5 overflow-hidden bg-[#0a0a0a]">
                <div className="flex gap-1 h-full w-14 bg-[#3b82f6] animate-[pulse_1s_ease-in-out_infinite] mx-auto rounded-[1px]" />
              </div>

              <div className="text-xs text-[#94a3b8]">
                {pcState.phase === 'shutting_down'
                  ? 'Завершение работы Windows XP...'
                  : 'Загрузка операционной системы...'}
              </div>
            </div>
          ) : pcState.phase === 'login' ? (
            <div className="w-full h-full bg-[#5a7edc] flex flex-col justify-between xp-font text-white">
              <div className="h-14 bg-[#00309c] border-b-2 border-[#f97316]/60 px-5 flex items-center justify-between">
                <span className="text-sm font-bold">Windows XP Professional</span>
                <span className="text-xs text-[#bfdbfe]">{pcState.computerName}</span>
              </div>

              <div className="flex-1 flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-12 p-6">
                <div className="text-center sm:text-right">
                  <div className="text-3xl font-bold italic">Приветствие</div>
                  <div className="text-xs text-[#dbeafe] mt-1">
                    Нажмите на значок пользователя для входа
                  </div>
                </div>
                <div className="hidden sm:block w-px h-36 bg-white/30" />
                <button
                  type="button"
                  onClick={() => {
                    retroAudio.playXpStartup();
                    props.onLoginUser();
                  }}
                  className="flex items-center gap-3.5 bg-[#00309c]/65 hover:bg-[#00309c]/90 border-2 border-white/60 rounded-xl px-4 py-3 text-left transition-colors min-w-[210px]"
                >
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#f59e0b] to-[#ea580c] border-2 border-white flex items-center justify-center text-2xl">
                    🧑
                  </div>
                  <div>
                    <div className="font-bold text-base">{pcState.userName}</div>
                    <div className="text-xs text-[#bfdbfe]">Администратор</div>
                  </div>
                </button>
              </div>

              <div className="h-12 bg-[#00309c] border-t border-white/20 px-5 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={triggerPowerOff}
                  className="flex items-center gap-1.5 hover:underline"
                >
                  <Power className="w-4 h-4 text-[#f87171]" />
                  Выключить компьютер
                </button>
                <span className="text-[#bfdbfe] hidden sm:inline">
                  Переустановок ОС: {pcState.installCount}
                </span>
              </div>
            </div>
          ) : (
            /* === WINDOWS XP DESKTOP === */
            <div
              ref={desktopRef}
              className="w-full h-full relative flex flex-col overflow-hidden xp-font select-none"
              style={{ background: renderWallpaperBackground() }}
              onClick={() => {
                if (startOpen) setStartOpen(false);
              }}
            >
              {/* Desktop Icons Area */}
              <div className="flex-1 relative overflow-hidden">
                <div className="p-2.5 grid grid-flow-col grid-rows-6 auto-cols-[84px] gap-y-1.5 gap-x-2 w-fit max-h-full">
                  {DESKTOP_ICONS.map((item) => (
                    <button
                      key={item.appId}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        retroAudio.playClick();
                        props.onOpenApp(item.appId);
                      }}
                      className="flex flex-col items-center justify-start p-1 rounded hover:bg-[#0b61ff]/45 focus:bg-[#0b61ff]/60 text-white text-center group"
                    >
                      <span className="text-2xl leading-none drop-shadow mb-1" aria-hidden="true">
                        {item.icon}
                      </span>
                      <span className="text-[11px] leading-tight font-medium drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] line-clamp-2">
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Open XP Windows */}
                {windows
                  .filter((w) => !w.minimized)
                  .map((win) => {
                    const isActive = win.zIndex === activeTopZ;
                    return (
                      <div
                        key={win.id}
                        role="dialog"
                        aria-label={win.title}
                        onPointerDown={() => props.onFocusWindow(win.id)}
                        style={
                          win.maximized
                            ? {
                                left: 0,
                                top: 0,
                                width: '100%',
                                height: '100%',
                                zIndex: win.zIndex,
                              }
                            : {
                                left: `min(${win.x}px, calc(100% - 290px))`,
                                top: `min(${win.y}px, calc(100% - 220px))`,
                                width: `min(${win.w}px, 100%)`,
                                height: `min(${win.h}px, 100%)`,
                                zIndex: win.zIndex,
                              }
                        }
                        className="absolute flex flex-col rounded-t-lg overflow-hidden border-[3px] border-[#0055e5] bg-[#ece9d8] shadow-2xl max-sm:!left-0 max-sm:!top-0 max-sm:!w-full max-sm:!h-full"
                      >
                        {/* Luna Titlebar */}
                        <div
                          onPointerDown={(e) => {
                            if (win.maximized || (e.target as HTMLElement).closest('button')) return;
                            props.onFocusWindow(win.id);
                            dragRef.current = {
                              id: win.id,
                              startX: e.clientX,
                              startY: e.clientY,
                              origX: win.x,
                              origY: win.y,
                            };
                          }}
                          className={`h-7 px-2 flex items-center justify-between gap-2 text-white cursor-move shrink-0 ${
                            isActive ? 'xp-titlebar-active' : 'xp-titlebar-inactive'
                          }`}
                        >
                          <span className="text-xs font-bold truncate drop-shadow-sm">
                            {win.title}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Свернуть ${win.title}`}
                              onClick={() => props.onToggleMinWindow(win.id)}
                              className="w-5 h-5 rounded-sm bg-[#245edb] hover:bg-[#3b82f6] border border-white/70 text-[11px] font-bold leading-none flex items-center justify-center"
                            >
                              _
                            </button>
                            <button
                              type="button"
                              aria-label={`Развернуть ${win.title}`}
                              onClick={() => props.onToggleMaxWindow(win.id)}
                              className="hidden sm:flex w-5 h-5 rounded-sm bg-[#245edb] hover:bg-[#3b82f6] border border-white/70 text-[10px] font-bold leading-none items-center justify-center"
                            >
                              □
                            </button>
                            <button
                              type="button"
                              aria-label={`Закрыть ${win.title}`}
                              onClick={() => props.onCloseWindow(win.id)}
                              className="w-5 h-5 rounded-sm bg-[#e04f38] hover:bg-[#ef4444] border border-white/80 text-xs font-bold leading-none flex items-center justify-center"
                            >
                              ×
                            </button>
                          </div>
                        </div>

                        {/* Window Body */}
                        <div className="flex-1 min-h-0 overflow-hidden">{renderAppContent(win)}</div>
                      </div>
                    );
                  })}

                {/* Start Menu Popup */}
                {startOpen && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute bottom-0 left-0 z-[999] w-[290px] sm:w-[340px] rounded-t-lg overflow-hidden border-2 border-[#0055e5] shadow-2xl bg-white text-black"
                  >
                    <div className="xp-titlebar-active px-3 py-2.5 flex items-center gap-2.5 text-white">
                      <div className="w-9 h-9 rounded bg-gradient-to-br from-[#f59e0b] to-[#ea580c] border-2 border-white flex items-center justify-center text-lg">
                        🧑
                      </div>
                      <div className="font-bold text-sm truncate">{pcState.userName}</div>
                    </div>

                    <div className="grid grid-cols-2 border-t border-[#f97316]">
                      <div className="bg-white p-1.5 space-y-0.5 border-r border-[#9db9eb]">
                        {(
                          [
                            ['ie6', '🌐 Internet Explorer'],
                            ['dialup', '📞 Модем 56k'],
                            ['minesweeper', '💣 Сапёр'],
                            ['snake', '🐍 Змейка 2003'],
                            ['arkanoid', '🧱 Арканоид XP'],
                            ['winamp', '🎵 Winamp 2.91'],
                            ['paint', '🎨 Paint'],
                            ['notepad', '📝 Блокнот'],
                          ] as [XpAppId, string][]
                        ).map(([appId, label]) => (
                          <button
                            key={appId}
                            type="button"
                            onClick={() => {
                              setStartOpen(false);
                              props.onOpenApp(appId);
                            }}
                            className="w-full text-left px-2 py-1.5 text-xs hover:bg-[#2f71cd] hover:text-white rounded-sm truncate"
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <div className="bg-[#d3e5fa] p-1.5 space-y-1 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setStartOpen(false);
                            props.onOpenApp('my_computer');
                          }}
                          className="w-full text-left px-2 py-1.5 font-semibold text-[#0a246a] hover:bg-[#2f71cd] hover:text-white rounded-sm"
                        >
                          💻 Мой компьютер
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStartOpen(false);
                            props.onOpenApp('calculator');
                          }}
                          className="w-full text-left px-2 py-1.5 text-[#0a246a] hover:bg-[#2f71cd] hover:text-white rounded-sm"
                        >
                          🧮 Калькулятор
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStartOpen(false);
                            props.onOpenApp('cmd');
                          }}
                          className="w-full text-left px-2 py-1.5 text-[#0a246a] hover:bg-[#2f71cd] hover:text-white rounded-sm"
                        >
                          ⬛ Командная строка
                        </button>
                        <div className="border-t border-[#9db9eb] pt-1.5 mt-1.5 px-1.5 text-[11px] text-[#1e3a8a]">
                          <div className="font-semibold mb-1">CD-ROM (D:):</div>
                          <div className="truncate">
                            {pcState.insertedDisc === 'winxp'
                              ? 'Windows XP SP2'
                              : pcState.insertedDisc === 'games2003'
                                ? '100 Игр 2003'
                                : pcState.insertedDisc === 'mp3hits'
                                  ? 'MP3 Хиты 2003'
                                  : 'Нет диска'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-r from-[#2157d7] to-[#3b82f6] px-3 py-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStartOpen(false);
                          setShutdownDialog(true);
                        }}
                        className="px-2.5 py-1 rounded bg-[#dc2626] hover:bg-[#ef4444] text-white text-xs font-semibold flex items-center gap-1"
                      >
                        <Power className="w-3.5 h-3.5" />
                        Выключение
                      </button>
                    </div>
                  </div>
                )}

                {/* Classic Windows XP Turn Off / Restart Modal */}
                {shutdownDialog && (
                  <div className="absolute inset-0 z-[1000] bg-black/55 flex items-center justify-center p-4">
                    <div className="w-full max-w-xs rounded-lg overflow-hidden border-2 border-[#00309c] bg-[#00309c] text-white shadow-2xl">
                      <div className="px-4 py-2.5 font-bold text-sm border-b border-white/25">
                        Выключить компьютер
                      </div>
                      <div className="bg-[#5a7edc] p-5 flex items-center justify-around gap-3">
                        <button
                          type="button"
                          onClick={triggerPowerOff}
                          className="flex flex-col items-center gap-1.5 hover:opacity-90"
                        >
                          <span className="w-11 h-11 rounded bg-[#dc2626] border-2 border-white flex items-center justify-center">
                            <Power className="w-5 h-5" />
                          </span>
                          <span className="text-xs font-bold">Выключение</span>
                        </button>
                        <button
                          type="button"
                          onClick={triggerRestart}
                          className="flex flex-col items-center gap-1.5 hover:opacity-90"
                        >
                          <span className="w-11 h-11 rounded bg-[#16a34a] border-2 border-white flex items-center justify-center">
                            <RotateCcw className="w-5 h-5" />
                          </span>
                          <span className="text-xs font-bold">Перезагрузка</span>
                        </button>
                      </div>
                      <div className="px-3 py-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setShutdownDialog(false)}
                          className="xp-btn px-3 py-0.5 text-xs"
                        >
                          Отмена
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Authentic XP Taskbar */}
              <div className="h-9 xp-taskbar flex items-center justify-between shrink-0 z-[950]">
                <div className="flex items-center h-full min-w-0 flex-1 overflow-x-auto no-scrollbar">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      retroAudio.playClick();
                      setStartOpen((o) => !o);
                    }}
                    className="xp-start-btn h-full px-3.5 rounded-r-xl text-white font-bold italic text-sm flex items-center gap-1.5 shrink-0"
                  >
                    <span className="text-base not-italic" aria-hidden="true">🪟</span>
                    Пуск
                  </button>

                  <div className="flex items-center gap-1 px-2 min-w-0">
                    {windows.map((win) => (
                      <button
                        key={win.id}
                        type="button"
                        onClick={() => {
                          if (win.minimized) props.onToggleMinWindow(win.id);
                          else props.onFocusWindow(win.id);
                        }}
                        className={`h-7 px-2.5 rounded text-xs text-white truncate max-w-[140px] border transition-colors ${
                          !win.minimized && win.zIndex === activeTopZ
                            ? 'bg-[#1b46a8] border-[#7aa2f7] font-semibold'
                            : 'bg-[#3b77e3] border-[#6ea2f8] hover:bg-[#4c86ef]'
                        }`}
                      >
                        {win.title}
                      </button>
                    ))}
                  </div>
                </div>

                {/* System Tray */}
                <div className="h-full bg-[#0f82e6] border-l border-[#4ea4f5] px-2.5 flex items-center gap-2 text-white text-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => props.onOpenApp('dialup')}
                    title={
                      pcState.dialUpStatus === 'connected'
                        ? `56k подключено (${pcState.dialUpSpeedKbps.toFixed(1)} Кбит/с)`
                        : 'Модем 56k отключён'
                    }
                    className="hover:opacity-80 text-xs"
                  >
                    {pcState.dialUpStatus === 'connected' ? '🌐 56k' : '📞'}
                  </button>
                  <button
                    type="button"
                    onClick={props.onToggleSpeakers}
                    aria-label={props.speakersOn ? 'Выключить звук' : 'Включить звук'}
                    className="hover:opacity-80"
                  >
                    {props.speakersOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-[#fca5a5]" />}
                  </button>
                  <span className="tabular-nums font-medium">{clockText}</span>
                </div>
              </div>
            </div>
          )}

          {/* Subtle authentic CRT phosphor scanline sheen */}
          <div className="absolute inset-0 crt-scanlines" />
        </div>

        {/* Physical CRT Bezel Bottom Strip (Hardware controls + Back to 3D Desk) */}
        <div className="pt-2 px-1 flex flex-wrap items-center justify-between gap-2 text-[#2b2620]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={props.onExitMonitor}
              className="px-3 py-1.5 rounded-lg bg-[#27221d] hover:bg-[#3a332b] text-[#f5efe6] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              К 3D-столу (Esc)
            </button>
            <span className="hidden md:inline text-xs font-bold tracking-wide text-[#574f44]">
              SyncMaster 757DFX · CRT 17&quot;
            </span>
          </div>

          {/* Direct PC hardware controls accessible even while looking closely at monitor */}
          <div className="flex flex-wrap items-center gap-1.5 relative">
            <div className="relative">
              <button
                type="button"
                onClick={() => setDiscMenuOpen((o) => !o)}
                className="px-2.5 py-1.5 rounded-lg bg-[#e8e1cf] hover:bg-white border border-[#9c927d] text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
              >
                <Disc3 className="w-3.5 h-3.5 text-[#1d4ed8]" />
                CD-ROM:{' '}
                {pcState.insertedDisc === 'winxp'
                  ? 'Windows XP'
                  : pcState.insertedDisc === 'games2003'
                    ? '100 Игр'
                    : pcState.insertedDisc === 'mp3hits'
                      ? 'MP3 Хиты'
                      : 'Пусто'}
              </button>

              {discMenuOpen && (
                <div className="absolute bottom-full right-0 mb-2 w-56 rounded-lg bg-[#201c18] text-[#f5efe6] border border-[#4a4138] shadow-2xl p-1.5 z-50 space-y-1 text-xs">
                  <div className="px-2 py-1 text-[11px] text-[#b5a998] font-medium">
                    Вставить диск со стола в CD-ROM:
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      props.onInsertDisc('winxp');
                      setDiscMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#352e27] font-medium"
                  >
                    💿 Windows XP Pro SP2 (Загрузочный)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      props.onInsertDisc('games2003');
                      setDiscMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#352e27]"
                  >
                    💿 100 Игр — Хиты 2003
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      props.onInsertDisc('mp3hits');
                      setDiscMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#352e27]"
                  >
                    💿 MP3 Хиты 2003 (для Winamp)
                  </button>
                  {pcState.insertedDisc && (
                    <button
                      type="button"
                      onClick={() => {
                        props.onEjectDisc();
                        setDiscMenuOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded text-[#fca5a5] hover:bg-[#352e27] border-t border-[#3b332c]"
                    >
                      ⏏ Извлечь текущий диск
                    </button>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={props.onPressReset}
              title="Физическая кнопка Reset на системном блоке"
              className="px-2.5 py-1.5 rounded-lg bg-[#e8e1cf] hover:bg-white border border-[#9c927d] text-xs font-semibold flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>

            <button
              type="button"
              onClick={handleDegauss}
              title="Размагнитить кинескоп (Degauss)"
              className="hidden sm:flex px-2.5 py-1.5 rounded-lg bg-[#e8e1cf] hover:bg-white border border-[#9c927d] text-xs font-semibold items-center gap-1 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Degauss
            </button>

            <button
              type="button"
              onClick={props.onPressPower}
              title="Кнопка питания системного блока"
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 whitespace-nowrap ${
                pcState.phase !== 'off'
                  ? 'bg-[#dcfce7] border-[#16a34a] text-[#14532d]'
                  : 'bg-[#fee2e2] border-[#dc2626] text-[#991b1b]'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              ПК
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
