'use client';
export type OrderPoint={day:string;count:number};
export function AdminOrdersChart({points,statusCounts}:{points:OrderPoint[];statusCounts:{status:string;count:number}[]}){
 const total=points.reduce((sum,p)=>sum+p.count,0);
 const max=Math.max(1,...points.map(p=>p.count));
 const width=720,height=210,pad={top:18,right:14,bottom:30,left:32};
 const plotW=width-pad.left-pad.right,plotH=height-pad.top-pad.bottom;
 const step=points.length>1?plotW/(points.length-1):0;
 const coords=points.map((p,i)=>({x:pad.left+i*step,y:pad.top+plotH-(p.count/max)*plotH,p}));
 const line=coords.map((c,i)=>(i?'L':'M')+c.x.toFixed(1)+' '+c.y.toFixed(1)).join(' ');
 const area=coords.length?line+' L'+coords[coords.length-1].x.toFixed(1)+' '+(pad.top+plotH)+' L'+coords[0].x.toFixed(1)+' '+(pad.top+plotH)+' Z':'';
 const labelEvery=Math.max(1,Math.ceil(points.length/7));
 return <section className="admin-chart panel" aria-label="Orders in the last 14 days">
  <div className="admin-chart-head"><div><p className="eyebrow">ORDER ACTIVITY</p><h2>Orders · last 14 days</h2></div><strong className="admin-chart-total">{total} <span>total</span></strong></div>
  {total===0?<p className="admin-chart-empty">No orders placed yet. The chart will show daily order counts as they arrive.</p>:<>
   <svg viewBox={'0 0 '+width+' '+height} className="admin-chart-svg" role="img" aria-label={'Daily orders over '+points.length+' days, '+total+' total'}>
    <defs><linearGradient id="adminOrdersFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#1d4ed8" stopOpacity=".28"/><stop offset="100%" stopColor="#1d4ed8" stopOpacity="0"/></linearGradient></defs>
    {[0,.5,1].map(t=>{const y=pad.top+plotH-t*plotH;return <g key={t}><line x1={pad.left} x2={width-pad.right} y1={y} y2={y} stroke="#dbe5f3" strokeDasharray="4 4"/><text x={pad.left-6} y={y+4} textAnchor="end" fontSize="10" fill="#64748b">{Math.round(t*max)}</text></g>})}
    {area&&<path d={area} fill="url(#adminOrdersFill)"/>}
    {line&&<path d={line} fill="none" stroke="#1d4ed8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>}
    {coords.map((c,i)=><g key={c.p.day}><circle cx={c.x} cy={c.y} r="4" fill="#fff" stroke="#1d4ed8" strokeWidth="2"><title>{c.p.day}: {c.p.count} orders</title></circle>{i%labelEvery===0&&<text x={c.x} y={height-8} textAnchor="middle" fontSize="10" fill="#64748b">{c.p.day.slice(5)}</text>}</g>)}
   </svg>
   <div className="admin-chart-legend">{statusCounts.length?statusCounts.map(s=><span key={s.status} className="admin-chart-pill"><i/>{s.status.replaceAll('_',' ')} <strong>{s.count}</strong></span>):<span className="admin-chart-pill"><i/>No orders yet</span>}</div>
  </>}
 </section>;
}
