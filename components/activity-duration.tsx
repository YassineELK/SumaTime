import {billedMinutes,duration} from '@/lib/business';
export default function ActivityDuration({start,end,people=1}:{start:number;end:number;people?:number}){
 const valid=Number.isFinite(start)&&Number.isFinite(end)&&end>start&&Number.isInteger(people)&&people>0&&people<=1000;
 return <><div className="duration-preview"><div><span>{people>1?'Durée du créneau':'Temps réel'}</span><strong>{valid?duration(end-start):'—'}</strong></div><div><span>À facturer</span><strong>{valid?duration(billedMinutes(start,end)*people):'—'}</strong></div></div>{valid&&people>1&&<p className="form-note staffing-note">{people} personnes · {duration((end-start)*people)} de prestation au total. Arrondi au quart d’heure par personne.</p>}</>;
}
