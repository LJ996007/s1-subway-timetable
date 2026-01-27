// 北京S1地铁时刻表数据
// 方向：苹果园方向 / 石厂方向
// 说明：每个站点按工作日/双休日区分

export interface TrainTime {
  hours: number;
  minutes: number;
}

export type DayType = 'weekday' | 'weekend';

export interface DirectionTimetable {
  weekday: TrainTime[];
  weekend: TrainTime[];
}

export interface StationTimetable {
  stationName: string;
  stationId: string;
  // 发车方向：往苹果园方向 / 往石厂方向
  toApplePark: DirectionTimetable; // 往苹果园方向
  toStoneFactory: DirectionTimetable; // 往石厂方向
}

const byHour = (hours: number, minutes: number[]): TrainTime[] =>
  minutes.map((minute) => ({ hours, minutes: minute }));

const emptyDirection = (): DirectionTimetable => ({ weekday: [], weekend: [] });

export const S1_TIMETABLE: StationTimetable[] = [
  {
    stationName: '金安桥',
    stationId: 'jinanqiao',
    toApplePark: emptyDirection(),
    toStoneFactory: {
      // 往石厂方向 - 工作日
      weekday: [
        ...byHour(5, [54]),
        ...byHour(6, [4, 13, 22, 31, 39, 47, 54]),
        ...byHour(7, [0, 5, 10, 15, 20, 26, 31, 36, 41, 46, 51, 57]),
        ...byHour(8, [2, 7, 12, 17, 22, 28, 33, 38, 43, 48, 53, 59]),
        ...byHour(9, [4, 9, 15, 21, 28, 38, 48, 58]),
        ...byHour(10, [8, 18, 28, 38, 48, 58]),
        ...byHour(11, [8, 18, 28, 38, 48, 58]),
        ...byHour(12, [8, 18, 28, 38, 48, 58]),
        ...byHour(13, [8, 18, 28, 38, 48, 58]),
        ...byHour(14, [8, 18, 28, 38, 48, 58]),
        ...byHour(15, [8, 18, 28, 38, 46, 54]),
        ...byHour(16, [2, 9, 16, 22, 28, 34, 40, 46, 52, 58]),
        ...byHour(17, [4, 10, 16, 22, 28, 34, 40, 46, 52, 58]),
        ...byHour(18, [4, 10, 16, 22, 28, 34, 40, 46, 52, 58]),
        ...byHour(19, [4, 10, 16, 22, 28, 34, 40, 46, 52, 58]),
        ...byHour(20, [4, 11, 18, 26, 35, 45, 55]),
        ...byHour(21, [5, 15, 25, 35, 45, 55]),
        ...byHour(22, [5, 15, 25, 35, 45, 55]),
        ...byHour(23, [5, 15, 25, 35]),
      ],
      // 往石厂方向 - 双休日
      weekend: [
        ...byHour(5, [54]),
        ...byHour(6, [4, 14, 24, 34, 44, 54]),
        ...byHour(7, [4, 14, 24, 34, 44, 54]),
        ...byHour(8, [4, 14, 24, 34, 44, 54]),
        ...byHour(9, [4, 14, 24, 34, 44, 54]),
        ...byHour(10, [4, 14, 24, 34, 44, 54]),
        ...byHour(11, [4, 14, 24, 34, 44, 54]),
        ...byHour(12, [4, 14, 24, 34, 44, 54]),
        ...byHour(13, [4, 14, 24, 34, 44, 54]),
        ...byHour(14, [4, 14, 24, 34, 44, 54]),
        ...byHour(15, [4, 14, 24, 34, 44, 54]),
        ...byHour(16, [4, 14, 24, 34, 44, 54]),
        ...byHour(17, [4, 14, 24, 34, 44, 54]),
        ...byHour(18, [4, 14, 24, 34, 44, 54]),
        ...byHour(19, [4, 14, 24, 34, 44, 54]),
        ...byHour(20, [4, 14, 24, 34, 44, 54]),
        ...byHour(21, [4, 14, 24, 34, 44, 54]),
        ...byHour(22, [4, 14, 24, 34, 44, 54]),
        ...byHour(23, [4, 14, 24, 35]),
      ],
    },
  },
  {
    stationName: '桥户营',
    stationId: 'qiaohuying',
    toApplePark: {
      // 往苹果园方向 - 工作日
      weekday: [
        ...byHour(5, [34, 44, 54]),
        ...byHour(6, [4, 13, 21, 29, 37, 44, 49, 54, 59]),
        ...byHour(7, [4, 10, 15, 20, 25, 30, 35, 41, 46, 51, 56]),
        ...byHour(8, [1, 6, 12, 17, 22, 27, 32, 37, 43, 48, 53, 59]),
        ...byHour(9, [5, 11, 21, 33, 45, 58]),
        ...byHour(10, [10, 22, 34, 47, 59]),
        ...byHour(11, [11, 23, 36, 48]),
        ...byHour(12, [0, 12, 25, 37, 49]),
        ...byHour(13, [1, 14, 26, 38, 50]),
        ...byHour(14, [3, 15, 27, 39, 52]),
        ...byHour(15, [4, 16, 28, 41, 53]),
        ...byHour(16, [4, 14, 23, 31, 39, 46, 53, 59]),
        ...byHour(17, [5, 11, 17, 23, 29, 35, 41, 47, 53, 59]),
        ...byHour(18, [5, 11, 17, 23, 29, 35, 41, 47, 53, 59]),
        ...byHour(19, [5, 11, 17, 23, 29, 35, 41, 47, 54]),
        ...byHour(20, [1, 9, 17, 27, 37, 47, 57]),
        ...byHour(21, [7, 17, 27, 37, 47, 57]),
        ...byHour(22, [7, 17, 27, 37, 47, 57]),
        ...byHour(23, [7, 16]),
      ],
      // 往苹果园方向 - 双休日
      weekend: [
        ...byHour(5, [34, 45, 56]),
        ...byHour(6, [6, 16, 26, 36, 46, 56]),
        ...byHour(7, [6, 16, 26, 36, 46, 56]),
        ...byHour(8, [6, 16, 26, 36, 46, 56]),
        ...byHour(9, [6, 16, 26, 36, 46, 56]),
        ...byHour(10, [6, 16, 26, 36, 46, 56]),
        ...byHour(11, [6, 16, 26, 36, 46, 56]),
        ...byHour(12, [6, 16, 26, 36, 46, 56]),
        ...byHour(13, [6, 16, 26, 36, 46, 56]),
        ...byHour(14, [6, 16, 26, 36, 46, 56]),
        ...byHour(15, [6, 16, 26, 36, 46, 56]),
        ...byHour(16, [6, 16, 26, 36, 46, 56]),
        ...byHour(17, [6, 16, 26, 36, 46, 56]),
        ...byHour(18, [6, 16, 26, 36, 46, 56]),
        ...byHour(19, [6, 16, 26, 36, 46, 56]),
        ...byHour(20, [6, 16, 26, 36, 46, 56]),
        ...byHour(21, [6, 16, 26, 36, 46, 56]),
        ...byHour(22, [6, 16, 26, 36, 46, 56]),
        ...byHour(23, [6, 16]),
      ],
    },
    toStoneFactory: emptyDirection(),
  },
];

// 获取当前日期对应的时刻类型
export function getDayType(date: Date): DayType {
  const day = date.getDay();
  return day === 0 || day === 6 ? 'weekend' : 'weekday';
}

// 获取某个方向的下一趟列车信息
export function getNextTrain(
  currentTime: Date,
  timetable: TrainTime[],
): {
  nextTime: Date;
  waitMinutes: number;
  trainIndex: number;
} | null {
  const currentHours = currentTime.getHours();
  const currentMinutes = currentTime.getMinutes();
  const currentTotalMinutes = currentHours * 60 + currentMinutes;

  for (let i = 0; i < timetable.length; i++) {
    const trainTime = timetable[i];
    const trainTotalMinutes = trainTime.hours * 60 + trainTime.minutes;

    if (trainTotalMinutes > currentTotalMinutes) {
      const nextTime = new Date(currentTime);
      nextTime.setHours(trainTime.hours, trainTime.minutes, 0, 0);

      return {
        nextTime,
        waitMinutes: trainTotalMinutes - currentTotalMinutes,
        trainIndex: i,
      };
    }
  }

  // 如果已经过了最后一班车，返回null
  return null;
}

// 格式化时间显示
export function formatTime(date: Date): string {
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

// 获取时间段标签
export function getTimePeriodLabel(hours: number): string {
  if (hours >= 5 && hours < 7) return '清晨';
  if (hours >= 7 && hours < 9) return '早高峰';
  if (hours >= 9 && hours < 12) return '上午';
  if (hours >= 12 && hours < 14) return '午间';
  if (hours >= 14 && hours < 17) return '下午';
  if (hours >= 17 && hours < 19) return '晚高峰';
  if (hours >= 19 && hours < 22) return '晚间';
  return '夜间';
}
