import { useEffect, useRef } from 'react';
import '../lib/components.js';

export interface StationOption {
  id: string;
  name: string;
  directionLabel: string;
}

interface SegmentedControl extends HTMLElement {
  value: string;
  index: number;
  select(index: number, options?: { emit?: boolean; focus?: boolean; immediate?: boolean }): void;
}

interface StationSwitchProps {
  stations: StationOption[];
  value: string;
  onChange: (stationId: string) => void;
}

/**
 * 接入 liquidglass.dev 的 <lg-segmented>：选中片是真正的液态透镜，
 * 在选项之间带弹簧滑动，并支持键盘方向键和读屏。
 *
 * 自定义元素会向自身追加 .lg-refract / .lg-lens-shadow 两个节点，
 * 所以这里用命令式 DOM 创建并只由 React 管理外层容器，避免协调冲突。
 */
export function StationSwitch({ stations, value, onChange }: StationSwitchProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const segRef = useRef<SegmentedControl | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const seg = document.createElement('lg-segmented') as SegmentedControl;
    seg.className = 'station-switch';
    seg.setAttribute('label', '选择站点');
    const initial = stations.find((s) => s.id === value) ?? stations[0];
    seg.setAttribute('value', initial.id);

    for (const station of stations) {
      const button = document.createElement('button');
      button.type = 'button';
      button.value = station.id;

      const name = document.createElement('span');
      name.className = 'opt-name';
      name.textContent = station.name;

      const dir = document.createElement('span');
      dir.className = 'opt-dir';
      dir.textContent = `→ ${station.directionLabel}`;

      button.append(name, dir);
      seg.appendChild(button);
    }

    const handleChange = (event: Event) => {
      const detail = (event as CustomEvent<{ value?: string }>).detail;
      const next = detail?.value ?? seg.value;
      if (stations.some((s) => s.id === next)) onChangeRef.current(next);
    };
    seg.addEventListener('change', handleChange);
    host.replaceChildren(seg);
    segRef.current = seg;

    return () => {
      seg.removeEventListener('change', handleChange);
      if (seg.parentNode === host) host.removeChild(seg);
      segRef.current = null;
    };
    // stations 是模块级常量；首次挂载由 value 决定初始选项，后续同步放在下面
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stations]);

  useEffect(() => {
    const seg = segRef.current;
    if (!seg || !('select' in seg)) return;
    const index = stations.findIndex((s) => s.id === value);
    if (index >= 0 && seg.index !== index) seg.select(index);
  }, [value, stations]);

  return <div ref={hostRef} className="station-switch-host" />;
}
