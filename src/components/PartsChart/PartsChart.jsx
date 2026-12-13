import { useMemo } from 'react';
import * as d3 from 'd3';
import { animated, useTransition } from '@react-spring/web';
import ChartFrame from '../ChartFrame/ChartFrame';
import './PartsChart.css';
const colors=['#e4312b','#ffbd17','#2876bd','#3c9651','#f28c28','#8d65b2','#1b9a9a','#e66b91'];
export default function PartsChart({data}) {
  const rows=useMemo(()=>data.slice().sort((a,b)=>b.count-a.count).slice(0,8),[data]);
  const transitions=useTransition(rows,{keys:d=>d.name,from:{opacity:0},enter:{opacity:1},update:{opacity:1},trail:45,config:{tension:160,friction:22}});
  return <ChartFrame>{({width,height})=>{const cols=width<430?2:4,gap=12,max=d3.max(rows,d=>d.count)||1;return <div className="parts-grid" style={{gridTemplateColumns:`repeat(${cols},minmax(0,1fr))`}}>{transitions((style,d,i)=><animated.div key={d.name} className="part-tile" style={{opacity:style.opacity}}><div className="part-tile-top"><span className="part-dot" style={{background:colors[i%colors.length]}}/><small>{d.count.toLocaleString('en-US')}</small></div><strong>{d.name}</strong><div className="part-track"><span style={{width:`${d.count/max*100}%`,background:colors[i%colors.length]}}/></div></animated.div>)}</div>}}</ChartFrame>;
}
