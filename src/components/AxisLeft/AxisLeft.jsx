import './AxisLeft.css';
export default function AxisLeft({ scale, x, ticks, format = (v) => v }) { return <g className="axis-left" transform={`translate(${x},0)`}>{scale.ticks(ticks).map((tick) => <g key={tick} transform={`translate(0,${scale(tick)})`}><line x2="-5"/><text x="-9" dy=".32em" textAnchor="end">{format(tick)}</text></g>)}</g>; }
