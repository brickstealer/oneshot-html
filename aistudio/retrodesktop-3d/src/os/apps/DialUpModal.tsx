import { useEffect, useState } from 'react';
import type { DialUpStatus } from '../../types';
import { retroAudio } from '../../utils/retroAudio';

interface DialUpModalProps {
  status: DialUpStatus;
  speedKbps: number;
  onStatusChange: (status: DialUpStatus, speedKbps?: number) => void;
  onOpenBrowser: () => void;
}

export function DialUpModal({
  status,
  speedKbps,
  onStatusChange,
  onOpenBrowser,
}: DialUpModalProps) {
  const [phone, setPhone] = useState('8-800-555-2003');
  const [login, setLogin] = useState('user2003');
  const [logLine, setLogLine] = useState('Готов к набору номера через USRobotics 56K FaxModem.');

  useEffect(() => {
    if (status === 'connected') {
      setLogLine(`Подключено на скорости ${speedKbps.toFixed(1)} Кбит/с (Протокол V.90)`);
    } else if (status === 'disconnected') {
      setLogLine('Линия свободна. Нажмите «Вызов» для подключения к Интернету 56k.');
    }
  }, [status, speedKbps]);

  const handleDial = () => {
    if (status === 'dialing' || status === 'verifying') return;
    onStatusChange('dialing');
    setLogLine(`Набор номера ${phone}... (слушайте модем!)`);
    retroAudio.playDialUpHandshake();

    window.setTimeout(() => {
      onStatusChange('verifying');
      setLogLine('Согласование протокола V.90 / Проверка имени и пароля...');
    }, 2400);

    window.setTimeout(() => {
      const speed = Number((46.6 + Math.random() * 6.8).toFixed(1));
      onStatusChange('connected', speed);
      setLogLine(`Подключено! Скорость: ${speed} Кбит/с`);
    }, 4600);
  };

  const handleDisconnect = () => {
    retroAudio.stopDialUp();
    retroAudio.playClick();
    onStatusChange('disconnected');
  };

  return (
    <div className="bg-[#ece9d8] h-full flex flex-col justify-between p-3 xp-font text-black text-xs">
      <div>
        <div className="bg-gradient-to-r from-[#0b47a9] to-[#2c7be5] text-white px-3 py-2 mb-3 flex items-center justify-between">
          <div>
            <div className="font-bold text-sm">Удалённый доступ к сети (Dial-Up 56k)</div>
            <div className="text-[11px] text-[#dbeafe]">Провайдер «РОЛ / МТУ-Интел 2003»</div>
          </div>
          <span className="text-xl" aria-hidden="true">📞</span>
        </div>

        <div className="space-y-2 mb-3">
          <div className="grid grid-cols-[110px_1fr] items-center gap-2">
            <label htmlFor="dialup-login" className="text-right">Пользователь:</label>
            <input
              id="dialup-login"
              type="text"
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              disabled={status !== 'disconnected'}
              className="bg-white border border-[#7f9db9] px-2 py-1 text-xs"
            />
          </div>
          <div className="grid grid-cols-[110px_1fr] items-center gap-2">
            <label htmlFor="dialup-pass" className="text-right">Пароль:</label>
            <input
              id="dialup-pass"
              type="password"
              defaultValue="nostalgia2003"
              disabled={status !== 'disconnected'}
              className="bg-white border border-[#7f9db9] px-2 py-1 text-xs"
            />
          </div>
          <div className="grid grid-cols-[110px_1fr] items-center gap-2">
            <label htmlFor="dialup-phone" className="text-right">Номер набора:</label>
            <input
              id="dialup-phone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={status !== 'disconnected'}
              className="bg-white border border-[#7f9db9] px-2 py-1 text-xs xp-mono"
            />
          </div>
        </div>

        <div className="bg-white border border-[#7f9db9] p-2.5 text-[11px] leading-relaxed">
          <div className="font-semibold text-[#003c9d] mb-1">Состояние модема:</div>
          <div className="xp-mono text-[#111]">{logLine}</div>
          {(status === 'dialing' || status === 'verifying') && (
            <div className="w-full h-2.5 bg-[#e5e7eb] border border-[#9ca3af] mt-2 overflow-hidden">
              <div
                className="h-full bg-[#2563eb] transition-all duration-500"
                style={{ width: status === 'dialing' ? '45%' : '85%' }}
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#c5c2b4]">
        {status === 'connected' ? (
          <>
            <button
              type="button"
              onClick={onOpenBrowser}
              className="xp-btn px-3 py-1 font-bold text-[#003c9d]"
            >
              Открыть Internet Explorer 6
            </button>
            <button
              type="button"
              onClick={handleDisconnect}
              className="xp-btn px-3 py-1 font-semibold text-[#991b1b]"
            >
              Отключить
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={handleDial}
            disabled={status === 'dialing' || status === 'verifying'}
            className="xp-btn px-4 py-1 font-bold disabled:opacity-60"
          >
            {status === 'disconnected' ? 'Вызов (Подключиться 56k)' : 'Соединение...'}
          </button>
        )}
      </div>
    </div>
  );
}
