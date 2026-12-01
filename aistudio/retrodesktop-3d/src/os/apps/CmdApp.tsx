import { useState } from 'react';
import type { DialUpStatus, VirtualFile } from '../../types';

interface CmdAppProps {
  computerName: string;
  userName: string;
  dialUpStatus: DialUpStatus;
  files: VirtualFile[];
  onRestartPc: () => void;
  onFormatC: () => void;
}

export function CmdApp({
  computerName,
  userName,
  dialUpStatus,
  files,
  onRestartPc,
  onFormatC,
}: CmdAppProps) {
  const [lines, setLines] = useState<string[]>([
    'Microsoft Windows XP [Версия 5.1.2600]',
    '(С) Корпорация Майкрософт, 1985-2001.',
    '',
    'Введите HELP для списка команд.',
  ]);
  const [input, setInput] = useState('');
  const [greenText, setGreenText] = useState(false);

  const runCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = input.trim();
    const cmd = raw.toLowerCase();
    setInput('');
    if (!raw) return;

    const promptLine = `C:\\Documents and Settings\\${userName}>${raw}`;

    if (cmd === 'cls') {
      setLines([]);
      return;
    }

    let out: string[] = [];
    if (cmd === 'help') {
      out = [
        'Доступные команды:',
        '  DIR         — список файлов в Моих документах',
        '  VER         — версия Windows XP',
        '  IPCONFIG    — параметры сети и модема 56k',
        '  PING ya2003.ru — проверка соединения',
        '  COLOR 0A    — включить зелёный режим матрицы',
        '  SHUTDOWN -R — перезагрузить компьютер',
        '  FORMAT C:   — стереть диск C: (потребуется диск XP!)',
        '  CLS         — очистить экран',
      ];
    } else if (cmd === 'ver') {
      out = [`Microsoft Windows XP Professional [5.1.2600] — Хост: ${computerName}`];
    } else if (cmd === 'dir') {
      out = [
        ' Содержимое папки C:\\Мои документы',
        ...files
          .filter((f) => f.folder === 'C:\\Мои документы')
          .map((f) => `  ${f.createdAt}   ${String(f.sizeKb * 1024).padStart(9, ' ')}  ${f.name}`),
      ];
    } else if (cmd === 'ipconfig') {
      out =
        dialUpStatus === 'connected'
          ? [
              'Адаптер PPP РОЛ 56k Dial-Up:',
              '  IP-адрес . . . . . . . . : 195.14.50.203',
              '  Маска подсети . . . . .  : 255.255.255.255',
              '  Основной шлюз . . . . .  : 195.14.50.1',
            ]
          : ['Среда передачи недоступна — модем 56k не подключён.'];
    } else if (cmd.startsWith('ping')) {
      out =
        dialUpStatus === 'connected'
          ? [
              'Обмен пакетами по 32 байт:',
              'Ответ от 195.14.50.10: число байт=32 время=148мс TTL=56',
              'Ответ от 195.14.50.10: число байт=32 время=162мс TTL=56',
              'Потеряно = 0 (0% потерь)',
            ]
          : ['При проверке связи не удалось обнаружить узел. Подключите модем 56k.'];
    } else if (cmd === 'color 0a') {
      setGreenText(true);
      out = ['Включена зелёная палитра консоли.'];
    } else if (cmd === 'shutdown -r' || cmd === 'reboot') {
      onRestartPc();
      return;
    } else if (cmd === 'format c:') {
      onFormatC();
      return;
    } else {
      out = [`"${raw}" не является внутренней или внешней командой.`];
    }

    setLines((prev) => [...prev, promptLine, ...out, '']);
  };

  return (
    <div
      className={`bg-black h-full flex flex-col p-2.5 xp-mono text-xs ${
        greenText ? 'text-[#4ade80]' : 'text-[#e4e4e7]'
      }`}
    >
      <div className="flex-1 overflow-y-auto whitespace-pre-wrap leading-relaxed">
        {lines.map((line, i) => (
          <div key={i}>{line || '\u00A0'}</div>
        ))}
      </div>
      <form onSubmit={runCommand} className="flex items-center gap-1 pt-1 border-t border-[#27272a]">
        <span className="shrink-0">C:\&gt;</span>
        <input
          aria-label="Ввод команды командной строки"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 bg-transparent outline-none text-inherit"
          autoFocus
        />
      </form>
    </div>
  );
}
