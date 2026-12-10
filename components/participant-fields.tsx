'use client';
import type {State} from '@/lib/types';
export default function ParticipantFields({data,memberId,people,disabled=false,ownerLocked=false,onChange}:{data:State;memberId:string;people:number;disabled?:boolean;ownerLocked?:boolean;onChange:(memberId:string,people:number)=>void}){
 const owner=data.members.find(m=>m.id===memberId)||data.me;
 if(data.me?.role!=='admin')return null;
 const options=data.members.filter(m=>m.active||m.id===memberId);
 return <div className="participant-fields"><label>Prestataire<select aria-label="Prestataire de l’activité" required disabled={disabled||ownerLocked} value={memberId} onChange={e=>onChange(e.target.value,1)}>{(['person','company'] as const).map(kind=><optgroup key={kind} label={kind==='company'?'Entreprises prestataires':'Intervenants individuels'}>{options.filter(m=>(m.kind??'person')===kind).map(m=><option key={m.id} value={m.id}>{m.name}{!m.active?' (archivé)':''}</option>)}</optgroup>)}</select></label>{owner?.kind==='company'&&<label>Nombre de personnes<input aria-label="Nombre de personnes" type="number" inputMode="numeric" min={1} max={1000} step={1} required disabled={disabled} value={people||''} onChange={e=>onChange(memberId,Number(e.target.value))}/><small>Effectif pour cette activité. Des activités simultanées sont possibles pour cette entreprise.</small></label>}</div>;
}
