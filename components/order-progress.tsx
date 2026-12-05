export function OrderProgress({status,proof}:{status:string;proof?:string}){
 if(status==='cancelled')return <p className="notice">Order cancelled</p>;
 const steps=['Order placed','Design review','In production','Ready for pickup','Collected'];
 const index=status==='completed'?4:status==='ready'?3:status==='processing'?2:proof?1:0;
 return <ol className="order-progress" aria-label="Order progress">{steps.map((step,i)=><li key={step} aria-current={i===index?'step':undefined} className={i<index?'completed':undefined}>{step}</li>)}</ol>;
}
