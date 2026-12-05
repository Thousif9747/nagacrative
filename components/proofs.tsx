import {publishProof,decideProof} from '../app/actions';
type Proof={id:string;version:number;decision:string;note:string};
export function Proofs({proofs,owner=false,record,type}:{proofs:Proof[];owner?:boolean;record:string;type:'order'|'request'}){
 return <div className="records">{proofs.slice().sort((a,b)=>b.version-a.version).map((proof,i)=><div key={proof.id} className="notice">
 <a href={'/account/proof/'+proof.id}>Open private proof v{proof.version} →</a><p>{proof.decision.replaceAll('_',' ')}{proof.note&&' · '+proof.note}</p>
 {!owner&&i===0&&proof.decision==='pending'&&<form className="fields" action={decideProof}><input type="hidden" name="id" value={proof.id}/><input type="hidden" name="type" value={type}/><label>Correction notes<textarea name="note" maxLength={1000}/></label><div className="actions"><button className="button compact" name="decision" value="approved">Approve design</button><button className="button outline compact" name="decision" value="changes_requested">Request changes</button></div></form>}
 </div>)}{owner&&<form className="fields" action={publishProof}><input type="hidden" name="record" value={record}/><input type="hidden" name="type" value={type}/><label>Upload versioned design proof<input type="file" name="file" accept="image/jpeg,image/png,image/webp" required/></label><button className="button compact">Send for approval</button></form>}</div>;
}
