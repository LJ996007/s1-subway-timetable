import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, ChevronUp, Smartphone, X } from 'lucide-react';
import {
  S1_TIMETABLE,
  getDayType,
  getNextTrain,
  formatTime,
  getTimePeriodLabel,
  type DayType,
} from './data/timetable';
import { createGlass, type GlassController, type GlassOptions } from './lib/liquid-glass.js';
import { StationSwitch } from './components/StationSwitch';
import type { StationOption } from './components/StationSwitch';
import {
  THEMES,
  THEME_STORAGE_KEY,
  getThemeDef,
  readSavedTheme,
  type ThemeId,
} from './themes';
import './App.css';

type StationId = string;
type Direction = 'toApplePark' | 'toStoneFactory';

interface Station extends StationOption {
  id: StationId;
  name: string;
  direction: Direction;
  directionLabel: string;
}

interface TrainInfo {
  time: string;
  waitTime: string;
  minutes: number;
  trainNumber: number;
  missedWaitTime: string;
  nextTrainAt: number;
}

const STATIONS: Station[] = [
  { id: 'jinanqiao', name: '金安桥站', direction: 'toStoneFactory', directionLabel: '往石厂方向' },
  { id: 'qiaohuying', name: '桥户营站', direction: 'toApplePark', directionLabel: '往苹果园方向' },
];

/**
 * 四套主题共用的主卡透镜参数（中央平坦，只在镜缘弯折）。
 * 几何与光学完全一致 → 位移图只生成一次并命中缓存；换肤时无需重建滤镜，
 * 颜色与气质差异全部交给各主题的 tint、镜缘和背景艺术。
 */
const HERO_OPTICS: GlassOptions = {
  refraction: 17,
  bezel: 0.22,
  curvature: 4,
  ior: 1.5,
  chroma: 0.12,
  blur: 1.05,
  specular: 0.55,
  specularWidth: 1.4,
};

// 默认站点：早上（4:00–12:00）打开 → 桥户营站；其余时间 → 金安桥站
function getDefaultStation(now: Date): StationId {
  const hour = now.getHours();
  return hour >= 4 && hour < 12 ? 'qiaohuying' : 'jinanqiao';
}

function formatWaitTime(waitMinutes: number): string {
  if (waitMinutes < 1) return '即将到站';
  if (waitMinutes < 60) return `${waitMinutes} 分钟`;
  const hours = Math.floor(waitMinutes / 60);
  const mins = waitMinutes % 60;
  return mins === 0 ? `${hours} 小时` : `${hours} 小时 ${mins} 分钟`;
}

function formatClock(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

function getWaitLevel(minutes: number) {
  if (minutes <= 2) return { level: '很快' };
  if (minutes <= 5) return { level: '较快' };
  if (minutes <= 10) return { level: '正常' };
  return { level: '较久' };
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

/* --------------------------------------------------------------------------
   每个主题的背景艺术。会同时画在页面背景与主卡的“对齐副本”里，
   副本才是被真实折射弯折的像素；正文/数字永远留在清晰的图层上。
   -------------------------------------------------------------------------- */
function WallArt({ theme }: { theme: ThemeId }) {
  if (theme === 'obsidian') {
    return (
      <>
        <div className="obs-glow" />
        <div className="obs-s1" aria-hidden="true">S1</div>
        <div className="obs-dial" />
        <div className="obs-vignette" />
      </>
    );
  }
  if (theme === 'porcelain') {
    return (
      <>
        <div className="por-warm" />
        <div className="por-sun" />
        <div className="por-ring" />
        <div className="por-s1" aria-hidden="true">S1</div>
        <svg className="por-route" viewBox="0 0 390 844" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M-20 742 C 80 742 112 704 196 706 S 304 738 420 632" stroke="#B3472C" strokeWidth="1.4" opacity=".55" />
          <path d="M-20 754 C 86 754 116 714 198 716 S 308 748 420 646" stroke="#9A6238" strokeWidth="1" opacity=".32" />
          <circle cx="58" cy="731" r="3.2" fill="#B3472C" opacity=".7" />
          <circle cx="156" cy="706" r="3.2" fill="#B3472C" opacity=".7" />
          <circle cx="262" cy="712" r="3.2" fill="#B3472C" opacity=".7" />
          <circle cx="354" cy="678" r="3.2" fill="#B3472C" opacity=".7" />
          <circle cx="58" cy="731" r="6.5" stroke="#B3472C" strokeWidth="1" opacity=".35" />
          <circle cx="156" cy="706" r="6.5" stroke="#B3472C" strokeWidth="1" opacity=".35" />
        </svg>
      </>
    );
  }
  if (theme === 'heritage') {
    return (
      <>
        <div className="her-glow" />
        <div className="her-fan" />
        <div className="her-s1" aria-hidden="true">S1</div>
        <div className="her-arc" />
        <div className="her-vignette" />
      </>
    );
  }
  return (
    <>
      <div className="tit-glow" />
      <div className="tit-streaks" />
      <div className="tit-s1" aria-hidden="true">S1</div>
      <div className="tit-ring" />
      <div className="tit-vignette" />
    </>
  );
}

function App() {
  const [selectedStation, setSelectedStation] = useState<StationId>(() => getDefaultStation(new Date()));
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [showInstallHint, setShowInstallHint] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [theme, setTheme] = useState<ThemeId>(() => readSavedTheme());
  const [themeSheetOpen, setThemeSheetOpen] = useState(false);

  const appShellRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const refractRef = useRef<HTMLDivElement>(null);
  const themeTriggerRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const glassRef = useRef<GlassController | null>(null);
  const pendingThemeTimerRef = useRef<number | null>(null);
  const pendingThemeValueRef = useRef<ThemeId | null>(null);

  const themeDef = getThemeDef(theme);

  // 主题写入 <html> / <body>：状态栏、overscroll 背景、地址栏颜色一起切换
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    const def = getThemeDef(theme);
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute('content', def.metaColor);
    const statusBar = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-status-bar-style"]');
    // 瓷白朱砂是浅色主题：独立模式用深色文字状态栏，其余三套继续透明叠加
    if (statusBar) statusBar.setAttribute('content', theme === 'porcelain' ? 'default' : 'black-translucent');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // 存储不可用时仍然允许本次切换
    }
  }, [theme]);

  // 卸载时丢弃还没落地的延迟主题切换
  useEffect(() => () => {
    if (pendingThemeTimerRef.current !== null) window.clearTimeout(pendingThemeTimerRef.current);
  }, []);

  // 打开面板时聚焦面板容器（不把焦点环画在关闭键上，键盘 Tab 仍可直接操作），Esc 可关闭
  useEffect(() => {
    if (!themeSheetOpen) return;
    const raf = requestAnimationFrame(() => sheetRef.current?.focus({ preventScroll: true }));
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setThemeSheetOpen(false);
        themeTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [themeSheetOpen]);

  const closeThemeSheet = () => {
    setThemeSheetOpen(false);
    requestAnimationFrame(() => themeTriggerRef.current?.focus({ preventScroll: true }));
  };

  // 先把面板收起并把这一帧交给浏览器绘制，下一拍再换皮肤：
  // 点击立刻有反馈，主题重绘不会堵在收起动画的同一帧里。
  const chooseTheme = (next: ThemeId) => {
    setThemeSheetOpen(false);
    requestAnimationFrame(() => themeTriggerRef.current?.focus({ preventScroll: true }));
    if (next === theme) return;
    pendingThemeValueRef.current = next;
    if (pendingThemeTimerRef.current !== null) window.clearTimeout(pendingThemeTimerRef.current);
    pendingThemeTimerRef.current = window.setTimeout(() => {
      pendingThemeTimerRef.current = null;
      const target = pendingThemeValueRef.current;
      pendingThemeValueRef.current = null;
      if (target) setTheme(target);
    }, 36);
  };

  // 让主卡内的背景副本始终与页面背景逐像素对齐
  const alignWallpaper = () => {
    const stage = stageRef.current;
    const refract = refractRef.current;
    if (!stage || !refract) return;
    const sr = stage.getBoundingClientRect();
    const rr = refract.getBoundingClientRect();
    if (!sr.width || !sr.height) return;
    refract.style.setProperty('--wall-w', `${sr.width}px`);
    refract.style.setProperty('--wall-h', `${sr.height}px`);
    refract.style.setProperty('--wall-x', `${-(rr.left - sr.left)}px`);
    refract.style.setProperty('--wall-y', `${-(rr.top - sr.top)}px`);
  };

  // 主卡真实折射：只在挂载时创建一次透镜，四套主题共用同一组光学参数；
  // 换肤不销毁、不重建、不重置换滤镜，只让新的背景副本自然刷新。
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const hero = heroRef.current;
    const refract = refractRef.current;
    if (!stage || !hero || !refract) return;

    alignWallpaper();
    const radius = parseFloat(window.getComputedStyle(hero).borderTopLeftRadius) || 34;
    let glass: GlassController | null = null;
    try {
      glass = createGlass(refract, {
        fit: true,
        radius: Math.max(0, radius - 1),
        ...HERO_OPTICS,
        lightAngle: -120,
      });
      glassRef.current = glass;
    } catch {
      // 极端环境下保留未折射的对齐副本 + tint，整体仍是完整的玻璃卡
      glassRef.current = null;
    }

    const align = () => alignWallpaper();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(align) : null;
    ro?.observe(stage);
    ro?.observe(hero);
    window.addEventListener('resize', align);
    window.addEventListener('orientationchange', align);
    const shell = appShellRef.current;
    shell?.addEventListener('scroll', align, { passive: true });

    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) align();
    }).catch(() => {});
    const raf = requestAnimationFrame(align);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener('resize', align);
      window.removeEventListener('orientationchange', align);
      shell?.removeEventListener('scroll', align);
      glass?.destroy();
      glassRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 主屏 PWA（iOS 独立模式）里 100dvh 会少算一个状态栏高度，底部留出一条空白。
  // 独立模式下直接把 app-height 设为屏幕高度，把这一截补齐。
  useEffect(() => {
    const root = document.documentElement;
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) root.setAttribute('data-standalone', 'true');
    else root.removeAttribute('data-standalone');
    if (!standalone) return;

    const makeProbe = (css: string) => {
      const el = document.createElement('div');
      el.style.cssText =
        'position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none;' + css;
      document.body.appendChild(el);
      return el;
    };
    const dvhProbe = makeProbe('height:100dvh;');
    const lvhProbe = makeProbe('height:100lvh;');
    const insetProbe = makeProbe('height:env(safe-area-inset-top);');

    const apply = () => {
      const dvh = dvhProbe.getBoundingClientRect().height;
      const lvh = lvhProbe.getBoundingClientRect().height;
      const visibleH = Math.max(dvh, lvh);
      const screenH = window.screen?.height ?? 0;
      const gap = screenH - visibleH;

      // 独立模式下没有浏览器工具栏，屏幕高度就是应用可用高度。
      // 100dvh 若比屏幕高度短一截（少算状态栏），直接用屏幕高度补齐。
      if (gap > 2 && gap <= 120) {
        root.style.setProperty('--app-height', `${screenH}px`);
      } else {
        root.style.removeProperty('--app-height');
      }
    };

    apply();
    window.addEventListener('resize', apply);
    window.addEventListener('orientationchange', apply);
    return () => {
      dvhProbe.remove();
      lvhProbe.remove();
      insetProbe.remove();
      root.removeAttribute('data-standalone');
      window.removeEventListener('resize', apply);
      window.removeEventListener('orientationchange', apply);
    };
  }, []);

  // 主屏 PWA 没有地址栏，无法手动刷新：定期比对 /version.json，有新版本就提示刷新
  useEffect(() => {
    let cancelled = false;
    const checkVersion = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { id?: string };
        if (!cancelled && data.id && data.id !== __BUILD_ID__) setUpdateAvailable(true);
      } catch {
        // 离线或网络异常时忽略，下次再查
      }
    };

    checkVersion();
    const timer = setInterval(checkVersion, 5 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkVersion();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, []);

  // 带版本参数跳转，绕过 iOS 对旧文档的缓存
  const applyUpdate = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('v', Date.now().toString(36));
    window.location.replace(url.toString());
  };

  // iOS Safari（非主屏幕模式）显示“添加到主屏幕”提示
  useEffect(() => {
    const ua = navigator.userAgent;
    const isIOS =
      /iphone|ipad|ipod/i.test(ua) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    const dismissed = localStorage.getItem('s1-install-hint-dismissed') === '1';
    if (isIOS && !isStandalone && !dismissed) setShowInstallHint(true);
  }, []);

  const dismissInstallHint = () => {
    localStorage.setItem('s1-install-hint-dismissed', '1');
    setShowInstallHint(false);
  };

  // 每秒刷新当前时间
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const station = STATIONS.find((s) => s.id === selectedStation) ?? STATIONS[0];
  const currentDirection = station.direction;
  const currentDirectionLabel = station.directionLabel;
  const currentDayType: DayType = getDayType(currentTime);
  const currentDayLabel = currentDayType === 'weekday' ? '工作日' : '双休日';
  const timePeriod = getTimePeriodLabel(currentTime.getHours());

  const dateLabel = `${currentTime.getMonth() + 1}月${currentTime.getDate()}日 ${WEEKDAYS[currentTime.getDay()]}`;

  // 下一趟列车 + 后续三班
  const { trainInfo, upcoming } = useMemo(() => {
    const entry = S1_TIMETABLE.find((s) => s.stationId === selectedStation);
    const timetable = entry?.[currentDirection]?.[currentDayType] ?? [];
    const result = getNextTrain(currentTime, timetable);

    if (!result) {
      return { trainInfo: null as TrainInfo | null, upcoming: [] as string[] };
    }

    const nextTrain = timetable[result.trainIndex];
    const followingTrain = timetable[result.trainIndex + 1];
    const currentTotalMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();

    const missedWaitTime = followingTrain
      ? formatWaitTime(Math.max(followingTrain.hours * 60 + followingTrain.minutes - currentTotalMinutes, 0))
      : '今日末班';

    const info: TrainInfo = {
      time: formatTime(result.nextTime),
      waitTime: formatWaitTime(result.waitMinutes),
      minutes: result.waitMinutes,
      trainNumber: result.trainIndex + 1,
      missedWaitTime,
      nextTrainAt: result.nextTime.getTime(),
    };

    const upcomingTimes = timetable
      .slice(result.trainIndex + 1, result.trainIndex + 4)
      .map((t) => formatClock(t.hours * 60 + t.minutes));

    return { trainInfo: info, upcoming: upcomingTimes };
  }, [currentTime, selectedStation, currentDirection, currentDayType]);

  // 明日首班车（运营结束后显示）
  const tomorrowFirst = useMemo(() => {
    const entry = S1_TIMETABLE.find((s) => s.stationId === selectedStation);
    const tomorrow = new Date(currentTime);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const first = entry?.[currentDirection]?.[getDayType(tomorrow)]?.[0];
    return first ? formatClock(first.hours * 60 + first.minutes) : '--:--';
  }, [selectedStation, currentDirection, currentTime]);

  // 真正按秒递减的倒计时（由绝对到站时间推算）
  const countdownSeconds = trainInfo
    ? Math.max(0, Math.floor((trainInfo.nextTrainAt - currentTime.getTime()) / 1000))
    : 0;

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const waitLevel = trainInfo ? getWaitLevel(trainInfo.minutes) : null;

  return (
    <div className="app-shell" data-theme={theme} ref={appShellRef}>
      {/* 背景：主题底色 + 可被镜缘弯折的弧线/水印/拉丝 */}
      <div className="app-backdrop" aria-hidden="true">
        <div className="wallpaper-stage" ref={stageRef}>
          <WallArt theme={theme} />
        </div>
      </div>

      <main className="app-main">
        {/* 新版本提示：占用自身高度，不遮挡内容 */}
        {updateAvailable && (
          <button type="button" onClick={applyUpdate} className="notice-update">
            <span className="update-dot" aria-hidden="true" />
            发现新版本 · 点此刷新
          </button>
        )}

        {/* 顶栏：品牌 + 当前时间 */}
        <header className="app-header">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">S1</div>
            <div>
              <h1 className="brand-title">北京S1地铁</h1>
              <p className="brand-sub">实时列车时刻</p>
            </div>
          </div>
          <div className="clock">
            <p className="clock-time">{formatTime(currentTime)}</p>
            <p className="clock-date">
              {dateLabel} · <span className="period">{timePeriod}</span>
            </p>
          </div>
        </header>

        {/* 站点切换：真实的液态透镜指示器，弹簧滑动 */}
        <StationSwitch stations={STATIONS} value={selectedStation} onChange={setSelectedStation} />

        {/* 下一趟列车：唯一的静态大玻璃；真实折射只发生在镜缘 */}
        <section className="hero" ref={heroRef} aria-label={trainInfo ? '下一趟列车' : '今日运营已结束'}>
          <div className="hero-refract" ref={refractRef} aria-hidden="true">
            <div className="wall-copy">
              <WallArt theme={theme} />
            </div>
          </div>
          <div className="hero-tint" aria-hidden="true" />

          {trainInfo ? (
            <div className="hero-body">
              <div className="hero-top">
                <span className="live">
                  <i className="live-dot" aria-hidden="true" />
                  <span>{currentDirectionLabel}</span>
                  <span className="dot-sep" aria-hidden="true">·</span>
                  <span>第 <b>{trainInfo.trainNumber}</b> 班</span>
                </span>
                <span className="day-pill">{currentDayLabel}</span>
              </div>

              <div className="hero-main">
                <p className="hero-overline">下一趟 · 预计到站</p>
                <div className="big-time">{trainInfo.time}</div>
                <div className="count-row">
                  <span className="count-label">距到站</span>
                  <span className="count-value">{formatCountdown(countdownSeconds)}</span>
                </div>
              </div>

              <div className="tray">
                <div className="tray-cell">
                  <p className="tray-label">等待时间</p>
                  <div className="tray-value-row">
                    <span className="tray-value">{trainInfo.waitTime}</span>
                    {waitLevel && <span className="level">{waitLevel.level}</span>}
                  </div>
                </div>
                <div className="tray-cell">
                  <p className="tray-label">错过本次还需</p>
                  <div className="tray-value-row">
                    <span className="tray-value">{trainInfo.missedWaitTime}</span>
                  </div>
                </div>
              </div>

              {upcoming.length > 0 && (
                <div className="next-row">
                  <span className="next-label">后续</span>
                  <div className="next-times">
                    {upcoming.map((t, index) => (
                      <span key={`${t}-${index}`} style={{ display: 'contents' }}>
                        {index > 0 && <i aria-hidden="true" />}
                        <span>{t}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="hero-body hero-ended-body">
              <div className="ended-main">
                <div className="ended-icon" aria-hidden="true">
                  <AlertCircle size={24} strokeWidth={1.6} />
                </div>
                <p className="ended-title">当日运营已结束</p>
                <p className="ended-sub">请参考明日首班车时间</p>
                <div className="tray ended-tray">
                  <div className="tray-cell ended-cell">
                    <p className="tray-label">明日首班车 · {currentDirectionLabel}</p>
                    <div className="tray-value-row" style={{ justifyContent: 'center' }}>
                      <span className="tray-value ended-time">{tomorrowFirst}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 页脚：提示 + 显示方案入口 */}
        <div className="app-footer">
          <p className="footnote">实际到站时间可能因运营情况有所调整</p>
          <button
            type="button"
            ref={themeTriggerRef}
            className="theme-trigger"
            onClick={() => setThemeSheetOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={themeSheetOpen}
            aria-controls="theme-sheet"
            aria-label={`显示方案：${themeDef.name}，点击切换`}
          >
            <span className="theme-orb" aria-hidden="true" />
            <span className="theme-trigger-text">{themeDef.name}</span>
            <ChevronUp size={12} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        {/* iOS Safari 添加到主屏幕提示 */}
        {showInstallHint && (
          <div className="install-hint">
            <Smartphone size={15} strokeWidth={1.7} aria-hidden="true" />
            <p>点底部「分享」→「添加到主屏幕」可全屏显示</p>
            <button type="button" onClick={dismissInstallHint} aria-label="关闭提示" className="hint-close">
              <X size={15} strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        )}
      </main>

      {/* 显示方案选择：四套完整皮肤，点选立即生效并持久化 */}
      {themeSheetOpen && (
        <div
          className="theme-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeThemeSheet();
          }}
        >
          <section
            className="theme-sheet"
            id="theme-sheet"
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="theme-sheet-title"
            tabIndex={-1}
          >
            <div className="theme-sheet-head">
              <div>
                <p className="sheet-eyebrow">显示方案 · APPEARANCE</p>
                <h2 id="theme-sheet-title">选择显示方案</h2>
                <p className="sheet-sub">点选立即生效，并自动记住上次的选择。</p>
              </div>
              <button type="button" className="sheet-close" onClick={closeThemeSheet} aria-label="关闭显示方案">
                <X size={17} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
            <div className="theme-options" role="group" aria-label="可选显示方案">
              {THEMES.map((item) => {
                const selected = item.id === theme;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`theme-option${selected ? ' is-selected' : ''}`}
                    data-option={item.id}
                    aria-pressed={selected}
                    aria-label={`${item.name}，${item.tagline}`}
                    onClick={() => chooseTheme(item.id)}
                  >
                    <span className="theme-preview" aria-hidden="true">
                      <span className="pv-brand">S1</span>
                      <span className="pv-time">12:48</span>
                      <span className="pv-dots"><i /><i /><i /></span>
                    </span>
                    <span className="theme-card-info">
                      <span className="theme-card-name">
                        {item.name}
                        {item.recommended && <em>推荐</em>}
                      </span>
                      <span className="theme-card-en">{item.english}</span>
                    </span>
                    <span className="theme-card-check" aria-hidden="true">
                      <Check size={12} strokeWidth={2.4} />
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="theme-sheet-foot">当前方案会同步到状态栏颜色与全部玻璃材质。</p>
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
