import { animated, useSpring } from '@react-spring/web';
import './MetricCard.css';
export default function MetricCard({ label, value, note, icon: Icon, tone = 'red' }) { const spring = useSpring({ number: Number(value) || 0, from: { number: 0 }, config: { tension: 110, friction: 22 } }); return <article className={`metric-card metric-${tone}`}><div className="metric-top"><span>{label}</span><span className="metric-icon"><Icon size={17}/></span></div><animated.strong>{spring.number.to((n) => Math.round(n).toLocaleString('en-US'))}</animated.strong><small>{note}</small></article>; }
