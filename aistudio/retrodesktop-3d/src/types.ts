export type CameraPreset = 'overview' | 'monitor' | 'tower' | 'lamp' | 'side';

export type InteractionMode = 'grab' | 'orbit';

export type DiscId = 'winxp' | 'games2003' | 'mp3hits';

export type PropId =
  | 'monitor'
  | 'tower'
  | 'keyboard'
  | 'mouse'
  | 'modem'
  | 'lamp'
  | 'speaker_left'
  | 'speaker_right'
  | 'cd_winxp'
  | 'cd_games'
  | 'cd_mp3'
  | 'mug'
  | 'nokia'
  | 'rubik'
  | 'floppy'
  | 'clock'
  | 'notepad'
  | 'soda';

export interface PropSpec {
  id: PropId;
  name: string;
  category: 'hardware' | 'disc' | 'decor';
  mass: number;
  halfExtents: [number, number, number];
  initialPos: [number, number, number];
  initialRotY?: number;
  discId?: DiscId;
  heavy?: boolean;
  description: string;
}

export type PcPhase =
  | 'off'
  | 'bios'
  | 'boot_cd_prompt'
  | 'setup_tui_welcome'
  | 'setup_tui_format'
  | 'setup_tui_copy'
  | 'setup_gui_install'
  | 'setup_gui_oobe'
  | 'booting'
  | 'login'
  | 'desktop'
  | 'shutting_down';

export type DialUpStatus = 'disconnected' | 'dialing' | 'verifying' | 'connected';

export type XpWallpaperId = 'bliss' | 'autumn' | 'classic_teal' | 'space_2003';

export type XpAppId =
  | 'my_computer'
  | 'ie6'
  | 'minesweeper'
  | 'snake'
  | 'arkanoid'
  | 'paint'
  | 'notepad'
  | 'calculator'
  | 'winamp'
  | 'dialup'
  | 'cmd';

export interface VirtualFile {
  id: string;
  name: string;
  folder: 'C:\\Мои документы' | 'C:\\Windows' | 'C:\\Program Files';
  type: 'txt' | 'bmp' | 'exe' | 'mp3';
  content: string;
  sizeKb: number;
  createdAt: string;
}

export interface XpWindowState {
  id: string;
  appId: XpAppId;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minimized: boolean;
  maximized: boolean;
  zIndex: number;
  payload?: Record<string, string>;
}

export interface PcSystemState {
  phase: PcPhase;
  monitorPower: boolean;
  cdTrayOpen: boolean;
  insertedDisc: DiscId | null;
  osInstalled: boolean;
  userName: string;
  computerName: string;
  wallpaper: XpWallpaperId;
  installCount: number;
  setupProgress: number;
  dialUpStatus: DialUpStatus;
  dialUpSpeedKbps: number;
  dialUpConnectedAt: number | null;
  files: VirtualFile[];
  downloadedTracks: { id: string; title: string; artist: string; duration: string; seed: number }[];
  guestbookPosts: { id: string; author: string; date: string; text: string }[];
  highScores: {
    snake: number;
    arkanoid: number;
    minesweeperBestSec: number | null;
  };
}
