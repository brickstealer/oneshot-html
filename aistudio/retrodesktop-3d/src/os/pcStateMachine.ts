import type { DiscId, PcSystemState, VirtualFile, XpWallpaperId } from '../types';

export const VALID_XP_PRODUCT_KEY = 'FCKGW-RHQQ2-YXRKT-8TG6W-2B7Q8';

export function createInitialFiles(userName: string, isFreshInstall: boolean): VirtualFile[] {
  const base: VirtualFile[] = [
    {
      id: 'file-readme',
      name: 'прочти_меня.txt',
      folder: 'C:\\Мои документы',
      type: 'txt',
      sizeKb: 2,
      createdAt: isFreshInstall ? '01.12.2003 19:00' : '14.09.2003 21:14',
      content: isFreshInstall
        ? `Поздравляем, ${userName}!\nВы успешно переустановили Windows XP Professional SP2.\n\nВсе старые файлы были отформатированы на диске C:\\.\nНе забудьте настроить модем 56k для выхода в Интернет!`
        : `Привет, ${userName}!\nДобро пожаловать в тёплый 2003 год.\n\nПодсказки:\n- Подключи модем 56k чтобы открыть Internet Explorer 6.\n- Запускай Сапёра, Змейку, Арканоид, Paint и Winamp.\n- Если хочешь переустановить Windows XP: вставь загрузочный диск Windows XP в CD-ROM и нажми Reset на системном блоке!\n- Ключ продукта записан на блокноте на столе.`,
    },
    {
      id: 'file-key',
      name: 'ключ_windows_xp.txt',
      folder: 'C:\\Мои документы',
      type: 'txt',
      sizeKb: 1,
      createdAt: '03.05.2003 18:40',
      content: `Серийный ключ Windows XP Professional SP2:\n${VALID_XP_PRODUCT_KEY}\n\nХранить в надёжном месте!`,
    },
    {
      id: 'file-win-ntoskrnl',
      name: 'explorer.exe',
      folder: 'C:\\Windows',
      type: 'exe',
      sizeKb: 1032,
      createdAt: '23.08.2001 12:00',
      content: 'Microsoft Windows XP Shell',
    },
    {
      id: 'file-win-cmd',
      name: 'cmd.exe',
      folder: 'C:\\Windows',
      type: 'exe',
      sizeKb: 388,
      createdAt: '23.08.2001 12:00',
      content: 'Windows XP Command Processor',
    },
    {
      id: 'file-prog-winamp',
      name: 'winamp.exe',
      folder: 'C:\\Program Files',
      type: 'exe',
      sizeKb: 2450,
      createdAt: '11.04.2003 16:22',
      content: 'Nullsoft Winamp 2.91',
    },
  ];

  if (!isFreshInstall) {
    base.push({
      id: 'file-cheats',
      name: 'чит_коды_2003.txt',
      folder: 'C:\\Мои документы',
      type: 'txt',
      sizeKb: 3,
      createdAt: '28.10.2003 23:05',
      content: `GTA Vice City:\nPANZER — танк\nASPIRINE — здоровье\nLEAVEMEALONE — убрать полицию\nNUTTERTOOLS — оружие\n\nWarcraft III:\nwhosyourdaddy — бессмертие\ngreedisgood 10000 — золото и дерево`,
    });
  }

  return base;
}

export function createInitialPcState(): PcSystemState {
  return {
    phase: 'desktop',
    monitorPower: true,
    cdTrayOpen: false,
    insertedDisc: null,
    osInstalled: true,
    userName: 'Алексей',
    computerName: 'HOME-PC-2003',
    wallpaper: 'bliss',
    installCount: 0,
    setupProgress: 0,
    dialUpStatus: 'disconnected',
    dialUpSpeedKbps: 52.0,
    dialUpConnectedAt: null,
    files: createInitialFiles('Алексей', false),
    downloadedTracks: [
      { id: 'trk-1', title: 'Ночной проспект (Synth 2003)', artist: 'DJ Modemsky', duration: '02:45', seed: 1 },
      { id: 'trk-2', title: 'Неоновый дождь 56k', artist: 'ChipWave', duration: '03:12', seed: 2 },
      { id: 'trk-3', title: 'Ламповый вечер (Lo-Fi Midi)', artist: 'RetroLab', duration: '02:58', seed: 3 },
    ],
    guestbookPosts: [
      {
        id: 'gb-1',
        author: 'Dimon_CS16',
        date: '19.11.2003 22:14',
        text: 'Всем привет! Кто сегодня в клуб на ночь по Контре и Варкрафту? Карты de_dust2 и cs_mansion!',
      },
      {
        id: 'gb-2',
        author: 'Lena_XP',
        date: '25.11.2003 18:47',
        text: 'Поставила себе Windows XP, тема просто космос! Правда модем еле качает обои по 200 килобайт))',
      },
    ],
    highScores: {
      snake: 120,
      arkanoid: 450,
      minesweeperBestSec: null,
    },
  };
}

export type PcAction =
  | { type: 'PRESS_POWER' }
  | { type: 'PRESS_RESET' }
  | { type: 'TOGGLE_MONITOR_POWER' }
  | { type: 'TOGGLE_CD_TRAY' }
  | { type: 'INSERT_DISC'; discId: DiscId }
  | { type: 'EJECT_DISC' }
  | { type: 'BIOS_COMPLETE' }
  | { type: 'BOOT_FROM_CD' }
  | { type: 'SKIP_CD_BOOT' }
  | { type: 'SETUP_START_FORMAT' }
  | { type: 'SETUP_FORMAT_DONE' }
  | { type: 'SETUP_COPY_DONE' }
  | { type: 'SETUP_GUI_INSTALL_DONE' }
  | { type: 'SETUP_COMPLETE_OOBE'; userName: string; computerName: string }
  | { type: 'BOOT_COMPLETE' }
  | { type: 'LOGIN_USER' }
  | { type: 'SHUTDOWN_REQUEST'; restart: boolean }
  | { type: 'SHUTDOWN_COMPLETE'; restart: boolean }
  | { type: 'FORMAT_C_CORRUPT' }
  | { type: 'SET_WALLPAPER'; wallpaper: XpWallpaperId }
  | { type: 'SET_DIALUP'; status: PcSystemState['dialUpStatus']; speedKbps?: number }
  | { type: 'SAVE_FILE'; file: VirtualFile }
  | { type: 'ADD_GUESTBOOK_POST'; author: string; text: string }
  | { type: 'ADD_TRACK'; title: string; artist: string; seed: number }
  | { type: 'UPDATE_HIGHSCORE'; game: 'snake' | 'arkanoid' | 'minesweeper'; value: number };

export function validateProductKey(key: string): boolean {
  const normalized = key.trim().toUpperCase().replace(/\s+/g, '');
  return /^[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}-[A-Z0-9]{5}$/.test(normalized);
}

export function reducePcState(state: PcSystemState, action: PcAction): PcSystemState {
  switch (action.type) {
    case 'PRESS_POWER': {
      if (state.phase === 'off') {
        return {
          ...state,
          phase: 'bios',
          setupProgress: 0,
          dialUpStatus: 'disconnected',
          dialUpConnectedAt: null,
        };
      }
      return {
        ...state,
        phase: 'off',
        dialUpStatus: 'disconnected',
        dialUpConnectedAt: null,
      };
    }

    case 'PRESS_RESET': {
      if (state.phase === 'off') {
        return {
          ...state,
          phase: 'bios',
          setupProgress: 0,
          dialUpStatus: 'disconnected',
          dialUpConnectedAt: null,
        };
      }
      return {
        ...state,
        phase: 'bios',
        setupProgress: 0,
        dialUpStatus: 'disconnected',
        dialUpConnectedAt: null,
      };
    }

    case 'TOGGLE_MONITOR_POWER': {
      return { ...state, monitorPower: !state.monitorPower };
    }

    case 'TOGGLE_CD_TRAY': {
      if (state.phase === 'off') return state;
      return { ...state, cdTrayOpen: !state.cdTrayOpen };
    }

    case 'INSERT_DISC': {
      return {
        ...state,
        insertedDisc: action.discId,
        cdTrayOpen: false,
      };
    }

    case 'EJECT_DISC': {
      return {
        ...state,
        insertedDisc: null,
        cdTrayOpen: true,
      };
    }

    case 'BIOS_COMPLETE': {
      if (state.phase !== 'bios') return state;
      if (state.insertedDisc === 'winxp') {
        return { ...state, phase: 'boot_cd_prompt' };
      }
      if (!state.osInstalled) {
        return { ...state, phase: 'boot_cd_prompt' };
      }
      return { ...state, phase: 'booting' };
    }

    case 'BOOT_FROM_CD': {
      if (state.insertedDisc !== 'winxp') return state;
      return {
        ...state,
        phase: 'setup_tui_welcome',
        setupProgress: 0,
      };
    }

    case 'SKIP_CD_BOOT': {
      if (state.phase !== 'boot_cd_prompt') return state;
      if (!state.osInstalled) {
        // Stay waiting for bootable CD if OS is missing
        return state;
      }
      return { ...state, phase: 'booting' };
    }

    case 'SETUP_START_FORMAT': {
      if (state.phase !== 'setup_tui_welcome') return state;
      return {
        ...state,
        phase: 'setup_tui_format',
        osInstalled: false,
        setupProgress: 0,
      };
    }

    case 'SETUP_FORMAT_DONE': {
      if (state.phase !== 'setup_tui_format') return state;
      return {
        ...state,
        phase: 'setup_tui_copy',
        setupProgress: 0,
      };
    }

    case 'SETUP_COPY_DONE': {
      if (state.phase !== 'setup_tui_copy') return state;
      return {
        ...state,
        phase: 'setup_gui_install',
        setupProgress: 0,
      };
    }

    case 'SETUP_GUI_INSTALL_DONE': {
      if (state.phase !== 'setup_gui_install') return state;
      return {
        ...state,
        phase: 'setup_gui_oobe',
      };
    }

    case 'SETUP_COMPLETE_OOBE': {
      if (state.phase !== 'setup_gui_oobe') return state;
      const cleanUser = action.userName.trim() || 'Пользователь';
      const cleanComp = action.computerName.trim().toUpperCase() || 'WINXP-2003';
      return {
        ...state,
        phase: 'booting',
        osInstalled: true,
        userName: cleanUser,
        computerName: cleanComp,
        wallpaper: 'bliss',
        installCount: state.installCount + 1,
        dialUpStatus: 'disconnected',
        dialUpConnectedAt: null,
        files: createInitialFiles(cleanUser, true),
      };
    }

    case 'BOOT_COMPLETE': {
      if (state.phase !== 'booting') return state;
      return { ...state, phase: 'login' };
    }

    case 'LOGIN_USER': {
      if (state.phase !== 'login') return state;
      return { ...state, phase: 'desktop' };
    }

    case 'SHUTDOWN_REQUEST': {
      return {
        ...state,
        phase: 'shutting_down',
        dialUpStatus: 'disconnected',
        dialUpConnectedAt: null,
      };
    }

    case 'SHUTDOWN_COMPLETE': {
      return {
        ...state,
        phase: action.restart ? 'bios' : 'off',
      };
    }

    case 'FORMAT_C_CORRUPT': {
      return {
        ...state,
        osInstalled: false,
        phase: 'bios',
        dialUpStatus: 'disconnected',
        dialUpConnectedAt: null,
      };
    }

    case 'SET_WALLPAPER': {
      return { ...state, wallpaper: action.wallpaper };
    }

    case 'SET_DIALUP': {
      return {
        ...state,
        dialUpStatus: action.status,
        dialUpSpeedKbps: action.speedKbps ?? state.dialUpSpeedKbps,
        dialUpConnectedAt: action.status === 'connected' ? Date.now() : null,
      };
    }

    case 'SAVE_FILE': {
      const idx = state.files.findIndex(
        (f) => f.name.toLowerCase() === action.file.name.toLowerCase() && f.folder === action.file.folder,
      );
      const nextFiles = [...state.files];
      if (idx >= 0) {
        nextFiles[idx] = action.file;
      } else {
        nextFiles.unshift(action.file);
      }
      return { ...state, files: nextFiles };
    }

    case 'ADD_GUESTBOOK_POST': {
      const author = action.author.trim() || state.userName;
      const text = action.text.trim();
      if (!text) return state;
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const dateStr = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.2003 ${pad(now.getHours())}:${pad(now.getMinutes())}`;
      return {
        ...state,
        guestbookPosts: [
          { id: `gb-${Date.now()}`, author, date: dateStr, text },
          ...state.guestbookPosts,
        ],
      };
    }

    case 'ADD_TRACK': {
      if (state.downloadedTracks.some((t) => t.title === action.title)) return state;
      return {
        ...state,
        downloadedTracks: [
          ...state.downloadedTracks,
          {
            id: `trk-${Date.now()}`,
            title: action.title,
            artist: action.artist,
            duration: '03:04',
            seed: action.seed,
          },
        ],
      };
    }

    case 'UPDATE_HIGHSCORE': {
      if (action.game === 'snake') {
        return {
          ...state,
          highScores: {
            ...state.highScores,
            snake: Math.max(state.highScores.snake, action.value),
          },
        };
      }
      if (action.game === 'arkanoid') {
        return {
          ...state,
          highScores: {
            ...state.highScores,
            arkanoid: Math.max(state.highScores.arkanoid, action.value),
          },
        };
      }
      const prev = state.highScores.minesweeperBestSec;
      return {
        ...state,
        highScores: {
          ...state.highScores,
          minesweeperBestSec: prev === null ? action.value : Math.min(prev, action.value),
        },
      };
    }

    default:
      return state;
  }
}
