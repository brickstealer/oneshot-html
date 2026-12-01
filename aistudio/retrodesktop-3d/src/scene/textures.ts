import * as THREE from 'three';
import type { DiscId, PcSystemState, XpWindowState } from '../types';
import { VALID_XP_PRODUCT_KEY } from '../os/pcStateMachine';

function configureTexture(tex: THREE.CanvasTexture, anisotropy: number, repeatX = 1, repeatY = 1, isColor = true) {
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodTextures(anisotropy: number, baseHex = '#8d5932', darkHex = '#593318') {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 512;
  colorCanvas.height = 512;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 160; i++) {
    const y = (i / 160) * 512;
    const h = 1.5 + (i % 5);
    ctx.fillStyle = i % 3 === 0 ? darkHex : '#a46c40';
    ctx.globalAlpha = 0.08 + (i % 7) * 0.025;
    ctx.fillRect(0, y, 512, h);

    bctx.fillStyle = i % 2 === 0 ? '#686868' : '#969696';
    bctx.globalAlpha = 0.16;
    bctx.fillRect(0, y, 512, h);
  }

  // Subtle wood grain waves
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = darkHex;
  for (let g = 0; g < 36; g++) {
    ctx.lineWidth = 1 + (g % 2);
    ctx.beginPath();
    const baseY = (g / 36) * 512;
    for (let x = 0; x <= 512; x += 32) {
      const wave = Math.sin(x * 0.018 + g * 0.7) * 5;
      if (x === 0) ctx.moveTo(x, baseY + wave);
      else ctx.lineTo(x, baseY + wave);
    }
    ctx.stroke();
  }

  return {
    map: configureTexture(new THREE.CanvasTexture(colorCanvas), anisotropy, 2, 1, true),
    bumpMap: configureTexture(new THREE.CanvasTexture(bumpCanvas), anisotropy, 2, 1, false),
  };
}

export function createWallpaperTexture(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5c4b3c';
  ctx.fillRect(0, 0, 256, 256);

  // Nostalgic warm vertical stripes with subtle damask weave
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = x % 64 === 0 ? 'rgba(255,232,195,0.06)' : 'rgba(25,16,10,0.08)';
    ctx.fillRect(x, 0, 16, 256);
  }
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = 'rgba(230, 198, 150, 0.05)';
      ctx.beginPath();
      ctx.arc(x + 16, y + 16, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return configureTexture(new THREE.CanvasTexture(c), anisotropy, 6, 4, true);
}

export function createFloorTexture(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e3522';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  for (let row = 0; row < 8; row++) {
    const shade = row % 2 === 0 ? '#573b26' : '#4a311f';
    ctx.fillStyle = shade;
    ctx.fillRect(0, row * plankH, 512, plankH - 2);
    ctx.fillStyle = '#2d1c10';
    ctx.fillRect(0, row * plankH + plankH - 2, 512, 2);
    const seamX = ((row * 173) % 380) + 60;
    ctx.fillRect(seamX, row * plankH, 2, plankH);
  }
  return configureTexture(new THREE.CanvasTexture(c), anisotropy, 4, 4, true);
}

export function createRugTexture(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#6d2c22';
  ctx.fillRect(0, 0, 512, 384);
  ctx.strokeStyle = '#c89b54';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, 472, 344);
  ctx.strokeStyle = '#273b47';
  ctx.lineWidth = 6;
  ctx.strokeRect(40, 40, 432, 304);
  ctx.fillStyle = '#8b3e2f';
  ctx.fillRect(72, 72, 368, 240);
  // Subtle geometric diamond centerpiece
  ctx.fillStyle = '#c99b56';
  ctx.beginPath();
  ctx.moveTo(256, 110);
  ctx.lineTo(350, 192);
  ctx.lineTo(256, 274);
  ctx.lineTo(162, 192);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f4552';
  ctx.beginPath();
  ctx.moveTo(256, 142);
  ctx.lineTo(312, 192);
  ctx.lineTo(256, 242);
  ctx.lineTo(200, 192);
  ctx.closePath();
  ctx.fill();
  return configureTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1, true);
}

export function createCorkboardTexture(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#9c6e44';
  ctx.fillRect(0, 0, 512, 320);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(60,35,15,0.18)' : 'rgba(235,195,140,0.15)';
    ctx.fillRect(Math.random() * 512, Math.random() * 320, 3, 2);
  }

  // 2003 Calendar card
  ctx.fillStyle = '#f8f5ec';
  ctx.fillRect(28, 30, 145, 165);
  ctx.fillStyle = '#b9312a';
  ctx.fillRect(28, 30, 145, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('ДЕКАБРЬ 2003', 38, 54);
  ctx.fillStyle = '#2b2623';
  ctx.font = '12px monospace';
  ctx.fillText('ПН ВТ СР ЧТ ПТ СБ ВС', 34, 82);
  ctx.fillText(' 1  2  3  4  5  6  7', 34, 102);
  ctx.fillText(' 8  9 10 11 12 13 14', 34, 122);
  ctx.fillText('15 16 17 18 19 20 21', 34, 142);
  ctx.fillText('22 23 24 25 26 27 28', 34, 162);
  ctx.fillText('29 30 31', 34, 182);

  // Yellow sticky note with dial-up number
  ctx.save();
  ctx.translate(215, 42);
  ctx.rotate(0.05);
  ctx.fillStyle = '#f6e074';
  ctx.fillRect(0, 0, 128, 118);
  ctx.fillStyle = '#2c261d';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('ИНТЕРНЕТ 56K:', 10, 26);
  ctx.font = '12px monospace';
  ctx.fillText('Тел: 8-800-555', 10, 48);
  ctx.fillText('Лог: user2003', 10, 68);
  ctx.fillText('Пар: ******', 10, 88);
  ctx.fillText('Ночной тариф!', 10, 108);
  ctx.restore();

  // Blue sticky note with XP setup reminder
  ctx.save();
  ctx.translate(362, 55);
  ctx.rotate(-0.07);
  ctx.fillStyle = '#a8d8f0';
  ctx.fillRect(0, 0, 125, 110);
  ctx.fillStyle = '#182c3a';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('Windows XP CD', 10, 25);
  ctx.font = '11px sans-serif';
  ctx.fillText('1. Вставь диск', 10, 48);
  ctx.fillText('2. Нажми Reset', 10, 68);
  ctx.fillText('3. Boot from CD', 10, 88);
  ctx.restore();

  // Retro polaroid-style photo
  ctx.save();
  ctx.translate(205, 180);
  ctx.rotate(-0.04);
  ctx.fillStyle = '#f6f2e8';
  ctx.fillRect(0, 0, 130, 112);
  const sky = ctx.createLinearGradient(0, 10, 0, 82);
  sky.addColorStop(0, '#4479b8');
  sky.addColorStop(1, '#e89d58');
  ctx.fillStyle = sky;
  ctx.fillRect(10, 10, 110, 74);
  ctx.fillStyle = '#263827';
  ctx.fillRect(10, 60, 110, 24);
  ctx.fillStyle = '#332c24';
  ctx.font = '11px sans-serif';
  ctx.fillText('Лето 2003', 38, 102);
  ctx.restore();

  // Pushpins
  const pins = [
    [100, 36, '#d93829'],
    [275, 48, '#2b6cb0'],
    [420, 60, '#d69e2e'],
    [270, 186, '#38a169'],
  ] as const;
  for (const [px, py, col] of pins) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1, true);
}

export function createCdCoverTexture(discId: DiscId, anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (discId === 'winxp') {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#1357c4');
    grad.addColorStop(0.55, '#2b86ea');
    grad.addColorStop(1, '#58b434');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.arc(195, 70, 85, 0, Math.PI * 2);
    ctx.fill();

    // 4-color retro flag motif
    ctx.fillStyle = '#f25022'; ctx.fillRect(26, 30, 24, 24);
    ctx.fillStyle = '#7fba00'; ctx.fillRect(54, 30, 24, 24);
    ctx.fillStyle = '#00a4ef'; ctx.fillRect(26, 58, 24, 24);
    ctx.fillStyle = '#ffb900'; ctx.fillRect(54, 58, 24, 24);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('Windows XP', 24, 134);
    ctx.font = 'bold 17px sans-serif';
    ctx.fillStyle = '#ffe999';
    ctx.fillText('Professional SP2', 24, 160);
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(0, 198, 256, 58);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('BOOTABLE INSTALL CD', 24, 224);
    ctx.font = '12px sans-serif';
    ctx.fillText('Загрузочный диск ОС', 24, 244);
  } else if (discId === 'games2003') {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#2a123b');
    grad.addColorStop(0.6, '#7b1f3b');
    grad.addColorStop(1, '#d96b1f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#ffd633';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('100 ИГР', 24, 86);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('ХИТЫ 2003', 24, 124);
    ctx.font = '13px monospace';
    ctx.fillStyle = '#ffdcb8';
    ctx.fillText('• АРКАДЫ И ГОЛОВОЛОМКИ', 24, 168);
    ctx.fillText('• ЧИТ-КОДЫ И СЕКРЕТЫ', 24, 192);
    ctx.fillText('• ДЕМО-ВЕРСИИ PC', 24, 216);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, '#0f2738');
    grad.addColorStop(1, '#1f6f78');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(128, 128, 76, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('MP3 ХИТЫ', 52, 114);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('192 KBPS • 2003', 46, 148);
    ctx.font = '13px sans-serif';
    ctx.fillText('Для Winamp 2.91', 68, 182);
  }

  return configureTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1, true);
}

export function createNotepadTexture(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f5eedc';
  ctx.fillRect(0, 0, 256, 320);

  // Notebook ruled lines
  ctx.strokeStyle = '#b9cfe5';
  ctx.lineWidth = 1;
  for (let y = 44; y < 310; y += 22) {
    ctx.beginPath();
    ctx.moveTo(12, y);
    ctx.lineTo(244, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#d98880';
  ctx.beginPath();
  ctx.moveTo(36, 0);
  ctx.lineTo(36, 320);
  ctx.stroke();

  ctx.fillStyle = '#243463';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('КЛЮЧ WINDOWS XP:', 44, 62);
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = '#1b2b59';
  ctx.fillText(VALID_XP_PRODUCT_KEY.slice(0, 17), 44, 90);
  ctx.fillText(VALID_XP_PRODUCT_KEY.slice(18), 44, 112);

  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#334155';
  ctx.fillText('Модем 56k: 8-800-555', 44, 154);
  ctx.fillText('Купить чистые CD-R', 44, 178);
  ctx.fillText('Позвонить Димону', 44, 200);
  ctx.fillText('GTA Vice City: PANZER', 44, 244);

  return configureTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1, true);
}

export function createClockTexture(anisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const tex = configureTexture(new THREE.CanvasTexture(canvas), anisotropy, 1, 1, true);
  const draw = () => {
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#140808';
    ctx.fillRect(0, 0, 256, 96);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const sep = now.getSeconds() % 2 === 0 ? ':' : ' ';
    ctx.fillStyle = '#ff2e1f';
    ctx.font = 'bold 62px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${hh}${sep}${mm}`, 128, 52);
    tex.needsUpdate = true;
  };
  draw();
  return { texture: tex, update: draw };
}

export function createFloppyLabelTexture(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f6f4ec';
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 256, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('VERBATIM 1.44 MB HD', 16, 18);
  ctx.fillStyle = '#1f2937';
  ctx.font = '18px sans-serif';
  ctx.fillText('Курсовая_2003.doc', 20, 72);
  ctx.fillText('Драйвер модема', 20, 108);
  return configureTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1, true);
}

export function createSodaCanTexture(anisotropy: number) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 96, 256, 62);
  ctx.fillStyle = '#991b1b';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('RETRO COLA', 22, 138);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('ORIGINAL 2003', 68, 200);
  return configureTexture(new THREE.CanvasTexture(c), anisotropy, 1, 1, true);
}

/**
 * Renders a live, crisp 512x384 representation of the Windows XP PC state
 * onto the 3D CRT monitor's CanvasTexture so the 3D screen stays alive from any angle.
 */
export function renderCrtPreviewCanvas(
  canvas: HTMLCanvasElement,
  pc: PcSystemState,
  windows: XpWindowState[],
  timeSec: number,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  if (!pc.monitorPower || pc.phase === 'off') {
    const grad = ctx.createRadialGradient(w * 0.45, h * 0.42, 20, w * 0.5, h * 0.5, w * 0.65);
    grad.addColorStop(0, '#22282d');
    grad.addColorStop(1, '#0d1013');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    if (pc.monitorPower && pc.phase === 'off') {
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NO SIGNAL', w / 2, h / 2);
      ctx.textAlign = 'left';
    }
    return;
  }

  if (pc.phase === 'bios' || pc.phase === 'boot_cd_prompt') {
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d4d4d8';
    ctx.font = '14px monospace';
    ctx.fillText('Award Modular BIOS v6.00PG', 20, 32);
    ctx.fillText('Intel Pentium 4 CPU 2.40GHz', 20, 56);
    ctx.fillText('Memory Test : 524288K OK', 20, 80);
    ctx.fillText('Primary Master : MAXTOR 40GB HDD', 20, 114);
    ctx.fillText(
      `Secondary Master: SONY CD-ROM [${pc.insertedDisc ? pc.insertedDisc.toUpperCase() : 'EMPTY'}]`,
      20,
      138,
    );
    if (pc.phase === 'boot_cd_prompt') {
      ctx.fillStyle = '#fef08a';
      ctx.fillText(
        pc.insertedDisc === 'winxp'
          ? 'Press any key to boot from CD.....'
          : 'DISK BOOT FAILURE, INSERT SYSTEM DISK',
        20,
        206,
      );
    }
    return;
  }

  if (
    pc.phase === 'setup_tui_welcome' ||
    pc.phase === 'setup_tui_format' ||
    pc.phase === 'setup_tui_copy'
  ) {
    ctx.fillStyle = '#0000aa';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d4d4d8';
    ctx.font = 'bold 15px monospace';
    ctx.fillText('Установка Windows XP Professional', 18, 30);
    ctx.fillRect(18, 38, w - 36, 2);
    ctx.font = '14px monospace';
    ctx.fillStyle = '#ffffff';
    const msg =
      pc.phase === 'setup_tui_welcome'
        ? 'Нажмите ENTER чтобы установить Windows XP'
        : pc.phase === 'setup_tui_format'
          ? 'Форматирование раздела C: (NTFS)...'
          : 'Копирование системных файлов...';
    ctx.fillText(msg, 24, 110);
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(48, 170, w - 96, 30);
    const barW = Math.floor(((Math.sin(timeSec * 2) * 0.5 + 0.5) * 0.7 + 0.25) * (w - 104));
    ctx.fillStyle = '#facc15';
    ctx.fillRect(52, 174, barW, 22);
    return;
  }

  if (pc.phase === 'setup_gui_install' || pc.phase === 'setup_gui_oobe') {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0b3286');
    grad.addColorStop(1, '#3b73d6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Windows XP Professional Setup', 24, 48);
    ctx.fillStyle = '#dbeafe';
    ctx.font = '15px sans-serif';
    ctx.fillText(
      pc.phase === 'setup_gui_install' ? 'Установка устройств и сети...' : 'Настройка учётной записи...',
      24,
      110,
    );
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(24, 150, w - 48, 130);
    ctx.fillStyle = '#1e3a8a';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Удобно устройтесь и откиньтесь', 40, 195);
    ctx.fillText('на спинку кресла...', 40, 222);
    return;
  }

  if (pc.phase === 'booting' || pc.phase === 'shutting_down') {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, h);
    // 4-pane XP logo
    ctx.fillStyle = '#f25022'; ctx.fillRect(216, 86, 34, 34);
    ctx.fillStyle = '#7fba00'; ctx.fillRect(256, 86, 34, 34);
    ctx.fillStyle = '#00a4ef'; ctx.fillRect(216, 126, 34, 34);
    ctx.fillStyle = '#ffb900'; ctx.fillRect(256, 126, 34, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Windows XP', w / 2, 204);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(pc.phase === 'shutting_down' ? 'Завершение работы Windows...' : 'Загрузка...', w / 2, 232);
    ctx.strokeStyle = '#64748b';
    ctx.strokeRect(176, 255, 160, 16);
    const offset = Math.floor((timeSec * 120) % 130);
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(180 + offset, 258, 26, 10);
    ctx.textAlign = 'left';
    return;
  }

  if (pc.phase === 'login') {
    ctx.fillStyle = '#5a7edc';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#00309c';
    ctx.fillRect(0, 0, w, 58);
    ctx.fillRect(0, h - 54, w, 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic bold 28px sans-serif';
    ctx.fillText('Приветствие', 60, h / 2 + 8);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(268, h / 2 - 34, 180, 68);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(280, h / 2 - 22, 44, 44);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(pc.userName, 336, h / 2 + 6);
    return;
  }

  // DESKTOP: Draw wallpaper
  if (pc.wallpaper === 'bliss') {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#2466cc');
    sky.addColorStop(0.6, '#5ca1eb');
    sky.addColorStop(1, '#cbe3fb');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Soft clouds
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(120, 72, 68, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(360, 92, 84, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rolling Bliss hills
    ctx.fillStyle = '#53a52c';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.6);
    ctx.quadraticCurveTo(w * 0.35, h * 0.44, w * 0.72, h * 0.58);
    ctx.quadraticCurveTo(w * 0.88, h * 0.64, w, h * 0.56);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#70bf36';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.quadraticCurveTo(w * 0.48, h * 0.54, w, h * 0.74);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  } else if (pc.wallpaper === 'autumn') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c26d28');
    g.addColorStop(0.55, '#d98a36');
    g.addColorStop(1, '#5e2e16');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (pc.wallpaper === 'space_2003') {
    const g = ctx.createRadialGradient(w * 0.6, h * 0.4, 15, w * 0.5, h * 0.5, w * 0.7);
    g.addColorStop(0, '#312e81');
    g.addColorStop(1, '#090d1f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#e0f2fe';
    for (let i = 0; i < 45; i++) {
      ctx.fillRect((i * 89) % w, (i * 53) % (h - 32), 2, 2);
    }
  } else {
    ctx.fillStyle = '#008080';
    ctx.fillRect(0, 0, w, h);
  }

  // Desktop icons column
  const iconColors = ['#fde047', '#38bdf8', '#f87171', '#a3e635', '#f59e0b', '#c084fc'];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = iconColors[i];
    ctx.fillRect(16, 16 + i * 48, 24, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(12, 43 + i * 48, 34, 6);
  }

  // Open windows preview on 3D CRT
  const visibleWindows = windows.filter((win) => !win.minimized).sort((a, b) => a.zIndex - b.zIndex);
  for (const win of visibleWindows) {
    const sx = Math.round((win.x / 880) * w);
    const sy = Math.round((win.y / 620) * (h - 28));
    const sw = Math.max(120, Math.round((win.w / 880) * w));
    const sh = Math.max(85, Math.round((win.h / 620) * (h - 28)));
    ctx.fillStyle = '#ece9d8';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = '#0055e5';
    ctx.fillRect(sx, sy, sw, 18);
    ctx.fillStyle = '#e04f38';
    ctx.fillRect(sx + sw - 16, sy + 2, 13, 13);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(win.title.slice(0, 22), sx + 6, sy + 13);
    ctx.strokeStyle = '#003c9d';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx, sy, sw, sh);
  }

  // XP Taskbar
  ctx.fillStyle = '#245edb';
  ctx.fillRect(0, h - 28, w, 28);
  ctx.fillStyle = '#3c9b2c';
  ctx.fillRect(0, h - 28, 76, 28);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('Пуск', 18, h - 9);

  // Tray clock
  ctx.fillStyle = '#0f82e6';
  ctx.fillRect(w - 72, h - 28, 72, 28);
  const now = new Date();
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px sans-serif';
  ctx.fillText(
    `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    w - 50,
    h - 10,
  );

  // Subtle CRT scanline sheen
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < h; y += 4) {
    ctx.fillRect(0, y, w, 1);
  }
}
