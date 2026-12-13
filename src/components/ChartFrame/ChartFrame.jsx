import useDimensions from '../../hooks/useDimensions';
import './ChartFrame.css';
export default function ChartFrame({ children, className = '' }) {
  const { width, height, containerRef } = useDimensions();
  return <div className={`chart-frame ${className}`} ref={containerRef}>{width > 0 && height > 0 ? children({ width, height }) : <div className="chart-loading">Preparing visualisation…</div>}</div>;
}
