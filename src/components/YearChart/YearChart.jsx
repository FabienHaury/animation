import { useEffect, useMemo, useState } from 'react';
import * as d3 from 'd3';
import { animated, useSpring } from '@react-spring/web';
import { Pause, Play, RotateCcw } from 'lucide-react';
import ChartFrame from '../ChartFrame/ChartFrame';
import AxisBottom from '../AxisBottom/AxisBottom';
import './YearChart.css';

const DEFAULT_START_YEAR = 1950;
const BASE_STEP_MS = 420;
const SPEEDS = [1, 2, 4];
const numberFormat = new Intl.NumberFormat('en-US');

export default function YearChart({ data }) {
  const rows = useMemo(() => {
    const source = new Map(data.filter((d) => Number.isFinite(d.year) && d.year !== 2027).map((d) => [d.year, d.count]));
    const start = source.size ? Math.min(...source.keys()) : DEFAULT_START_YEAR;
    const end = Math.max(start, ...source.keys());
    let cumulative = 0;
    return d3.range(start, end + 1).map((year) => {
      const count = source.get(year) ?? 0;
      cumulative += count;
      return { year, count, cumulative };
    });
  }, [data]);
  const firstYear = rows[0]?.year ?? DEFAULT_START_YEAR;
  const lastYear = rows.at(-1)?.year ?? firstYear;
  const [year, setYear] = useState(firstYear);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [hoverYear, setHoverYear] = useState(null);

  useEffect(() => { setYear(firstYear); setPlaying(false); setHoverYear(null); }, [firstYear]);

  const spring = useSpring({ progress: year, config: { tension: 150, friction: 26 } });
  useEffect(() => {
    if (!playing) return undefined;
    const timer = window.setInterval(() => {
      setYear((value) => {
        if (value >= lastYear) { setPlaying(false); return lastYear; }
        return Math.min(lastYear, value + 1);
      });
    }, BASE_STEP_MS / speed);
    return () => window.clearInterval(timer);
  }, [playing, lastYear, speed]);
  useEffect(() => { if (year >= lastYear) setPlaying(false); }, [year, lastYear]);

  const tooltipYear = hoverYear ?? (playing ? year : null);
  const tooltipRow = tooltipYear === null ? null : rows.find((d) => d.year === tooltipYear) ?? rows[0];
  const previousRow = tooltipRow ? rows.find((d) => d.year === tooltipRow.year - 1) : null;
  const previousCount = previousRow?.count ?? 0;
  const delta = tooltipRow && previousRow ? tooltipRow.count - previousCount : null;
  const deltaLabel = delta === null ? '—' : delta > 0 ? `+${numberFormat.format(delta)}` : numberFormat.format(delta);
  const changePercent = previousRow && previousCount > 0 ? (delta / previousCount) * 100 : null;
  const percentLabel = changePercent === null ? '—' : `${changePercent > 0 ? '+' : ''}${numberFormat.format(Number(changePercent.toFixed(1)))} %`;
  const trend = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';

  return (
    <div className="year-explorer">
      <div className="year-stage">
        <ChartFrame>{({ width, height }) => {
          const margin = { top: 20, right: 24, bottom: 34, left: 44 };
          const boundsWidth = Math.max(1, width - margin.left - margin.right);
          const boundsHeight = Math.max(1, height - margin.top - margin.bottom);
          const x = d3.scaleLinear().domain([firstYear, lastYear]).range([0, boundsWidth]);
          const y = d3.scaleLinear().domain([0, d3.max(rows, (d) => d.count) || 1]).nice().range([boundsHeight, 0]);
          const area = d3.area().x((d) => x(d.year)).y0(boundsHeight).y1((d) => y(d.count)).curve(d3.curveMonotoneX);
          const line = d3.line().x((d) => x(d.year)).y((d) => y(d.count)).curve(d3.curveMonotoneX);
          const activeX = spring.progress.to((value) => x(Math.min(lastYear, value)));
          const activeY = spring.progress.to((value) => {
            const lower = Math.floor(value); const upper = Math.ceil(value);
            const a = rows.find((d) => d.year === lower)?.count ?? 0;
            const b = rows.find((d) => d.year === upper)?.count ?? a;
            return y(a + (b - a) * (value - lower));
          });
          const cardWidth = Math.min(250, Math.max(180, boundsWidth - 10));
          const cardHeight = 126;
          const pointX = tooltipRow ? x(tooltipRow.year) : 0;
          const pointY = tooltipRow ? y(tooltipRow.count) : 0;
          const tooltipX = tooltipRow ? (pointX > boundsWidth * 0.62 ? Math.max(5, pointX - cardWidth - 15) : Math.min(boundsWidth - cardWidth - 5, pointX + 15)) : 0;
          const tooltipY = tooltipRow ? (pointY > cardHeight + 20 ? pointY - cardHeight - 14 : Math.min(boundsHeight - cardHeight - 4, pointY + 15)) : 0;
          const cursorX = hoverYear === null ? activeX : x(hoverYear);
          const cursorY = hoverYear === null ? activeY : y(rows.find((d) => d.year === hoverYear)?.count ?? 0);
          const handlePointerMove = (event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const localX = ((event.clientX - rect.left) / rect.width) * width - margin.left;
            setHoverYear(Math.round(Math.max(firstYear, Math.min(lastYear, x.invert(localX)))));
          };

          return (
            <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Number of LEGO sets from 1950 to 2026" onPointerMove={handlePointerMove} onPointerLeave={() => setHoverYear(null)}>
              <title>The LEGO journey: yearly set releases</title>
              <desc>An animated timeline. Each year shows the number of sets, the change from the previous year, and the cumulative total since the beginning of the series.</desc>
              <defs>
                <clipPath id="lego-year-reveal"><animated.rect x="0" y="0" width={activeX} height={boundsHeight + 2}/></clipPath>
                <linearGradient id="lego-area-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#e4312b" stopOpacity=".25"/><stop offset="100%" stopColor="#e4312b" stopOpacity=".015"/></linearGradient>
              </defs>
              <g transform={`translate(${margin.left},${margin.top})`}>
                {y.ticks(4).map((tick) => <g key={tick} transform={`translate(0,${y(tick)})`}><line x2={boundsWidth} className="chart-grid"/><text x="-9" dy=".32em" textAnchor="end" className="chart-tick">{d3.format('~s')(tick)}</text></g>)}
                <path d={area(rows)} fill="url(#lego-area-fill)" clipPath="url(#lego-year-reveal)"/>
                <path d={line(rows)} className="year-line" clipPath="url(#lego-year-reveal)"/>
                <g className="year-cursor" pointerEvents="none">
                  <animated.line x1={cursorX} x2={cursorX} y1="0" y2={boundsHeight} className="year-cursor-line"/>
                  <animated.circle cx={cursorX} cy={cursorY} r="6" className="year-cursor-dot"/>
                </g>
                {tooltipRow && (
                  <g className="year-tooltip" transform={`translate(${tooltipX},${tooltipY})`} pointerEvents="none">
                    <rect className="tooltip-card" width={cardWidth} height={cardHeight} rx="12"/>
                    <text x="15" y="19" className="tooltip-kicker">RELEASE YEAR</text>
                    <text x={cardWidth - 15} y="20" textAnchor="end" className="tooltip-year">{tooltipRow.year}</text>
                    <text x="15" y="48" className="tooltip-count">{numberFormat.format(tooltipRow.count)}</text>
                    <text x="15" y="61" className="tooltip-label">SETS LISTED THIS YEAR</text>
                    <line x1="15" y1="72" x2={cardWidth - 15} y2="72" className="tooltip-divider"/>
                    <text x="15" y="87" className="tooltip-label">CHANGE VS PREVIOUS YEAR</text>
                    <text x="15" y="101" className={`tooltip-change ${trend}`}>{delta === null ? 'No comparison' : `${deltaLabel} sets`}</text>
                    <text x={cardWidth - 15} y="101" textAnchor="end" className={`tooltip-change ${trend}`}>{percentLabel}</text>
                    <text x="15" y="117" className="tooltip-cumulative">TOTAL SINCE {firstYear}: {numberFormat.format(tooltipRow.cumulative)} sets</text>
                  </g>
                )}
                <AxisBottom scale={x} y={boundsHeight} ticks={7} format={d3.format('d')}/>
              </g>
            </svg>
          );
        }}</ChartFrame>
      </div>
      <div className="year-controls">
        <button type="button" className={`year-play ${playing ? 'is-playing' : ''}`} onClick={() => { if (year >= lastYear) setYear(firstYear); setPlaying((value) => !value); }} aria-label={playing ? 'Pause' : 'Play timeline'}>
          {playing ? <Pause size={15} fill="currentColor"/> : <Play size={15} fill="currentColor"/>}{playing ? 'Pause' : 'Travel through time'}
        </button>
        <input aria-label="Displayed year" type="range" min={firstYear} max={lastYear} value={year} onChange={(event) => { setYear(Number(event.target.value)); setPlaying(false); }} style={{ '--range-progress': `${((year - firstYear) / Math.max(1, lastYear - firstYear)) * 100}%` }}/>
        <div className="year-speed" role="group" aria-label="Playback speed">
          {SPEEDS.map((value) => <button key={value} type="button" className={speed === value ? 'is-active' : ''} onClick={() => setSpeed(value)} aria-pressed={speed === value}>{value}×</button>)}
        </div>
        <button type="button" className="year-reset" onClick={() => { setPlaying(false); setYear(firstYear); }} aria-label={`Return to ${firstYear}`}><RotateCcw size={14}/></button>
      </div>
      <div className="year-chart-guide" aria-label="How to read this chart">
        <span><i className="guide-dot"/> Each point represents the number of sets listed for a given year.</span>
        <span><i className="guide-line"/> The line shows how set releases have changed over time.</span>
        <span>In the tooltip: <b>change</b> = difference from the previous year; <b>total</b> = total since the first year shown.</span>
      </div>
    </div>
  );
}
