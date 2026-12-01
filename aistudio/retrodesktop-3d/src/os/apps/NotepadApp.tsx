import { useState } from 'react';
import type { VirtualFile } from '../../types';
import { retroAudio } from '../../utils/retroAudio';

interface NotepadAppProps {
  files: VirtualFile[];
  initialFileId?: string;
  onSaveFile: (name: string, content: string) => void;
}

export function NotepadApp({ files, initialFileId, onSaveFile }: NotepadAppProps) {
  const txtFiles = files.filter((f) => f.type === 'txt');
  const initial = txtFiles.find((f) => f.id === initialFileId) ?? txtFiles[0];
  const [fileName, setFileName] = useState(initial?.name ?? 'заметка.txt');
  const [content, setContent] = useState(initial?.content ?? '');
  const [notice, setNotice] = useState('');

  const handleSave = () => {
    const cleanName = fileName.trim() || 'безымянный.txt';
    const finalName = cleanName.endsWith('.txt') ? cleanName : `${cleanName}.txt`;
    setFileName(finalName);
    onSaveFile(finalName, content);
    retroAudio.playClick();
    setNotice(`Сохранено в C:\\Мои документы\\${finalName}`);
    window.setTimeout(() => setNotice(''), 2500);
  };

  const handleLoad = (id: string) => {
    const found = txtFiles.find((f) => f.id === id);
    if (!found) return;
    setFileName(found.name);
    setContent(found.content);
    retroAudio.playClick();
  };

  return (
    <div className="bg-[#ece9d8] h-full flex flex-col xp-font text-black text-xs">
      <div className="flex flex-wrap items-center gap-1.5 px-2 py-1 border-b border-[#aca899] bg-[#f4f2e8]">
        <label className="sr-only" htmlFor="notepad-file-select">Открыть файл</label>
        <select
          id="notepad-file-select"
          value={txtFiles.find((f) => f.name === fileName)?.id ?? ''}
          onChange={(e) => handleLoad(e.target.value)}
          className="bg-white border border-[#7f9db9] px-1.5 py-0.5 text-xs max-w-[155px]"
        >
          <option value="">Открыть файл...</option>
          {txtFiles.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="notepad-filename">Имя файла</label>
        <input
          id="notepad-filename"
          type="text"
          value={fileName}
          onChange={(e) => setFileName(e.target.value)}
          className="bg-white border border-[#7f9db9] px-1.5 py-0.5 text-xs w-36"
          placeholder="имя_файла.txt"
        />
        <button type="button" onClick={handleSave} className="xp-btn px-2.5 py-0.5 font-semibold">
          Сохранить
        </button>
        <button
          type="button"
          onClick={() => {
            setFileName('новая_заметка.txt');
            setContent('');
          }}
          className="xp-btn px-2 py-0.5"
        >
          Новый
        </button>
      </div>

      <textarea
        aria-label="Текст документа в Блокноте"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="flex-1 w-full bg-white text-black p-2.5 xp-mono text-xs resize-none outline-none leading-relaxed"
        spellCheck={false}
      />

      <div className="px-2 py-1 border-t border-[#aca899] bg-[#ece9d8] flex items-center justify-between text-[11px] text-[#444]">
        <span>{notice || `Файл: C:\\Мои документы\\${fileName}`}</span>
        <span className="tabular-nums">Символов: {content.length}</span>
      </div>
    </div>
  );
}
