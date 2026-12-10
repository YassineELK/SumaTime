'use client';
import {useEffect,useState} from 'react';
type Option={id:string;name:string;client_id:string;start_date:string;end_date:string};
export default function BudgetProjectField({clientId,date,value,onChange,disabled=false}:{clientId:string;date?:string;value?:string|null;onChange:(id:string)=>void;disabled?:boolean}){
 const [options,setOptions]=useState<Option[]>([]),[error,setError]=useState(false);
 useEffect(()=>{const c=new AbortController();fetch('/api/budgets?options=1',{cache:'no-store',signal:c.signal}).then(async r=>{if(!r.ok)throw Error();return r.json() as Promise<{projects:Option[]}>;}).then(r=>{if(!Array.isArray(r.projects))throw Error('Réponse projet invalide');setOptions(r.projects);}).catch(e=>{if(e.name!=='AbortError')setError(true);});return()=>c.abort();},[]);
 const available=options.filter(p=>p.client_id===clientId&&(!date||(date>=p.start_date&&date<=p.end_date)));
 return <label className="budget-project-field">Classement de la prestation<select value={value||''} disabled={disabled||error} onChange={e=>onChange(e.target.value)}><option value="">Support</option>{value&&!available.some(p=>p.id===value)&&<option value={value}>Projet associé (vérifier le client et la date)</option>}{available.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><small>{error?'Projets indisponibles : le rattachement existant est conservé.':'Le contrat du client est déterminé automatiquement par la date.'}</small></label>;
}
