import { useId, type CSSProperties, type KeyboardEvent } from 'react';

export interface StationOption {
  id: string;
  name: string;
  directionLabel: string;
}

interface StationSwitchProps {
  stations: StationOption[];
  value: string;
  onChange: (stationId: string) => void;
}

export function StationSwitch({ stations, value, onChange }: StationSwitchProps) {
  const group = useId();
  const selectedIndex = Math.max(0, stations.findIndex((station) => station.id === value));

  // WebKit 的原生单选框到达首尾时不会循环，保持方向键连续切站。
  function handleArrow(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    const next = (selectedIndex + step + stations.length) % stations.length;
    event.currentTarget.querySelectorAll('input')[next].focus();
    onChange(stations[next].id);
  }

  return (
    <div
      className="station-switch"
      role="radiogroup"
      aria-label="选择站点"
      onKeyDown={handleArrow}
      style={{ '--station-index': selectedIndex } as CSSProperties}
    >
      {stations.map((station, index) => (
        <label className="station-option" key={station.id}>
          <input
            type="radio"
            name={group}
            value={station.id}
            checked={index === selectedIndex}
            onChange={() => onChange(station.id)}
          />
          <span className="opt-name">{station.name}</span>
          <span className="opt-dir">→ {station.directionLabel}</span>
        </label>
      ))}
    </div>
  );
}
