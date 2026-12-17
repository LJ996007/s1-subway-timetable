import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Smartphone, Train, X } from 'lucide-react';
import { S1_TIMETABLE, getDayType, getNextTrain, formatTime, getTimePeriodLabel } from './data/timetable';
import type { DayType } from './data/timetable';
import './App.css';

type StationId = string;
type Direction = 'toApplePark' | 'toStoneFactory';

interface Station {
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
  if (minutes <= 2) return { level: '很快', cls: 'bg-emerald-400 text-emerald-950' };
  if (minutes <= 5) return { level: '较快', cls: 'bg-amber-300 text-amber-950' };
  if (minutes <= 10) return { level: '正常', cls: 'bg-orange-400 text-orange-950' };
  return { level: '较久', cls: 'bg-rose-400 text-rose-950' };
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function App() {
  const [selectedStation, setSelectedStation] = useState<StationId>(() => getDefaultStation(new Date()));
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [showInstallHint, setShowInstallHint] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  // 主屏 PWA（iOS 独立模式）里 100dvh 会少算一个状态栏高度，底部留出一条空白。
  // 实测屏幕高度与 100dvh 的差值 ≈ safe-area-inset-top 时，补上这一截。
  useEffect(() => {
    const root = document.documentElement;
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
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
    const fixedProbe = makeProbe('bottom:0;');
    const insetProbe = makeProbe('height:env(safe-area-inset-top);');

    const apply = () => {
      const dvh = dvhProbe.getBoundingClientRect().height;
      const lvh = lvhProbe.getBoundingClientRect().height;
      const fixedH = fixedProbe.getBoundingClientRect().height;
      const insetTop = insetProbe.getBoundingClientRect().height;
      const screenH = window.screen?.height ?? 0;
      // 取各种视口高度里最大的那个作为“可见高度”
      const visibleH = Math.max(dvh, lvh, fixedH);
      const gap = screenH - visibleH;
      // 差值约等于状态栏高度（允许几像素误差）才补齐，其他机型保持原样
      if (insetTop > 0 && gap > 0 && Math.abs(gap - insetTop) <= 12) {
        root.style.setProperty('--app-height', 'calc(100dvh + env(safe-area-inset-top))');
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
      fixedProbe.remove();
      insetProbe.remove();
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

  // 真正按秒递减的倒计时（由绝对到站时间推算，不再被每秒重置）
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
    <div className="app-shell relative bg-[#060b18] text-white">
      {/* 背景光晕与点阵纹理 */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-28 h-[26rem] w-[26rem] rounded-full bg-blue-500/25 blur-[110px]" />
        <div className="absolute -right-28 top-1/3 h-[22rem] w-[22rem] rounded-full bg-indigo-500/20 blur-[110px]" />
        <div className="absolute -bottom-24 left-1/4 h-[20rem] w-[20rem] rounded-full bg-sky-400/10 blur-[100px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(255,255,255,0.09)_1px,transparent_0)] bg-[length:22px_22px] opacity-60" />
      </div>

      {/* 状态栏区域保持纯色，避免光晕在刘海附近糊成一片 */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10">
        <div className="bg-[#060b18]" style={{ height: 'env(safe-area-inset-top)' }} />
        <div
          className="h-12"
          style={{ background: 'linear-gradient(to bottom, #060b18 0%, rgba(6,11,24,0.75) 45%, rgba(6,11,24,0) 100%)' }}
        />
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col px-4 py-5 sm:py-8">
        {/* 新版本提示：占用自身高度，不遮挡内容 */}
        {updateAvailable && (
          <button
            type="button"
            onClick={applyUpdate}
            className="mb-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-500/90 px-4 py-2.5 text-[13px] font-medium text-white shadow-lg shadow-blue-950/40 ring-1 ring-white/25 transition active:scale-[0.99] hover:bg-blue-400"
          >
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
            </span>
            发现新版本 · 点此刷新
          </button>
        )}

        {/* 顶栏：品牌 + 当前时间 */}
        <header className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-950/50 ring-1 ring-white/20">
              <Train className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-[17px] font-bold leading-tight tracking-wide">北京S1地铁</h1>
              <p className="mt-0.5 text-[11px] leading-tight text-slate-400">实时列车时刻</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-mono text-[22px] font-semibold leading-none tabular-nums">{formatTime(currentTime)}</p>
            <p className="mt-1 text-[11px] text-slate-400">
              {dateLabel} · <span className="text-blue-300">{timePeriod}</span>
            </p>
          </div>
        </header>

        {/* 站点切换（分段控件） */}
        <div className="mb-3 flex gap-1.5 rounded-2xl bg-white/[0.06] p-1.5 ring-1 ring-white/10">
          {STATIONS.map((s) => {
            const active = s.id === selectedStation;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedStation(s.id)}
                aria-pressed={active}
                className={`flex-1 rounded-xl px-3 py-2.5 text-left transition-all duration-300 ${
                  active
                    ? 'bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-950/40 ring-1 ring-white/20'
                    : 'hover:bg-white/[0.06]'
                }`}
              >
                <span className={`block text-[15px] font-semibold leading-tight ${active ? 'text-white' : 'text-slate-200'}`}>
                  {s.name}
                </span>
                <span className={`mt-1 flex items-center gap-1 text-[11px] leading-tight ${active ? 'text-blue-100/80' : 'text-slate-500'}`}>
                  <ArrowRight className="h-3 w-3" />
                  {s.directionLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* 下一趟列车卡片 */}
        {trainInfo ? (
          <section className="relative flex flex-1 flex-col overflow-hidden rounded-[28px] bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-5 shadow-2xl shadow-blue-950/60 ring-1 ring-white/15">
            <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-white/20 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-28 -left-16 h-56 w-56 rounded-full bg-sky-400/20 blur-3xl" />

            <div className="relative flex flex-1 flex-col">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[12px] text-blue-100/85">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  </span>
                  {currentDirectionLabel} · 第 {trainInfo.trainNumber} 班
                </span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] text-blue-50 ring-1 ring-white/20">
                  {currentDayLabel}
                </span>
              </div>

              <div className="flex flex-1 flex-col items-center justify-center gap-5 py-4 text-center">
                <div>
                  <p className="text-[11px] tracking-[0.25em] text-blue-100/70">下一趟 · 预计到站</p>
                  <p
                    className="mt-1.5 font-mono font-semibold leading-none tracking-tight text-white tabular-nums"
                    style={{ fontSize: 'clamp(60px, 15vh, 92px)' }}
                  >
                    {trainInfo.time}
                  </p>
                </div>

                <div className="flex flex-col items-center">
                  <span className="text-[11px] tracking-[0.2em] text-blue-100/60">距到站</span>
                  <span
                    className="mt-1 font-mono font-medium leading-none tracking-[0.08em] text-white/95 tabular-nums"
                    style={{ fontSize: 'clamp(34px, 6.2vh, 46px)' }}
                  >
                    {formatCountdown(countdownSeconds)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl bg-white/[0.12] px-3 py-2.5 ring-1 ring-white/15">
                  <p className="text-[11px] text-blue-100/70">等待时间</p>
                  <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="text-xl font-semibold text-white">{trainInfo.waitTime}</span>
                    {waitLevel && (
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none ${waitLevel.cls}`}>
                        {waitLevel.level}
                      </span>
                    )}
                  </div>
                </div>
                <div className="rounded-2xl bg-white/[0.12] px-3 py-2.5 ring-1 ring-white/15">
                  <p className="text-[11px] text-blue-100/70">错过本次还需</p>
                  <p className="mt-0.5 text-xl font-semibold text-white">{trainInfo.missedWaitTime}</p>
                </div>
              </div>

              {/* 后续车次 */}
              {upcoming.length > 0 && (
                <div className="mt-3 flex items-center gap-2 text-[11px] text-blue-100/70">
                  <span>后续</span>
                  <div className="flex gap-1.5">
                    {upcoming.map((t) => (
                      <span
                        key={t}
                        className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-blue-50 ring-1 ring-white/10 tabular-nums"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="flex flex-1 flex-col rounded-[28px] bg-white/[0.06] p-6 ring-1 ring-white/10 backdrop-blur-md">
            <div className="flex flex-1 flex-col justify-center text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.06] ring-1 ring-white/10">
                <AlertCircle className="h-7 w-7 text-slate-300" />
              </div>
              <p className="text-lg font-semibold">当日运营已结束</p>
              <p className="mt-1 text-sm text-slate-400">请参考明日首班车时间</p>
              <div className="mt-4 rounded-2xl bg-white/[0.05] px-4 py-3 ring-1 ring-white/10">
                <p className="text-[11px] text-slate-400">明日首班车 · {currentDirectionLabel}</p>
                <p className="mt-0.5 font-mono text-2xl font-semibold tabular-nums">{tomorrowFirst}</p>
              </div>
            </div>
          </section>
        )}

        {/* 底部提示 */}
        <p className="mt-3 text-center text-[11px] text-slate-500 sm:mt-5">
          实际到站时间可能因运营情况有所调整
        </p>

        {/* iOS Safari 添加到主屏幕提示 */}
        {showInstallHint && (
          <div className="mt-2 flex items-center gap-2 rounded-xl border border-blue-400/25 bg-blue-500/10 px-3 py-2">
            <Smartphone className="h-4 w-4 shrink-0 text-blue-300" />
            <p className="flex-1 text-[11px] leading-snug text-slate-300 sm:text-xs">
              点底部「分享」→「添加到主屏幕」可全屏显示
            </p>
            <button
              type="button"
              onClick={dismissInstallHint}
              aria-label="关闭提示"
              className="p-1 -m-1 text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
