import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { animated, useTransition } from '@react-spring/web';
import ChartFrame from '../ChartFrame/ChartFrame';
import './ThemeChart.css';

const rankColors = ['#D4AF37', '#AEB6BF', '#B87945'];
const otherColor = '#666666';

function ThemeBars({ rows, width, height, onDrill, drillMode, reverseMode, transitionOrigin }) {
  const [activeLabel, setActiveLabel] = useState(null);
  const tooltipTimer = useRef(null);

  const showLabelTooltip = (key, name) => {
    clearTimeout(tooltipTimer.current);
    tooltipTimer.current = setTimeout(() => setActiveLabel({ key, name }), 500);
  };
  const hideLabelTooltip = () => {
    clearTimeout(tooltipTimer.current);
    tooltipTimer.current = null;
    setActiveLabel(null);
  };
  const margin = { top: 5, right: 42, bottom: 5, left: Math.min(126, width * 0.38) };
  const plotWidth = Math.max(1, width - margin.left - margin.right);
  const plotHeight = Math.max(1, height - margin.top - margin.bottom);
  const x = d3.scaleLinear()
    .domain([0, d3.max(rows, d => d.count) || 1])
    .nice()
    .range([0, plotWidth]);
  const y = d3.scaleBand()
    .domain(rows.map(d => d.key))
    .range([0, plotHeight])
    .padding(0.24);

  const activeTooltipWidth = activeLabel ? Math.min(260, Math.max(72, width - 16), activeLabel.name.length * 5.9 + 18) : 0;
  const activeTooltipX = 4 - margin.left;

  const transitions = useTransition(rows, {
    keys: d => d.key,
    // When drilling into a theme, every new bar starts at the clicked bar's
    // position and size, then fans out to its own rank and value.
    from: d => (drillMode || reverseMode) && transitionOrigin
      ? { y: transitionOrigin.y, width: transitionOrigin.width, opacity: 0.9, count: transitionOrigin.count }
      : { y: plotHeight + 8, width: 0, opacity: 0, count: 0 },
    enter: d => ({ y: y(d.key), width: x(d.count), opacity: 1, count: d.count }),
    update: d => ({ y: y(d.key), width: x(d.count), opacity: 1, count: d.count }),
    leave: reverseMode && transitionOrigin
      ? { y: transitionOrigin.y, width: transitionOrigin.width, opacity: 0, count: transitionOrigin.count }
      : { width: 0, opacity: 0 },
    config: { mass: 1, tension: 125, friction: 22 },
    trail: 28,
  });

  return (
    <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={drillMode ? 'Top 8 sets in the selected theme' : 'Top 8 LEGO themes'}>
      <g transform={`translate(${margin.left},${margin.top})`}>
        {transitions((style, d) => {
          const rank = rows.findIndex(row => row.key === d.key);
          const barColor = rankColors[rank] || otherColor;
          const selectable = !drillMode;
          return (
            <animated.g
              key={d.key}
              className={`theme-row${selectable ? ' theme-row-clickable' : ''}`}
              style={{
                opacity: style.opacity,
                transform: style.y.to(value => `translate3d(0, ${value}px, 0)`),
              }}
            >
              <text
                x="-10"
                y={y.bandwidth() / 2}
                dy=".32em"
                textAnchor="end"
                className="theme-label"
                aria-label={d.name}
                tabIndex="0"
                onMouseEnter={() => showLabelTooltip(d.key, d.name)}
                onMouseLeave={hideLabelTooltip}
                onFocus={() => showLabelTooltip(d.key, d.name)}
                onBlur={hideLabelTooltip}
              >
                {d.name.length > 19 ? `${d.name.slice(0, 18)}…` : d.name}
              </text>
              <animated.rect
                x="0"
                y="0"
                height={y.bandwidth()}
                width={style.width}
                rx="5"
                className={`theme-bar${selectable ? ' theme-bar-clickable' : ''}`}
                style={{ fill: barColor }}
                onClick={selectable ? () => onDrill(d, {
                  y: y(d.key),
                  width: x(d.count),
                  count: d.count,
                }) : undefined}
                onKeyDown={selectable ? event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onDrill(d, {
                      y: y(d.key),
                      width: x(d.count),
                      count: d.count,
                    });
                  }
                } : undefined}
                role={selectable ? 'button' : undefined}
                tabIndex={selectable ? 0 : undefined}
                aria-label={selectable ? `Explore ${d.name} sets` : undefined}
              />
              <animated.text
                x={style.width.to(value => value + 7)}
                y={y.bandwidth() / 2}
                dy=".32em"
                className="theme-value"
              >
                {style.count.to(value => Math.round(value).toLocaleString('en-US'))}
              </animated.text>
            </animated.g>
          );
        })}
        {activeLabel && rows.some(row => row.key === activeLabel.key) && (
          <g
            className="theme-label-tooltip"
            pointerEvents="none"
            transform={`translate(0, ${y(activeLabel.key) ?? 0})`}
          >
            <rect
              x={activeTooltipX}
              y={y.bandwidth() / 2 - 13}
              width={activeTooltipWidth}
              height="22"
              rx="5"
            />
            <text
              x={activeTooltipX + activeTooltipWidth - 8}
              y={y.bandwidth() / 2 + 2.5}
              textAnchor="end"
              textLength={Math.min(activeLabel.name.length * 5.2, Math.max(40, activeTooltipWidth - 16))}
              lengthAdjust="spacingAndGlyphs"
            >
              {activeLabel.name}
            </text>
          </g>
        )}
      </g>
    </svg>
  );
}

export default function ThemeChart({ data, sets, themeNames, onDrillChange }) {
  const [selectedTheme, setSelectedTheme] = useState(null);
  const [transitionOrigin, setTransitionOrigin] = useState(null);
  const [reverseMode, setReverseMode] = useState(false);

  useEffect(() => {
    if (!reverseMode) return undefined;
    const timer = window.setTimeout(() => setReverseMode(false), 1200);
    return () => window.clearTimeout(timer);
  }, [reverseMode]);

  const themeRows = useMemo(
    () => data.slice().sort((a, b) => b.count - a.count).slice(0, 8)
      .map(d => ({ ...d, key: String(d.id ?? d.name) })),
    [data],
  );

  const setRows = useMemo(() => {
    if (!selectedTheme) return [];
    return sets
      .filter(set => String(set.theme_id) === selectedTheme.key)
      .map(set => ({
        key: String(set.set_num),
        name: set.name || set.set_num,
        count: Number(set.num_parts) || 0,
        setNum: set.set_num,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [selectedTheme, sets]);

  const drillInto = (theme, origin) => {
    setReverseMode(false);
    setTransitionOrigin(origin);
    setSelectedTheme(theme);
    onDrillChange?.(theme.name);
  };
  const reset = () => {
    setReverseMode(true);
    setSelectedTheme(null);
    onDrillChange?.(null);
  };

  const rows = selectedTheme ? setRows : themeRows;

  return (
    <div className="theme-chart-content">
      {selectedTheme && (
        <div className="theme-drill-toolbar">
          <span>Top 8 sets · {selectedTheme.name} · ranked by piece count</span>
          <button type="button" className="theme-reset-button" onClick={reset}>← Back to themes</button>
        </div>
      )}
      <ChartFrame>
        {({ width, height }) => (
          <ThemeBars
            rows={rows}
            width={width}
            height={height}
            onDrill={drillInto}
            drillMode={Boolean(selectedTheme)}
            reverseMode={reverseMode}
            transitionOrigin={transitionOrigin}
          />
        )}
      </ChartFrame>
    </div>
  );
}
