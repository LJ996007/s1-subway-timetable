import React, { useState, useEffect, useCallback } from 'react';
import { Clock, Train, MapPin, AlertCircle, ArrowRight } from 'lucide-react';
import { S1_TIMETABLE, getDayType, getNextTrain, formatTime, getTimePeriodLabel } from './data/timetable';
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
  missedWaitTime: string | null;
}

function App() {
  const [selectedStation, setSelectedStation] = useState<StationId>('jinanqiao');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [trainInfo, setTrainInfo] = useState<TrainInfo | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  // 站点列表 - 固定方向
  const stations: Station[] = [
    { 
      id: 'jinanqiao', 
      name: '金安桥站', 
      direction: 'toStoneFactory', 
      directionLabel: '往石厂方向' 
    },
    { 
      id: 'qiaohuying', 
      name: '桥户营站', 
      direction: 'toApplePark', 
      directionLabel: '往苹果园方向' 
    },
  ];

  // 获取当前选中站点的方向
  const currentDirection = stations.find(s => s.id === selectedStation)?.direction || 'toStoneFactory';
  const currentDirectionLabel = stations.find(s => s.id === selectedStation)?.directionLabel || '';
  const currentDayType = getDayType(currentTime);
  const currentDayLabel = currentDayType === 'weekday' ? '工作日' : '双休日';

  const formatWaitTime = (waitMinutes: number) => {
    if (waitMinutes < 1) return '即将到站';
    if (waitMinutes < 60) return `${waitMinutes} 分钟`;
    const hours = Math.floor(waitMinutes / 60);
    const mins = waitMinutes % 60;
    return `${hours} 小时 ${mins} 分钟`;
  };

  // 更新时间
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // 计算下一趟列车信息
  const calculateTrainInfo = useCallback(() => {
    const station = S1_TIMETABLE.find(s => s.stationId === selectedStation);
    if (!station) return;

    const timetable = station[currentDirection][currentDayType];
    if (!timetable || timetable.length === 0) {
      setTrainInfo(null);
      setCountdown(0);
      return;
    }
    const result = getNextTrain(currentTime, timetable);

    if (result) {
      const waitTime = result.waitMinutes;
      const waitDisplay = formatWaitTime(waitTime);
      const currentTotalMinutes = currentTime.getHours() * 60 + currentTime.getMinutes();
      const nextTrain = timetable[result.trainIndex];
      const followingTrain = timetable[result.trainIndex + 1];
      let missedWaitTime: string | null = null;

      if (nextTrain && followingTrain) {
        const followingTotalMinutes = followingTrain.hours * 60 + followingTrain.minutes;
        const missedWaitMinutes = followingTotalMinutes - currentTotalMinutes;
        missedWaitTime = formatWaitTime(Math.max(missedWaitMinutes, 0));
      } else {
        missedWaitTime = '今日末班';
      }

      setTrainInfo({
        time: formatTime(result.nextTime),
        waitTime: waitDisplay,
        minutes: waitTime,
        trainNumber: result.trainIndex + 1,
        missedWaitTime,
      });
      
      setCountdown(waitTime * 60);
      setIsExiting(false);
    } else {
      setTrainInfo(null);
      setCountdown(0);
    }
  }, [selectedStation, currentDirection, currentDayType, currentTime]);

  useEffect(() => {
    calculateTrainInfo();
  }, [calculateTrainInfo]);

  // 倒计时效果
  useEffect(() => {
    if (countdown > 0) {
      const timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            calculateTrainInfo();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [countdown, calculateTrainInfo]);

  // 倒计时显示格式化
  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 获取当前时间段
  const timePeriod = getTimePeriodLabel(currentTime.getHours());

  // 等待时间等级
  const getWaitLevel = (minutes: number) => {
    if (minutes <= 2) return { level: '很快', color: 'text-emerald-700', bg: 'bg-emerald-500' };
    if (minutes <= 5) return { level: '较快', color: 'text-amber-700', bg: 'bg-amber-500' };
    if (minutes <= 10) return { level: '正常', color: 'text-orange-700', bg: 'bg-orange-500' };
    return { level: '较久', color: 'text-rose-700', bg: 'bg-rose-500' };
  };

  const waitLevel = trainInfo ? getWaitLevel(trainInfo.minutes) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* 背景动画 */}
      <div className="fixed inset-0 overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-30"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="relative z-10 max-w-md mx-auto px-4 py-8">
        {/* 标题 */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white mb-1 flex items-center justify-center gap-2">
            <Train className="w-6 h-6 text-blue-400" />
            北京S1地铁
          </h1>
          <p className="text-slate-400 text-sm">实时列车时刻查询</p>
        </div>

        {/* 当前时间卡片 */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 mb-5 border border-white/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-blue-400" />
              <div>
                <p className="text-slate-400 text-xs">当前时间</p>
                <p className="text-2xl font-mono text-white font-medium">
                  {formatTime(currentTime)}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-blue-400 font-medium text-sm">{timePeriod}</p>
              <p className="text-slate-400 text-xs">
                {currentTime.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}
              </p>
            </div>
          </div>
        </div>

        {/* 站点选择 */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 mb-5 border border-white/10">
          <label className="block text-slate-400 text-xs mb-3 flex items-center">
            <MapPin className="w-3 h-3 mr-1" />
            选择地铁站
          </label>
          <div className="grid grid-cols-2 gap-3">
            {stations.map(station => (
              <button
                key={station.id}
                onClick={() => setSelectedStation(station.id)}
                className={`py-3 px-4 rounded-xl font-medium transition-all duration-300 ${
                  selectedStation === station.id
                    ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-lg shadow-blue-500/25'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {station.name}
              </button>
            ))}
          </div>
        </div>

        {/* 方向显示 */}
        <div className="bg-gradient-to-r from-blue-500/20 to-indigo-500/20 backdrop-blur-md rounded-xl p-4 mb-5 border border-blue-500/30">
          <div className="flex items-center justify-center gap-2">
            <ArrowRight className="w-4 h-4 text-blue-300" />
            <span className="text-blue-100 font-medium">{currentDirectionLabel}</span>
            <span className="text-xs text-blue-100/80 border border-blue-300/40 px-2 py-0.5 rounded-full">
              {currentDayLabel}
            </span>
          </div>
        </div>

        {/* 下一趟列车信息 */}
        {trainInfo ? (
          <div className={`bg-gradient-to-br from-blue-600 to-indigo-600 rounded-3xl p-6 shadow-2xl transform transition-all duration-500 ${
            isExiting ? 'scale-95 opacity-0' : 'scale-100 opacity-100'
          }`}>
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 text-blue-100/80 text-xs mb-3">
                <Train className="w-3 h-3" />
                <span>下一趟列车 · 第 {trainInfo.trainNumber} 班</span>
              </div>
              
              {/* 到站时间 */}
              <div className="mb-4">
                <p className="text-white/60 text-xs mb-1">预计到站</p>
                <p className="text-5xl font-bold text-white font-mono tracking-tight">{trainInfo.time}</p>
              </div>

              {/* 等待时间和倒计时 */}
              <div className="bg-white/25 backdrop-blur-md rounded-2xl p-4 mb-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <span className="text-white/60 text-xs uppercase tracking-wider">等待时间</span>
                  {waitLevel && (
                    <span className={`${waitLevel.bg} text-white text-xs px-2 py-0.5 rounded-full font-medium tracking-wide shadow-sm`}>
                      {waitLevel.level}
                    </span>
                  )}
                </div>
                <p className="text-4xl font-medium text-white tracking-tight" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif' }}>
                  {trainInfo.waitTime}
                </p>
                {trainInfo.minutes > 0 && (
                  <div className="mt-3 pt-3 border-t border-white/20">
                    <p className="text-white/80 font-medium text-xl tracking-widest" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif' }}>
                      {formatCountdown(countdown)}
                    </p>
                  </div>
                )}
                {trainInfo.missedWaitTime && (
                  <div className={`mt-3 ${trainInfo.minutes > 0 ? '' : 'pt-3 border-t border-white/20'}`}>
                    <p className="text-white/60 text-xs mb-1">错过本次还需等待</p>
                    <p className="text-white/90 text-base font-medium">{trainInfo.missedWaitTime}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 border border-white/10">
            <div className="text-center">
              <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="text-white text-lg font-medium mb-1">当日运营已结束</p>
              <p className="text-slate-400 text-sm mb-4">请参考明日首班车时间</p>
              <div className="bg-white/5 rounded-xl p-4">
                <p className="text-slate-400 text-xs mb-1">明日首班车</p>
                <p className="text-xl font-mono text-white font-medium">
                  {(() => {
                    const station = S1_TIMETABLE.find(s => s.stationId === selectedStation);
                    const tomorrow = new Date(currentTime);
                    tomorrow.setDate(currentTime.getDate() + 1);
                    const tomorrowType = getDayType(tomorrow);
                    const firstTrain = station?.[currentDirection]?.[tomorrowType]?.[0];
                    if (firstTrain) {
                      const date = new Date(tomorrow);
                      date.setHours(firstTrain.hours, firstTrain.minutes, 0, 0);
                      return formatTime(date);
                    }
                    return '--:--';
                  })()}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 底部提示 */}
        <div className="mt-6 text-center">
          <p className="text-slate-500 text-xs">
            实际到站时间可能因运营情况有所调整
          </p>
        </div>
      </div>

      {/* 移动端底部安全区 */}
      <div className="h-safe"></div>
    </div>
  );
}

export default App;
