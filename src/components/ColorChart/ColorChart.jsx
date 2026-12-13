import { useEffect, useMemo, useRef, useState } from 'react';
import { animated, useSpring, useTransition } from '@react-spring/web';
import ChartFrame from '../ChartFrame/ChartFrame';
import './ColorChart.css';

const formatNumber = value => Number(value || 0).toLocaleString('en-US');

export default function ColorChart({ data, usage = {} }) {
  const [selectedId, setSelectedId] = useState(null);
  const [closing, setClosing] = useState(false);
  const gridRef = useRef(null);
  const originRef = useRef(null);
  const [panelStyle, panelApi] = useSpring(() => ({
    x: 0, y: 0, width: 0, height: 0, opacity: 0,
    config: { tension: 210, friction: 27 },
  }));

  const openColor = (event, id) => {
    const grid = gridRef.current;
    if (!grid) return;
    const gridRect = grid.getBoundingClientRect();
    const cardRect = event.currentTarget.getBoundingClientRect();
    const origin = {
      x: cardRect.left - gridRect.left, y: cardRect.top - gridRect.top,
      width: cardRect.width, height: cardRect.height,
    };
    originRef.current = origin;
    setClosing(false);
    setSelectedId(String(id));
    panelApi.set({ ...origin, opacity: 0.96 });
    requestAnimationFrame(() => {
      if (!gridRef.current) return;
      panelApi.start({
        x: 0, y: 0, width: gridRef.current.clientWidth,
        height: gridRef.current.clientHeight, opacity: 1,
      });
    });
  };

  const closeColor = () => {
    const origin = originRef.current;
    if (!origin) { setSelectedId(null); return; }
    setClosing(true);
    panelApi.start({
      ...origin, opacity: 0.96,
      onRest: () => { setSelectedId(null); setClosing(false); },
    });
  };

  const totalParts = useMemo(
    () => Object.values(usage).reduce((sum, item) => sum + item.parts, 0),
    [usage],
  );

  const rows = useMemo(() => data
    .filter(color => Number(color.id) >= 0
      && /^[0-9a-f]{6}$/i.test(String(color.rgb))
      && Number(usage[String(color.id)]?.parts) > 0)
    .map(color => ({
      ...color,
      partsInPeriod: usage[String(color.id)].parts,
      setsInPeriod: usage[String(color.id)].sets,
      yearly: usage[String(color.id)].yearly || [],
    }))
    .sort((a, b) => b.partsInPeriod - a.partsInPeriod)
    .slice(0, 12), [data, usage]);

  useEffect(() => {
    if (selectedId !== null && !rows.some(row => String(row.id) === String(selectedId))) {
      setSelectedId(null);
    }
  }, [rows, selectedId]);

  const transitions = useTransition(rows, {
    keys: color => color.id,
    from: { opacity: 0, y: 6, scale: 0.98 },
    enter: { opacity: 1, y: 0, scale: 1 },
    update: { opacity: 1, y: 0, scale: 1 },
    leave: { opacity: 0, y: -4, scale: 0.99 },
    trail: 12,
    config: { tension: 260, friction: 26, clamp: true },
  });

  const selected = rows.find(row => String(row.id) === String(selectedId));
  const topYears = selected?.yearly.slice().sort((a, b) => b.parts - a.parts).slice(0, 5) || [];

  return (
    <ChartFrame>{() => (
      <div ref={gridRef} className={`color-swatches${selected ? ' has-selection' : ''}`} role="list" aria-label="The 12 most-used LEGO colours in the selected period">
        {selected && (
          <animated.article
            className={`color-expanded-card${closing ? ' is-closing' : ''}`}
            role="listitem"
            style={{
              left: panelStyle.x, top: panelStyle.y,
              width: panelStyle.width, height: panelStyle.height,
              opacity: panelStyle.opacity,
            }}
          >
            <div className="color-expanded-heading">
              <div className="color-expanded-identity">
                <span className="color-chip color-chip-large" style={{ backgroundColor: `#${selected.rgb}` }} aria-hidden="true"><i /></span>
                <div>
                  <span className="color-detail-eyebrow">SELECTED COLOUR</span>
                  <h4>{selected.name}</h4>
                  <small>Colour ID #{selected.id} · HEX #{String(selected.rgb).toUpperCase()}</small>
                </div>
              </div>
              <button type="button" className="color-reset-button" onClick={closeColor}>← Back to the 12 colours</button>
            </div>
            <div className="color-detail-content">
              <div className="color-detail-stats">
                <div className="color-detail-stat">
                  <strong>{formatNumber(selected.partsInPeriod)}</strong>
                  <span>pieces recorded</span>
                </div>
                <div className="color-detail-stat">
                  <strong>{formatNumber(selected.setsInPeriod)}</strong>
                  <span>sets containing this colour</span>
                </div>
                <div className="color-detail-stat">
                  <strong>{totalParts ? `${(selected.partsInPeriod / totalParts * 100).toLocaleString('en-US', { maximumFractionDigits: 1 })}%` : '0%'}</strong>
                  <span>of all coloured pieces</span>
                </div>
              </div>
              <div className="color-year-breakdown">
                <div className="color-year-title">Years when it appears most</div>
                {topYears.length ? topYears.map(item => (
                  <div className="color-year-row" key={item.year}>
                    <span>{item.year}</span>
                    <div className="color-year-track"><i style={{ width: `${Math.max(3, item.parts / topYears[0].parts * 100)}%` }} /></div>
                    <strong>{formatNumber(item.parts)}</strong>
                  </div>
                )) : <span className="color-no-data">No yearly data for this period.</span>}
              </div>
            </div>
          </animated.article>
        )}
        {transitions((style, color) => (
            <animated.button
              type="button"
              className="color-swatch"
              role="listitem"
              key={color.id}
              onClick={event => openColor(event, color.id)}
              style={{
                opacity: selected ? 0 : style.opacity,
                transform: style.y.to(y => `translateY(${y}px)`),
                pointerEvents: selected ? 'none' : 'auto',
              }}
              aria-label={`Show details for ${color.name}, ${formatNumber(color.partsInPeriod)} pieces`}
            >
              <span className="color-chip" style={{ backgroundColor: `#${color.rgb}` }} aria-hidden="true"><i /></span>
              <span className="color-meta">
                <strong title={color.name}>{color.name}</strong>
                <small>{formatNumber(color.partsInPeriod)} pieces</small>
              </span>
              <span className="color-open-hint" aria-hidden="true">↗</span>
            </animated.button>
          ))}
      </div>
    )}</ChartFrame>
  );
}
