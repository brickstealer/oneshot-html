import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import type {
  CameraPreset,
  DiscId,
  InteractionMode,
  PropId,
  XpAppId,
  XpWindowState,
} from './types';
import {
  createInitialPcState,
  reducePcState,
  VALID_XP_PRODUCT_KEY,
} from './os/pcStateMachine';
import { PROP_MAP } from './sim/deskCatalog';
import { DeskSceneCanvas, type DeskSceneHandle } from './scene/DeskSceneCanvas';
import { WindowsXPMonitor } from './os/WindowsXPMonitor';
import { BottomDock } from './components/BottomDock';
import { retroAudio } from './utils/retroAudio';

const APP_WINDOW_DEFAULTS: Record<XpAppId, { title: string; w: number; h: number }> = {
  my_computer: { title: 'Мой компьютер', w: 500, h: 360 },
  ie6: { title: 'Internet Explorer 6.0', w: 620, h: 430 },
  minesweeper: { title: 'Сапёр', w: 340, h: 410 },
  snake: { title: 'Змейка 2003', w: 340, h: 420 },
  arkanoid: { title: 'Арканоид XP', w: 390, h: 360 },
  paint: { title: 'Paint — Безымянный', w: 520, h: 400 },
  notepad: { title: 'Блокнот', w: 460, h: 340 },
  calculator: { title: 'Калькулятор', w: 280, h: 320 },
  winamp: { title: 'Winamp 2.91', w: 360, h: 360 },
  dialup: { title: 'Подключение 56k (Dial-Up)', w: 410, h: 330 },
  cmd: { title: 'C:\\WINDOWS\\system32\\cmd.exe', w: 480, h: 320 },
};

export default function App() {
  const [pcState, dispatchPc] = useReducer(reducePcState, undefined, createInitialPcState);
  const [lampOn, setLampOn] = useState(true);
  const [speakersOn, setSpeakersOn] = useState(true);
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('grab');
  const [activeCamera, setActiveCamera] = useState<CameraPreset>('overview');
  const [selectedProp, setSelectedProp] = useState<PropId | null>(null);
  const [hoveredProp, setHoveredProp] = useState<PropId | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [monitorFocusOpen, setMonitorFocusOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('pc') === '1';
  });
  const [toast, setToast] = useState<string | null>(null);
  const [keyNoteOpen, setKeyNoteOpen] = useState(false);

  const [windows, setWindows] = useState<XpWindowState[]>([
    {
      id: 'win-init-readme',
      appId: 'notepad',
      title: 'Блокнот — прочти_меня.txt',
      x: 110,
      y: 36,
      w: 450,
      h: 310,
      minimized: false,
      maximized: false,
      zIndex: 10,
      payload: { fileId: 'file-readme' },
    },
  ]);

  const zCounterRef = useRef(20);
  const sceneRef = useRef<DeskSceneHandle | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Keyboard shortcuts: Esc leaves monitor focus; H toggles dock when on 3D desk
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (keyNoteOpen) {
          setKeyNoteOpen(false);
        } else if (monitorFocusOpen) {
          setMonitorFocusOpen(false);
          sceneRef.current?.setCameraPreset('overview');
          setActiveCamera('overview');
        }
      } else if (
        (e.key === 'h' || e.key === 'H') &&
        !monitorFocusOpen &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [monitorFocusOpen, keyNoteOpen]);

  // Clear open XP windows when PC reboots / turns off / reinstalls
  useEffect(() => {
    if (pcState.phase !== 'desktop') {
      setWindows([]);
      retroAudio.stopWinampTrack();
    }
  }, [pcState.phase]);

  const handleToggleSpeakers = useCallback(() => {
    setSpeakersOn((prev) => {
      const next = !prev;
      retroAudio.setMuted(!next);
      if (next) retroAudio.playClick();
      showToast(next ? 'Колонки включены' : 'Звук выключен');
      return next;
    });
  }, [showToast]);

  const handleToggleLamp = useCallback(() => {
    setLampOn((prev) => {
      const next = !prev;
      retroAudio.playLampSwitch();
      showToast(next ? 'Настольная лампа включена' : 'Настольная лампа выключена');
      return next;
    });
  }, [showToast]);

  const handleSelectCamera = useCallback((preset: CameraPreset) => {
    setActiveCamera(preset);
    sceneRef.current?.setCameraPreset(preset);
  }, []);

  const handleOpenMonitorFocus = useCallback(() => {
    retroAudio.playClick();
    setActiveCamera('monitor');
    sceneRef.current?.setCameraPreset('monitor');
    setMonitorFocusOpen(true);
  }, []);

  const handleExitMonitor = useCallback(() => {
    retroAudio.playClick();
    setMonitorFocusOpen(false);
    setActiveCamera('overview');
    sceneRef.current?.setCameraPreset('overview');
  }, []);

  const handleInsertDisc = useCallback(
    (discId: DiscId) => {
      retroAudio.playCdTray();
      dispatchPc({ type: 'INSERT_DISC', discId });
      const label =
        discId === 'winxp'
          ? 'Windows XP Pro SP2 — нажмите Reset, чтобы переустановить ОС!'
          : discId === 'games2003'
            ? '100 Игр 2003 (откройте D: в «Мой компьютер»)'
            : 'MP3 Хиты 2003 (треки появились в Winamp!)';
      showToast(`Диск вставлен в CD-ROM: ${label}`);
    },
    [showToast],
  );

  const handleEjectDisc = useCallback(() => {
    retroAudio.playCdTray();
    dispatchPc({ type: 'EJECT_DISC' });
    showToast('Лоток CD-ROM открыт, диск извлечён');
  }, [showToast]);

  const handleHardwareAction = useCallback(
    (action: 'pc_power' | 'pc_reset' | 'pc_eject' | 'monitor_power' | 'lamp' | 'nokia') => {
      if (action === 'pc_power') {
        retroAudio.playClick();
        dispatchPc({ type: 'PRESS_POWER' });
        showToast(pcState.phase === 'off' ? 'Компьютер включается...' : 'Питание ПК отключено');
      } else if (action === 'pc_reset') {
        retroAudio.playClick();
        dispatchPc({ type: 'PRESS_RESET' });
        showToast('Перезагрузка компьютера (Reset)...');
      } else if (action === 'pc_eject') {
        retroAudio.playCdTray();
        dispatchPc({ type: 'TOGGLE_CD_TRAY' });
        showToast(pcState.cdTrayOpen ? 'Лоток CD-ROM закрыт' : 'Лоток CD-ROM выдвинут');
      } else if (action === 'monitor_power') {
        retroAudio.playClick();
        dispatchPc({ type: 'TOGGLE_MONITOR_POWER' });
      } else if (action === 'lamp') {
        handleToggleLamp();
      } else if (action === 'nokia') {
        retroAudio.playNokiaTune();
        sceneRef.current?.pulseNokia();
        showToast('Nokia 3310 звонит: Входящий вызов от Димона!');
      }
    },
    [pcState.phase, pcState.cdTrayOpen, handleToggleLamp, showToast],
  );

  const handleOpenApp = useCallback((appId: XpAppId, payload?: Record<string, string>) => {
    setWindows((prev) => {
      const existing = prev.find((w) => w.appId === appId && !payload);
      if (existing) {
        const nextZ = ++zCounterRef.current;
        return prev.map((w) =>
          w.id === existing.id ? { ...w, minimized: false, zIndex: nextZ } : w,
        );
      }
      const def = APP_WINDOW_DEFAULTS[appId];
      const offset = (prev.length % 5) * 26;
      const nextWin: XpWindowState = {
        id: `win-${appId}-${Date.now()}`,
        appId,
        title: def.title,
        x: 78 + offset,
        y: 28 + offset,
        w: def.w,
        h: def.h,
        minimized: false,
        maximized: false,
        zIndex: ++zCounterRef.current,
        payload,
      };
      return [...prev, nextWin];
    });
  }, []);

  const handleFocusWindow = useCallback((id: string) => {
    const nextZ = ++zCounterRef.current;
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, zIndex: nextZ } : w)));
  }, []);

  const handleCloseWindow = useCallback((id: string) => {
    retroAudio.playClick();
    setWindows((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const handleToggleMinWindow = useCallback((id: string) => {
    const nextZ = ++zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) =>
        w.id === id ? { ...w, minimized: !w.minimized, zIndex: nextZ } : w,
      ),
    );
  }, []);

  const handleToggleMaxWindow = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, maximized: !w.maximized } : w)),
    );
  }, []);

  const handleMoveWindow = useCallback((id: string, x: number, y: number) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, x, y } : w)));
  }, []);

  const hoveredName = hoveredProp ? PROP_MAP[hoveredProp].name : null;

  return (
    <main
      data-state={monitorFocusOpen ? `pc-${pcState.phase}` : 'desk-3d'}
      className="relative w-full h-full overflow-hidden bg-[#16120f]"
    >
      {/* Full-Viewport 3D Nostalgic Room & Physics Desk */}
      <DeskSceneCanvas
        ref={sceneRef}
        pcState={pcState}
        windows={windows}
        lampOn={lampOn}
        speakersOn={speakersOn}
        interactionMode={interactionMode}
        selectedProp={selectedProp}
        monitorFocusOpen={monitorFocusOpen}
        onSelectProp={setSelectedProp}
        onHoverProp={setHoveredProp}
        onOpenMonitorFocus={handleOpenMonitorFocus}
        onHardwareAction={handleHardwareAction}
        onInsertDiscFromDrop={handleInsertDisc}
        onStatusToast={showToast}
      />

      {/* Minimal Top-Left Quiet Header (zero pills, zero pulsing dots, readable scrim) */}
      {!monitorFocusOpen && (
        <header className="fixed top-3 left-3 right-3 z-10 pointer-events-none flex items-start justify-between gap-4">
          <div className="pointer-events-auto bg-[#16120f]/82 border border-[#3e342c]/80 rounded-lg px-3 py-1.5 max-w-[92vw]">
            <h1 className="text-sm sm:text-base font-bold tracking-tight text-[#f7f1e7] leading-snug">
              Ностальгия 2003
            </h1>
            <p className="text-[11px] sm:text-xs text-[#d6c7b4] leading-snug">
              {hoveredName
                ? `${hoveredName} · тяните или нажмите для действий`
                : 'Перетаскивайте предметы · нажмите на монитор для Windows XP'}
            </p>
          </div>
        </header>
      )}

      {/* Subtle Transient Toast Notification */}
      {toast && !monitorFocusOpen && (
        <div
          role="status"
          className="fixed top-14 left-1/2 -translate-x-1/2 z-20 px-3.5 py-2 rounded-lg bg-[#1d1713]/95 border border-[#614e3d] text-[#fde68a] text-xs font-medium shadow-xl max-w-[90vw] text-center"
        >
          {toast}
        </div>
      )}

      {/* Handwritten Desk Notepad Modal (for viewing Windows XP Product Key) */}
      {keyNoteOpen && (
        <div className="fixed inset-0 z-40 bg-black/65 flex items-center justify-center p-4">
          <div className="bg-[#f5eedc] text-[#1e293b] max-w-sm w-full rounded-xl border-2 border-[#a8926e] p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between border-b border-[#cbd5e1] pb-2">
              <h2 className="font-bold text-sm">Блокнот на столе</h2>
              <button
                type="button"
                onClick={() => setKeyNoteOpen(false)}
                className="text-xs font-semibold text-[#475569] hover:text-black"
              >
                Закрыть
              </button>
            </div>
            <div className="space-y-2 text-xs leading-relaxed">
              <div className="font-bold text-[#1e3a8a]">Серийный ключ Windows XP Pro SP2:</div>
              <div className="bg-white border border-[#cbd5e1] p-2.5 xp-mono font-bold text-sm text-center select-all">
                {VALID_XP_PRODUCT_KEY}
              </div>
              <div className="text-[#475569]">
                • Модем 56k: 8-800-555-2003 (логин: user2003)<br />
                • Чтобы переустановить Windows XP: вставьте диск XP в CD-ROM и нажмите Reset на системнике.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Dock */}
      {!monitorFocusOpen && (
        <BottomDock
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((c) => !c)}
          interactionMode={interactionMode}
          onSetInteractionMode={setInteractionMode}
          activeCamera={activeCamera}
          onSelectCamera={handleSelectCamera}
          selectedProp={selectedProp}
          pcState={pcState}
          lampOn={lampOn}
          speakersOn={speakersOn}
          onOpenMonitorFocus={handleOpenMonitorFocus}
          onToggleLamp={handleToggleLamp}
          onToggleSpeakers={handleToggleSpeakers}
          onThrowProp={(id) => {
            sceneRef.current?.throwProp(id);
            showToast(`Сброшено со стола: ${PROP_MAP[id].name}`);
          }}
          onTossTrash={(id) => {
            sceneRef.current?.tossInTrash(id);
            showToast(`Отправлено в корзину: ${PROP_MAP[id].name}`);
          }}
          onSpinProp={(id) => sceneRef.current?.spinProp(id)}
          onResetProp={(id) => {
            sceneRef.current?.resetProp(id);
            showToast(`Возвращено на стол: ${PROP_MAP[id].name}`);
          }}
          onResetAll={() => {
            sceneRef.current?.resetAll();
            showToast('На столе снова идеальный порядок!');
          }}
          onSweepDesk={() => {
            sceneRef.current?.sweepDesk();
            showToast('Всё сметено со стола! Нажмите «Порядок», чтобы вернуть.');
          }}
          onInsertDisc={handleInsertDisc}
          onHardwareAction={handleHardwareAction}
          onShowXpKeyNote={() => setKeyNoteOpen(true)}
        />
      )}

      {/* Full Interactive Windows XP CRT Monitor Overlay */}
      {monitorFocusOpen && (
        <WindowsXPMonitor
          pcState={pcState}
          windows={windows}
          speakersOn={speakersOn}
          onExitMonitor={handleExitMonitor}
          onToggleSpeakers={handleToggleSpeakers}
          onPressPower={() => handleHardwareAction('pc_power')}
          onPressReset={() => handleHardwareAction('pc_reset')}
          onToggleMonitorPower={() => handleHardwareAction('monitor_power')}
          onInsertDisc={handleInsertDisc}
          onEjectDisc={handleEjectDisc}
          onBiosComplete={() => dispatchPc({ type: 'BIOS_COMPLETE' })}
          onBootFromCd={() => dispatchPc({ type: 'BOOT_FROM_CD' })}
          onSkipCdBoot={() => dispatchPc({ type: 'SKIP_CD_BOOT' })}
          onSetupStartFormat={() => dispatchPc({ type: 'SETUP_START_FORMAT' })}
          onSetupFormatDone={() => dispatchPc({ type: 'SETUP_FORMAT_DONE' })}
          onSetupCopyDone={() => dispatchPc({ type: 'SETUP_COPY_DONE' })}
          onSetupGuiInstallDone={() => dispatchPc({ type: 'SETUP_GUI_INSTALL_DONE' })}
          onSetupCompleteOobe={(userName, computerName) =>
            dispatchPc({ type: 'SETUP_COMPLETE_OOBE', userName, computerName })
          }
          onBootComplete={() => dispatchPc({ type: 'BOOT_COMPLETE' })}
          onLoginUser={() => dispatchPc({ type: 'LOGIN_USER' })}
          onShutdownRequest={(restart) => dispatchPc({ type: 'SHUTDOWN_REQUEST', restart })}
          onShutdownComplete={(restart) => dispatchPc({ type: 'SHUTDOWN_COMPLETE', restart })}
          onFormatC={() => dispatchPc({ type: 'FORMAT_C_CORRUPT' })}
          onSetWallpaper={(wallpaper) => dispatchPc({ type: 'SET_WALLPAPER', wallpaper })}
          onSetDialUp={(status, speedKbps) => dispatchPc({ type: 'SET_DIALUP', status, speedKbps })}
          onSaveFile={(name, content, type) =>
            dispatchPc({
              type: 'SAVE_FILE',
              file: {
                id: `file-${Date.now()}`,
                name,
                folder: 'C:\\Мои документы',
                type,
                content,
                sizeKb: Math.max(1, Math.round(content.length / 256)),
                createdAt: new Date().toLocaleDateString('ru-RU'),
              },
            })
          }
          onAddGuestbookPost={(author, text) =>
            dispatchPc({ type: 'ADD_GUESTBOOK_POST', author, text })
          }
          onAddTrack={(title, artist, seed) =>
            dispatchPc({ type: 'ADD_TRACK', title, artist, seed })
          }
          onHighScore={(game, value) => dispatchPc({ type: 'UPDATE_HIGHSCORE', game, value })}
          onOpenApp={handleOpenApp}
          onFocusWindow={handleFocusWindow}
          onCloseWindow={handleCloseWindow}
          onToggleMinWindow={handleToggleMinWindow}
          onToggleMaxWindow={handleToggleMaxWindow}
          onMoveWindow={handleMoveWindow}
        />
      )}
    </main>
  );
}
