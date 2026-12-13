import './AxisBottom.css';
export default function AxisBottom({ scale, y, ticks, format = (v) => v }) { return <g className="axis-bottom" transform={`translate(0,${y})`}>{scale.ticks(ticks).map((tick) => <g key={tick} transform={`translate(${scale(tick)},0)`}><line y2="5"/><text y="19" textAnchor="middle">{format(tick)}</text></g>)}</g>; }
