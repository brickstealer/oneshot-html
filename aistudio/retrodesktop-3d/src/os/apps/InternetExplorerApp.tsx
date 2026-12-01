import { useEffect, useState } from 'react';
import type { DialUpStatus, XpWallpaperId } from '../../types';
import { retroAudio } from '../../utils/retroAudio';

interface GuestbookPost {
  id: string;
  author: string;
  date: string;
  text: string;
}

interface InternetExplorerAppProps {
  dialUpStatus: DialUpStatus;
  speedKbps: number;
  userName: string;
  guestbookPosts: GuestbookPost[];
  onOpenDialUp: () => void;
  onAddGuestbookPost: (author: string, text: string) => void;
  onApplyWallpaper: (wp: XpWallpaperId) => void;
  onDownloadTrack: (title: string, artist: string, seed: number) => void;
}

const BOOKMARKS = [
  { url: 'http://www.ya2003.ru', label: 'Портал 2003' },
  { url: 'http://games.narod.ru', label: 'Игры и Форум' },
  { url: 'http://xp-themes.ru', label: 'Обои XP' },
  { url: 'http://mp3-club.ru', label: 'MP3 Архив' },
  { url: 'http://space.ru', label: 'Космос 2003' },
];

export function InternetExplorerApp({
  dialUpStatus,
  speedKbps,
  userName,
  guestbookPosts,
  onOpenDialUp,
  onAddGuestbookPost,
  onApplyWallpaper,
  onDownloadTrack,
}: InternetExplorerAppProps) {
  const [urlInput, setUrlInput] = useState('http://www.ya2003.ru');
  const [currentUrl, setCurrentUrl] = useState('http://www.ya2003.ru');
  const [loadPct, setLoadPct] = useState(100);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ title: string; url: string; desc: string }[] | null>(null);
  const [gbAuthor, setGbAuthor] = useState(userName);
  const [gbText, setGbText] = useState('');
  const [downloadToast, setDownloadToast] = useState('');

  const navigate = (targetUrl: string) => {
    const clean = targetUrl.trim().startsWith('http://') ? targetUrl.trim() : `http://${targetUrl.trim()}`;
    setUrlInput(clean);
    setCurrentUrl(clean);
    setSearchResults(null);
    retroAudio.playClick();
    if (dialUpStatus !== 'connected') {
      setLoadPct(100);
      return;
    }
    // Simulate nostalgic 56k progressive loading!
    setLoadPct(12);
  };

  useEffect(() => {
    if (dialUpStatus !== 'connected' || loadPct >= 100) return;
    const id = window.setTimeout(() => {
      setLoadPct((p) => Math.min(100, p + 22));
    }, 160);
    return () => window.clearTimeout(id);
  }, [dialUpStatus, loadPct]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    const index = [
      { title: 'Игры 2003 — Чит-коды GTA Vice City, CS 1.6, Warcraft III', url: 'http://games.narod.ru', desc: 'Лучший игровой портал на Narod.ru, прохождения и живая гостевая книга.' },
      { title: 'Обои и темы для Windows XP — Скачать бесплатно', url: 'http://xp-themes.ru', desc: 'Безмятежность, Осень, Космос 2003 и Классика в разрешении 1024x768.' },
      { title: 'MP3 Клуб 2003 — Скачать ретро-треки для Winamp', url: 'http://mp3-club.ru', desc: 'Синт-музыка и треки 192 kbps. Загрузка по модему 56k за пару секунд!' },
      { title: 'Космос и Наука 2003 — Миссия на Марс', url: 'http://space.ru', desc: 'Новости астрономии, фотографии телескопа Хаббл и марсоходы.' },
    ];
    const matched = q
      ? index.filter((item) => item.title.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q))
      : index;
    setSearchResults(matched.length > 0 ? matched : index);
  };

  const handleGbSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gbText.trim()) return;
    onAddGuestbookPost(gbAuthor, gbText);
    setGbText('');
    retroAudio.playClick();
  };

  const triggerDownload = (label: string, cb: () => void) => {
    cb();
    retroAudio.playClick();
    setDownloadToast(`Загружено по 56k: ${label}`);
    window.setTimeout(() => setDownloadToast(''), 2600);
  };

  return (
    <div className="bg-[#ece9d8] h-full flex flex-col xp-font text-black text-xs">
      {/* IE6 Navigation Bar */}
      <div className="px-2 py-1.5 border-b border-[#aca899] bg-[#f4f2e8] space-y-1.5">
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => navigate('http://www.ya2003.ru')} className="xp-btn px-2 py-0.5">
            Домой
          </button>
          <button type="button" onClick={() => navigate(currentUrl)} className="xp-btn px-2 py-0.5">
            Обновить
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigate(urlInput);
            }}
            className="flex-1 flex items-center gap-1"
          >
            <label htmlFor="ie-address" className="text-[11px] text-[#444] hidden sm:inline">Адрес:</label>
            <input
              id="ie-address"
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              className="flex-1 bg-white border border-[#7f9db9] px-1.5 py-0.5 text-xs xp-mono min-w-0"
            />
            <button type="submit" className="xp-btn px-2 py-0.5 font-semibold">
              Переход
            </button>
          </form>
        </div>

        {/* Favorites / Links strip */}
        <div className="flex flex-wrap items-center gap-1 text-[11px]">
          <span className="text-[#555] mr-1">Ссылки:</span>
          {BOOKMARKS.map((bm) => (
            <button
              key={bm.url}
              type="button"
              onClick={() => navigate(bm.url)}
              className={`px-2 py-0.5 border ${
                currentUrl === bm.url
                  ? 'bg-[#dbeafe] border-[#2563eb] text-[#1e3a8a] font-semibold'
                  : 'bg-white border-[#c2bfb2] hover:bg-[#eef5ff]'
              }`}
            >
              {bm.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Browser Viewport */}
      <div className="flex-1 bg-white overflow-y-auto relative">
        {dialUpStatus !== 'connected' ? (
          <div className="p-6 max-w-md mx-auto">
            <h2 className="text-base font-bold text-[#1e3a8a] mb-2">
              Невозможно отобразить страницу
            </h2>
            <p className="text-xs text-[#333] mb-3 leading-relaxed">
              Компьютер не подключён к телефонной линии. Для выхода в Интернет 2003 года необходимо установить Dial-Up соединение через внешний модем 56k.
            </p>
            <hr className="my-3 border-[#d4d0c8]" />
            <button
              type="button"
              onClick={onOpenDialUp}
              className="xp-btn px-4 py-1.5 font-bold text-[#003c9d]"
            >
              Подключиться через модем 56k...
            </button>
          </div>
        ) : (
          <div
            className="p-4 transition-all duration-150"
            style={{
              clipPath: loadPct < 100 ? `inset(0 0 ${100 - loadPct}% 0)` : 'none',
            }}
          >
            {downloadToast && (
              <div className="mb-3 bg-[#dcfce7] border border-[#16a34a] text-[#14532d] px-3 py-1.5 font-semibold">
                {downloadToast}
              </div>
            )}

            {currentUrl.includes('games.narod.ru') ? (
              <div className="space-y-3">
                <div className="bg-[#1e1b4b] text-[#fde047] p-3 border-2 border-[#4338ca]">
                  <div className="text-lg font-bold">GAMES.NAROD.RU — Клуб геймеров 2003</div>
                  <div className="text-[11px] text-[#c7d2fe]">Коды, секреты и живая гостевая книга</div>
                </div>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <div className="border border-[#cbd5e1] p-2.5 bg-[#f8fafc]">
                    <div className="font-bold text-[#991b1b] mb-1">Хиты декабря 2003:</div>
                    <ul className="list-disc pl-4 space-y-1 text-[11px]">
                      <li>GTA: Vice City — код на танк: <b>PANZER</b></li>
                      <li>Warcraft III: Frozen Throne — золото: <b>greedisgood</b></li>
                      <li>Counter-Strike 1.6 — серверы локалки открыты!</li>
                      <li>Need for Speed: Underground — дрифт на Skyline</li>
                    </ul>
                  </div>
                  <div className="border border-[#cbd5e1] p-2.5 bg-[#fffbeb]">
                    <div className="font-bold text-[#92400e] mb-1">Оставить запись в Гостевой:</div>
                    <form onSubmit={handleGbSubmit} className="space-y-1.5">
                      <input
                        type="text"
                        value={gbAuthor}
                        onChange={(e) => setGbAuthor(e.target.value)}
                        placeholder="Ваш ник"
                        className="w-full border border-[#94a3b8] px-1.5 py-0.5 text-xs bg-white"
                      />
                      <textarea
                        value={gbText}
                        onChange={(e) => setGbText(e.target.value)}
                        placeholder="Напишите сообщение..."
                        rows={2}
                        className="w-full border border-[#94a3b8] px-1.5 py-0.5 text-xs bg-white resize-none"
                      />
                      <button type="submit" className="xp-btn px-3 py-0.5 font-bold">
                        Отправить
                      </button>
                    </form>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="font-bold text-[#1e3a8a]">Последние сообщения ({guestbookPosts.length}):</div>
                  {guestbookPosts.map((post) => (
                    <div key={post.id} className="border border-[#d4d0c8] bg-[#fafaf9] p-2">
                      <div className="flex justify-between text-[10px] text-[#64748b] mb-0.5">
                        <strong className="text-[#1d4ed8]">{post.author}</strong>
                        <span>{post.date}</span>
                      </div>
                      <div className="text-xs text-[#111]">{post.text}</div>
                    </div>
                  ))}
                </div>
              </div>
            ) : currentUrl.includes('xp-themes.ru') ? (
              <div className="space-y-3">
                <div className="bg-gradient-to-r from-[#0369a1] to-[#15803d] text-white p-3">
                  <div className="text-base font-bold">XP-THEMES.RU — Обои для рабочего стола</div>
                  <div className="text-[11px] opacity-90">Нажмите «Установить обои», чтобы сразу применить их в Windows XP</div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      { id: 'bliss', name: 'Безмятежность (Bliss)', bg: 'linear-gradient(180deg,#2563eb 50%,#58a52a 50%)' },
                      { id: 'autumn', name: 'Золотая осень 2003', bg: 'linear-gradient(180deg,#ea580c,#7c2d12)' },
                      { id: 'space_2003', name: 'Туманность Андромеды', bg: 'radial-gradient(circle,#4338ca,#090d1f)' },
                      { id: 'classic_teal', name: 'Классика Windows 98', bg: '#008080' },
                    ] as { id: XpWallpaperId; name: string; bg: string }[]
                  ).map((item) => (
                    <div key={item.id} className="border border-[#cbd5e1] p-2 bg-[#f8fafc]">
                      <div className="h-16 mb-2 border border-[#64748b]" style={{ background: item.bg }} />
                      <div className="font-semibold mb-1.5">{item.name}</div>
                      <button
                        type="button"
                        onClick={() => triggerDownload(item.name, () => onApplyWallpaper(item.id))}
                        className="xp-btn px-2.5 py-0.5 w-full font-semibold"
                      >
                        Установить обои
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : currentUrl.includes('mp3-club.ru') ? (
              <div className="space-y-3">
                <div className="bg-[#0f172a] text-[#4ade80] p-3 border border-[#334155]">
                  <div className="text-base font-bold xp-mono">MP3-CLUB.RU // АРХИВ ДЛЯ WINAMP</div>
                  <div className="text-[11px] text-[#94a3b8]">Нажмите «Скачать» — трек добавится в ваш плейлист Winamp!</div>
                </div>
                {[
                  { title: 'Кибер-Ночь 2003 (Club Mix)', artist: 'DJ Vektor', seed: 4 },
                  { title: 'Звёздный модем (Ambient)', artist: 'CosmoSynth', seed: 2 },
                  { title: 'Вечерний ICQ-бит', artist: 'UIN 104920', seed: 3 },
                ].map((tr) => (
                  <div
                    key={tr.title}
                    className="flex items-center justify-between gap-2 border border-[#cbd5e1] p-2.5 bg-[#f8fafc]"
                  >
                    <div>
                      <div className="font-bold text-[#1e293b]">{tr.artist} — {tr.title}</div>
                      <div className="text-[10px] text-[#64748b]">MP3 · 192 kbps · 3.1 МБ</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        triggerDownload(tr.title, () => onDownloadTrack(tr.title, tr.artist, tr.seed))
                      }
                      className="xp-btn px-3 py-1 font-semibold shrink-0"
                    >
                      Скачать в Winamp
                    </button>
                  </div>
                ))}
              </div>
            ) : currentUrl.includes('space.ru') ? (
              <div className="space-y-3">
                <div className="bg-[#090d1f] text-white p-3">
                  <div className="text-base font-bold text-[#38bdf8]">SPACE.RU — Новости космонавтики (2003)</div>
                  <div className="text-[11px] text-[#94a3b8]">Марсоходы Spirit и Opportunity приближаются к Красной планете!</div>
                </div>
                <p className="leading-relaxed text-xs">
                  В январе 2004 года два марсохода совершат посадку на Марс. Тем временем на МКС работает 8-я основная экспедиция, а любители астрономии наблюдали великое противостояние Марса — планета подошла к Земле ближе всего за последние 60 тысяч лет.
                </p>
                <div className="bg-[#eff6ff] border border-[#93c5fd] p-2.5 text-[11px]">
                  <b>Совет:</b> Установите космические обои на{' '}
                  <button type="button" onClick={() => navigate('http://xp-themes.ru')} className="underline text-[#1d4ed8]">
                    xp-themes.ru
                  </button>
                  .
                </div>
              </div>
            ) : (
              /* Default: Портал и Поиск 2003 */
              <div className="space-y-4">
                <div className="border-b-2 border-[#dc2626] pb-2 flex items-baseline justify-between">
                  <div>
                    <span className="text-xl font-bold text-[#dc2626]">Я</span>
                    <span className="text-xl font-bold text-[#111]">.Портал 2003</span>
                  </div>
                  <span className="text-[11px] text-[#64748b]">Москва: −4°C, снег · Доллар: 29,74 руб.</span>
                </div>

                <form onSubmit={handleSearch} className="flex gap-1.5 bg-[#fef9c3] border border-[#eab308] p-2.5">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Найдётся всё в 2003 году (игры, обои, mp3)..."
                    className="flex-1 bg-white border border-[#94a3b8] px-2 py-1 text-xs"
                  />
                  <button type="submit" className="xp-btn px-4 py-1 font-bold">
                    Найти
                  </button>
                </form>

                {searchResults ? (
                  <div className="space-y-2">
                    <div className="font-bold text-[#333]">Результаты поиска:</div>
                    {searchResults.map((res) => (
                      <div key={res.url} className="border-b border-[#e5e7eb] pb-2">
                        <button
                          type="button"
                          onClick={() => navigate(res.url)}
                          className="text-sm font-bold text-[#1d4ed8] underline text-left"
                        >
                          {res.title}
                        </button>
                        <div className="text-[10px] text-[#15803d]">{res.url}</div>
                        <div className="text-xs text-[#374151]">{res.desc}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="border border-[#cbd5e1] p-2.5 bg-[#f8fafc]">
                      <div className="font-bold text-[#1e3a8a] mb-1.5">Каталог сайтов Рунета:</div>
                      <ul className="space-y-1.5">
                        {BOOKMARKS.slice(1).map((bm) => (
                          <li key={bm.url}>
                            <button
                              type="button"
                              onClick={() => navigate(bm.url)}
                              className="text-[#1d4ed8] underline font-semibold"
                            >
                              {bm.label}
                            </button>{' '}
                            <span className="text-[#64748b] text-[10px]">({bm.url})</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="border border-[#cbd5e1] p-2.5 bg-[#f8fafc]">
                      <div className="font-bold text-[#1e3a8a] mb-1.5">Новости дня (2003):</div>
                      <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#334155]">
                        <li>Windows XP SP2 готовится к выходу — повышена безопасность сети.</li>
                        <li>Популярность Dial-Up 56k бьёт рекорды в ночные часы.</li>
                        <li>В игровых клубах стартовали турниры по Counter-Strike 1.6.</li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* IE6 Status bar */}
      <div className="px-2 py-0.5 border-t border-[#aca899] bg-[#ece9d8] flex items-center justify-between text-[11px] text-[#444]">
        <span>
          {dialUpStatus !== 'connected'
            ? 'Автономный режим (модем не подключён)'
            : loadPct < 100
              ? `Загрузка страницы (${loadPct}%)...`
              : `Готово · ${speedKbps.toFixed(1)} Кбит/с`}
        </span>
        <span>Зона: Интернет</span>
      </div>
    </div>
  );
}
