import { useCallback, useEffect, useRef, useState } from 'react';
import { PART_CATEGORIES, SlotId } from './game/catalog';
import {
  createInitialWorkshopState,
  OrderCompletionSummary,
  startNextOrderState,
  WorkshopState,
} from './game/rules';
import {
  CameraStation,
  HoverInfo,
  WorkshopSceneController,
  WorkshopToast,
} from './engine/workshopScene';
import { TitleScreen } from './components/TitleScreen';
import { WorkshopHud } from './components/WorkshopHud';
import { OrderCompleteModal, PauseModal } from './components/Modals';

type AppScreenState = 'title' | 'playing' | 'paused';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<WorkshopSceneController | null>(null);

  const [workshopState, setWorkshopState] = useState<WorkshopState>(() =>
    createInitialWorkshopState(1)
  );
  const [screen, setScreen] = useState<AppScreenState>('title');
  const [station, setStation] = useState<CameraStation>('title');
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [toasts, setToasts] = useState<WorkshopToast[]>([]);
  const [autoplay, setAutoplay] = useState(false);
  const [autoplaySpeed, setAutoplaySpeed] = useState<1 | 2>(1);
  const [autoplayStatus, setAutoplayStatus] = useState('');
  const [muted, setMuted] = useState(false);
  const [completionSummary, setCompletionSummary] =
    useState<OrderCompletionSummary | null>(null);

  const autoplayRef = useRef(autoplay);
  autoplayRef.current = autoplay;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const stateRef = useRef(workshopState);
  stateRef.current = workshopState;

  // Keep document.body.dataset.state synced for game shell contract
  useEffect(() => {
    document.body.dataset.state = completionSummary ? 'gameover' : screen;
  }, [screen, completionSummary]);

  // Auto-advance timer when an order completes while Autoplay is active
  useEffect(() => {
    if (!completionSummary || !autoplay) return;
    const delay = autoplaySpeed === 2 ? 1400 : 2400;
    const timer = window.setTimeout(() => {
      const next = startNextOrderState(stateRef.current);
      setCompletionSummary(null);
      controllerRef.current?.applyNewState(next, true);
      controllerRef.current?.setStation('case');
    }, delay);
    return () => window.clearTimeout(timer);
  }, [completionSummary, autoplay, autoplaySpeed]);

  const handleToast = useCallback((toast: WorkshopToast) => {
    setToasts((prev) => [...prev.slice(-3), toast]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== toast.id));
    }, 3600);
  }, []);

  const handleStartGame = useCallback((enableAutoplay = false) => {
    setScreen('playing');
    setCompletionSummary(null);
    controllerRef.current?.setGameMode('playing');
    controllerRef.current?.setStation('case');
    if (enableAutoplay) {
      setAutoplay(true);
      controllerRef.current?.setAutoplay(true);
    }
  }, []);

  // Mount Three.js WebGL workshop scene exactly once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initial = stateRef.current;
    const controller = new WorkshopSceneController(mount, initial, {
      onStateChange: (next) => setWorkshopState(next),
      onStationChange: (nextStation) => setStation(nextStation),
      onHoverChange: (info) => setHoverInfo(info),
      onToast: handleToast,
      onOrderComplete: (summary) => setCompletionSummary(summary),
      onAutoplayStatus: (label) => setAutoplayStatus(label),
    });

    controllerRef.current = controller;

    // Support ?autostart=1 query param to jump straight into playing state
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setScreen('playing');
      controller.setGameMode('playing');
      controller.setStation('case');
      if (params.get('autoplay') === '1') {
        setAutoplay(true);
        controller.setAutoplay(true);
      }
    }

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [handleToast]);

  // Global keyboard shortcuts (Enter/Space on Title, Esc/P Pause, A Autoplay, Q Put back, 1-7 Boxes, C Case, T Test)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screenRef.current === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleStartGame(false);
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (screenRef.current === 'playing') {
          setScreen('paused');
          controllerRef.current?.setGameMode('paused');
        } else if (screenRef.current === 'paused') {
          setScreen('playing');
          controllerRef.current?.setGameMode('playing');
        }
        return;
      }

      if (screenRef.current !== 'playing') return;

      if (e.code === 'KeyM') {
        setMuted((prev) => {
          controllerRef.current?.setMuted(!prev);
          return !prev;
        });
      } else if (e.code === 'KeyA') {
        setAutoplay((prev) => {
          const next = !prev;
          controllerRef.current?.setAutoplay(next);
          return next;
        });
      } else if (e.code === 'KeyQ') {
        controllerRef.current?.putHeldItemBack();
      } else if (e.code === 'KeyC') {
        controllerRef.current?.setStation('case');
      } else if (e.code === 'KeyT') {
        controllerRef.current?.triggerPowerTest();
      } else if (e.key >= '1' && e.key <= '7') {
        const idx = Number(e.key) - 1;
        const cat = PART_CATEGORIES[idx];
        if (cat) controllerRef.current?.setStation(`box_${cat}`);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStartGame]);

  const handleSelectStation = useCallback((nextStation: CameraStation) => {
    controllerRef.current?.setStation(nextStation);
  }, []);

  const handleToggleAutoplay = useCallback(() => {
    setAutoplay((prev) => {
      const next = !prev;
      controllerRef.current?.setAutoplay(next);
      return next;
    });
  }, []);

  const handleToggleAutoplaySpeed = useCallback(() => {
    setAutoplaySpeed((prev) => {
      const next = prev === 1 ? 2 : 1;
      controllerRef.current?.setAutoplaySpeed(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      controllerRef.current?.setMuted(!prev);
      return !prev;
    });
  }, []);

  const handlePause = useCallback(() => {
    setScreen('paused');
    controllerRef.current?.setGameMode('paused');
  }, []);

  const handleResume = useCallback(() => {
    setScreen('playing');
    controllerRef.current?.setGameMode('playing');
  }, []);

  const handleResetOrder = useCallback(() => {
    const fresh = startNextOrderState(
      stateRef.current,
      stateRef.current.order.orderNumber
    );
    setCompletionSummary(null);
    setAutoplay(false);
    controllerRef.current?.setAutoplay(false);
    controllerRef.current?.applyNewState(fresh, true);
    setScreen('playing');
    controllerRef.current?.setGameMode('playing');
    controllerRef.current?.setStation('case');
  }, []);

  const handleExitTitle = useCallback(() => {
    setCompletionSummary(null);
    setAutoplay(false);
    setScreen('title');
    controllerRef.current?.setGameMode('title');
  }, []);

  const handleNextOrder = useCallback(() => {
    const next = startNextOrderState(stateRef.current);
    setCompletionSummary(null);
    controllerRef.current?.applyNewState(next, true);
    controllerRef.current?.setStation('case');
  }, []);

  const handlePickItem = useCallback((instanceId: string) => {
    controllerRef.current?.pickItemById(instanceId);
  }, []);

  const handlePutBack = useCallback(() => {
    controllerRef.current?.putHeldItemBack();
  }, []);

  const handleClickSlot = useCallback((slot: SlotId) => {
    controllerRef.current?.clickSlot(slot);
  }, []);

  const handlePowerTest = useCallback(() => {
    controllerRef.current?.triggerPowerTest();
  }, []);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#0e1116]">
      {/* Dedicated isolated WebGL 3D Canvas container (never remounted on HUD updates) */}
      <div
        ref={canvasMountRef}
        data-testid="workshop-canvas"
        className="absolute inset-0 w-full h-full"
      />

      {screen === 'title' && <TitleScreen onStart={handleStartGame} />}

      {screen !== 'title' && (
        <WorkshopHud
          state={workshopState}
          station={station}
          hoverInfo={hoverInfo}
          toasts={toasts}
          autoplay={autoplay}
          autoplaySpeed={autoplaySpeed}
          autoplayStatus={autoplayStatus}
          muted={muted}
          onSelectStation={handleSelectStation}
          onToggleAutoplay={handleToggleAutoplay}
          onToggleAutoplaySpeed={handleToggleAutoplaySpeed}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onPickItem={handlePickItem}
          onPutBack={handlePutBack}
          onClickSlot={handleClickSlot}
          onPowerTest={handlePowerTest}
        />
      )}

      {screen === 'paused' && (
        <PauseModal
          score={workshopState.score}
          completedOrders={workshopState.completedOrders}
          brokenCount={workshopState.brokenCount}
          onResume={handleResume}
          onResetOrder={handleResetOrder}
          onExitTitle={handleExitTitle}
        />
      )}

      {completionSummary && screen === 'playing' && (
        <OrderCompleteModal
          summary={completionSummary}
          autoplay={autoplay}
          onNextOrder={handleNextOrder}
        />
      )}
    </main>
  );
}
