import { useId, type CSSProperties, type KeyboardEvent } from 'react';
import { Star } from 'lucide-react';
import {
  DIRECTION_LABELS,
  DIRECTION_NAMES,
  type Direction,
} from '../data/timetable';

export interface StationOption {
  id: string;
  name: string;
  /** 该站实际可乘坐的方向（终点站只有一个方向） */
  directions: Direction[];
}

export interface StationPreset {
  stationId: string;
  direction: Direction;
}

interface StationPickerProps {
  stations: StationOption[];
  stationId: string;
  direction: Direction;
  presets: StationPreset[];
  onSelect: (stationId: string, direction: Direction) => void;
}

// 与 CSS 中 .station-grid 的列数保持一致，方向键按线路图上下左右移动。
const STATION_COLUMNS = 4;
const DIRECTIONS: Direction[] = ['toApplePark', 'toStoneFactory'];

export function StationPicker({
  stations,
  stationId,
  direction,
  presets,
  onSelect,
}: StationPickerProps) {
  const stationGroup = useId();
  const directionGroup = useId();
  const selectedIndex = Math.max(0, stations.findIndex((station) => station.id === stationId));
  const currentStation = stations[selectedIndex] ?? stations[0];
  const directionIndex = Math.max(0, DIRECTIONS.indexOf(direction));
  const stationColumn = selectedIndex % STATION_COLUMNS;
  const stationRow = Math.floor(selectedIndex / STATION_COLUMNS);

  // 换站时尽量保留当前方向；新站没有该方向（终点站）时自动切到可乘坐方向。
  function chooseStation(nextStation: StationOption) {
    const nextDirection = nextStation.directions.includes(direction)
      ? direction
      : (nextStation.directions[0] ?? direction);
    onSelect(nextStation.id, nextDirection);
  }

  function handleStationKeys(event: KeyboardEvent<HTMLDivElement>) {
    const step = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: STATION_COLUMNS,
      ArrowUp: -STATION_COLUMNS,
    }[event.key];
    if (!step || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    const group = event.currentTarget;
    const inputs = Array.from(group.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    const focusedIndex = inputs.indexOf(event.target as HTMLInputElement);
    const currentIndex = focusedIndex >= 0 ? focusedIndex : selectedIndex;
    const nextIndex = (currentIndex + step + stations.length) % stations.length;
    inputs[nextIndex]?.focus();
    chooseStation(stations[nextIndex]);
  }

  function handleDirectionKeys(event: KeyboardEvent<HTMLDivElement>) {
    const step = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
    }[event.key];
    if (!step || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    const group = event.currentTarget;
    const inputs = Array.from(group.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    const focusedIndex = inputs.indexOf(event.target as HTMLInputElement);
    const currentIndex = focusedIndex >= 0 ? focusedIndex : directionIndex;
    let nextIndex = currentIndex;
    for (let i = 0; i < DIRECTIONS.length; i++) {
      nextIndex = (nextIndex + step + DIRECTIONS.length) % DIRECTIONS.length;
      if (currentStation.directions.includes(DIRECTIONS[nextIndex])) break;
    }
    if (nextIndex === currentIndex) return;
    inputs[nextIndex]?.focus();
    onSelect(stationId, DIRECTIONS[nextIndex]);
  }

  return (
    <section className="route-picker" aria-label="站点与方向">
      <div className="preset-row" role="group" aria-label="固定站点快捷入口">
        <span className="preset-label">固定</span>
        {presets.map((preset) => {
          const presetStation = stations.find((station) => station.id === preset.stationId);
          if (!presetStation) return null;
          const active = preset.stationId === stationId && preset.direction === direction;
          return (
            <button
              key={`${preset.stationId}-${preset.direction}`}
              type="button"
              className={`preset-chip${active ? ' is-active' : ''}`}
              aria-pressed={active}
              aria-label={`固定站点：${presetStation.name}站，${DIRECTION_LABELS[preset.direction]}`}
              onClick={() => onSelect(preset.stationId, preset.direction)}
            >
              <Star size={10} strokeWidth={2} aria-hidden="true" fill={active ? 'currentColor' : 'none'} />
              <span>{presetStation.name} → {DIRECTION_NAMES[preset.direction]}</span>
            </button>
          );
        })}
      </div>

      <div
        className="station-grid"
        role="radiogroup"
        aria-label="选择站点"
        onKeyDown={handleStationKeys}
        style={{ '--station-col': stationColumn, '--station-row': stationRow } as CSSProperties}
      >
        <span className="station-grid-pill" aria-hidden="true" />
        {stations.map((station, index) => (
          <label
            className="station-option"
            key={station.id}
            style={{
              gridColumn: (index % STATION_COLUMNS) + 1,
              gridRow: Math.floor(index / STATION_COLUMNS) + 1,
            }}
          >
            <input
              type="radio"
              name={stationGroup}
              value={station.id}
              checked={station.id === stationId}
              onChange={() => chooseStation(station)}
            />
            <span className="opt-name">{station.name}</span>
          </label>
        ))}
      </div>

      <div
        className="direction-switch"
        role="radiogroup"
        aria-label="选择行车方向"
        onKeyDown={handleDirectionKeys}
        style={{ '--direction-index': directionIndex } as CSSProperties}
      >
        <span className="direction-pill" aria-hidden="true" />
        {DIRECTIONS.map((item, index) => {
          const available = currentStation.directions.includes(item);
          return (
            <label
              className={`direction-option${available ? '' : ' is-disabled'}`}
              key={item}
              style={{ gridColumn: index + 1, gridRow: 1 }}
            >
              <input
                type="radio"
                name={directionGroup}
                value={item}
                checked={direction === item}
                disabled={!available}
                onChange={() => onSelect(stationId, item)}
              />
              <span>{DIRECTION_LABELS[item]}</span>
            </label>
          );
        })}
      </div>
    </section>
  );
}
