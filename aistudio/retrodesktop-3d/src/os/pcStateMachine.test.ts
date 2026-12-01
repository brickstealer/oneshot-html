import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialPcState,
  reducePcState,
  VALID_XP_PRODUCT_KEY,
  validateProductKey,
} from './pcStateMachine';

test('PC starts on Windows XP desktop and toggles power cleanly', () => {
  let state = createInitialPcState();
  assert.equal(state.phase, 'desktop');
  assert.equal(state.osInstalled, true);

  state = reducePcState(state, { type: 'PRESS_POWER' });
  assert.equal(state.phase, 'off');

  state = reducePcState(state, { type: 'PRESS_POWER' });
  assert.equal(state.phase, 'bios');
});

test('Inserting Windows XP CD, rebooting, and reinstalling wipes C: and updates userName', () => {
  let state = createInitialPcState();
  const initialFileCount = state.files.length;
  assert.ok(initialFileCount >= 5);

  // Insert Windows XP Setup CD and hit Reset
  state = reducePcState(state, { type: 'INSERT_DISC', discId: 'winxp' });
  assert.equal(state.insertedDisc, 'winxp');
  assert.equal(state.cdTrayOpen, false);

  state = reducePcState(state, { type: 'PRESS_RESET' });
  assert.equal(state.phase, 'bios');

  state = reducePcState(state, { type: 'BIOS_COMPLETE' });
  assert.equal(state.phase, 'boot_cd_prompt');

  state = reducePcState(state, { type: 'BOOT_FROM_CD' });
  assert.equal(state.phase, 'setup_tui_welcome');

  state = reducePcState(state, { type: 'SETUP_START_FORMAT' });
  assert.equal(state.phase, 'setup_tui_format');
  assert.equal(state.osInstalled, false);

  state = reducePcState(state, { type: 'SETUP_FORMAT_DONE' });
  assert.equal(state.phase, 'setup_tui_copy');

  state = reducePcState(state, { type: 'SETUP_COPY_DONE' });
  assert.equal(state.phase, 'setup_gui_install');

  state = reducePcState(state, { type: 'SETUP_GUI_INSTALL_DONE' });
  assert.equal(state.phase, 'setup_gui_oobe');

  state = reducePcState(state, {
    type: 'SETUP_COMPLETE_OOBE',
    userName: 'Дмитрий',
    computerName: 'RETRO-XP',
  });
  assert.equal(state.phase, 'booting');
  assert.equal(state.osInstalled, true);
  assert.equal(state.userName, 'Дмитрий');
  assert.equal(state.computerName, 'RETRO-XP');
  assert.equal(state.installCount, 1);

  state = reducePcState(state, { type: 'BOOT_COMPLETE' });
  assert.equal(state.phase, 'login');

  state = reducePcState(state, { type: 'LOGIN_USER' });
  assert.equal(state.phase, 'desktop');
  assert.ok(state.files.some((f) => f.content.includes('Дмитрий')));
});

test('Product key validation enforces 5x5 Windows XP format', () => {
  assert.equal(validateProductKey(VALID_XP_PRODUCT_KEY), true);
  assert.equal(validateProductKey('12345-ABCDE'), false);
  assert.equal(validateProductKey(''), false);
});

test('56k Dial-Up connects and resets on power off', () => {
  let state = createInitialPcState();
  state = reducePcState(state, { type: 'SET_DIALUP', status: 'connected', speedKbps: 52.0 });
  assert.equal(state.dialUpStatus, 'connected');
  assert.equal(state.dialUpSpeedKbps, 52.0);

  state = reducePcState(state, { type: 'PRESS_POWER' });
  assert.equal(state.dialUpStatus, 'disconnected');
});
