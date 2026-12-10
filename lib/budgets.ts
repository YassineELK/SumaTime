import type { DatabaseSync } from 'node:sqlite';
import { validDate, billableMinutes, realMinutes } from './business';
import { amountCents } from './pricing';
import type { Member } from './types';
import type { BudgetContract, BudgetProject, BudgetAssignment, BudgetEntry, BudgetPeriod, BudgetState, ContractSummary, ProjectSummary, HoursSummary } from './budget-types';
export class BudgetError extends Error { constructor(message: string, public status = 400) { super(message); } }
const days = (a: string, b: string) => Math.max(0, (Date.parse(b) - Date.parse(a)) / 86400000);
const txt = (v: unknown, label: string, max = 120) => { if (typeof v !== 'string' || !v.trim() || v.trim().length > max) throw new BudgetError(label + ' est obligatoire.'); return v.trim(); };
const date = (v: unknown) => { if (typeof v !== 'string' || !validDate(v)) throw new BudgetError('Date invalide.'); return v; };
const money = (v: unknown) => { try { return amountCents(v); } catch { throw new BudgetError('Montant invalide (deux décimales maximum).'); } };
const minutes = (v: unknown): number | null => { if (v == null || v === '') return null; if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > 6000000) throw new BudgetError('Temps invalide.'); return v; };
const live = (db: DatabaseSync, id: string, admin = false) => { const m = db.prepare('SELECT * FROM members WHERE id=? AND active=1').get(id) as Member | undefined; if (!m) throw new BudgetError('Reconnectez-vous.', 401); if (admin && m.role !== 'admin') throw new BudgetError('Accès administrateur requis.', 403); return m; };
const audit = (db: DatabaseSync, actor: string, kind: string, id: string, before: unknown, after: unknown, now: string) => db.prepare('INSERT INTO budget_events(kind,entity_id,actor_id,before_json,after_json,created_at) VALUES(?,?,?,?,?,?)').run(kind,id,actor,JSON.stringify(before ?? null),JSON.stringify(after ?? null),now);
function optimistic(value: {version: number} | undefined, body: Record<string, unknown>) { if (value && value.version !== body.version) throw new BudgetError('Ces données ont changé. Actualisez avant de réessayer.', 409); if (!value && body.version != null) throw new BudgetError('Élément introuvable.',404); }
export function entryMinutes(e: Pick<BudgetEntry,'start'|'end'|'people_count'>, basis: BudgetContract['time_basis']) { return basis === 'billable' ? billableMinutes(e) : realMinutes(e); }
export function entryCost(e: BudgetEntry, c: BudgetContract) { return e.hourly_rate_cents == null ? null : Math.round(entryMinutes(e,c.time_basis)*e.hourly_rate_cents/60); }
// Future work uses the configured client sale rate. Recorded work always uses its snapshot.
export function clientProjectRate(db: DatabaseSync, clientId: string, kind: 'remote'|'onsite') {
 const c=db.prepare('SELECT hourly_rate_cents,onsite_hourly_rate_cents FROM clients WHERE id=?').get(clientId) as {hourly_rate_cents:number|null;onsite_hourly_rate_cents:number|null}|undefined;
 return kind==='onsite' ? c?.onsite_hourly_rate_cents??c?.hourly_rate_cents??null : c?.hourly_rate_cents??null;
}
const hoursValue=(n:number|null,rate:number|null)=>n===0?0:n==null||rate==null?null:Math.round(n*rate/60);
export function hoursSummary(a: BudgetAssignment, actual: number, ended: boolean): HoursSummary {
 const remaining = ended ? 0 : a.estimate_minutes == null ? null : Math.max(0,a.estimate_minutes-(actual-a.baseline_minutes));
 return {available:a.goal_minutes==null?null:a.goal_minutes-actual,goal:a.goal_minutes,actual,remaining,forecast:remaining == null ? null : actual+remaining,exhausted:!ended && remaining===0,reviewed_at:a.reviewed_at,version:a.version,comment:a.comment};
}
function beforeStartWarnings(rows: Pick<BudgetEntry,'date'>[], start: string|null, own=false): string[] {
 const count=start?rows.filter(e=>e.date<start).length:0;
 return count?[`${own?'Vous avez ':''}${count} prestation(s) avant le début envisagé du projet (${start}). Les heures restent comptabilisées.`]:[];
}
function records(db: DatabaseSync) {
 const contracts = db.prepare('SELECT * FROM budget_contracts ORDER BY start_date DESC,name').all() as BudgetContract[];
 const projects = db.prepare('SELECT * FROM budget_projects ORDER BY name').all() as BudgetProject[];
 const assignments = db.prepare('SELECT * FROM budget_assignments').all() as BudgetAssignment[];
 const entries = db.prepare('SELECT e.*,c.name AS client,m.name AS member FROM entries e JOIN clients c ON c.id=e.client_id JOIN members m ON m.id=e.member_id WHERE e.contract_id IS NOT NULL').all() as BudgetEntry[];
 return {contracts,projects,assignments,entries};
}
export function budgetState(db: DatabaseSync, actor: Member, today: string): BudgetState {
 const current=live(db,actor.id); const {contracts,projects,assignments,entries}=records(db);
 const clients=new Map((db.prepare('SELECT id,name FROM clients').all() as {id:string;name:string}[]).map(c=>[c.id,c.name]));
 const names=new Map((db.prepare('SELECT id,name FROM members').all() as {id:string;name:string}[]).map(m=>[m.id,m.name]));
 const projectSummaries: ProjectSummary[] = projects.map(p=>{
  const c=contracts.find(c=>c.id===p.contract_id)!;
  const all=entries.filter(e=>e.project_id===p.id && e.contract_id===c.id && e.date<=today);
  const eligible=all.filter(e=>e.date>=c.opening_date && e.date<=c.end_date);
  const historical=all.filter(e=>e.date<c.opening_date);
  const sumCost=(rows:BudgetEntry[])=>rows.reduce((n,e)=>n+(entryCost(e,c)??0),0);
  const historicalLinked=sumCost(historical),currentCost=sumCost(eligible);
  const historicalCost=p.opening_source==='entries'?historicalLinked:p.opening_cents??0;
  const missing=eligible.filter(e=>entryCost(e,c)===null).length+(p.opening_source==='entries'?historical.filter(e=>entryCost(e,c)===null).length:0);
  const openingUnknown=p.opening_source==='amount'&&p.opening_cents==null;
  const actual=historicalCost+currentCost;
  const ended=p.status==='done'||p.status==='cancelled';
  const team=assignments.filter(a=>a.project_id===p.id).map(a=>({...a,member:names.get(a.member_id)||'Prestataire',hours:hoursSummary(a,all.filter(e=>e.member_id===a.member_id).reduce((n,e)=>n+entryMinutes(e,c.time_basis),0),ended)}));
  const rate=clientProjectRate(db,c.client_id,p.rate_kind);
  const goal=p.goal_basis==='hours'?hoursValue(p.goal_minutes,rate):p.goal_cents;
  const goalHours=p.goal_basis==='hours'?p.goal_minutes:goal==null||rate==null||rate===0?null:Math.round(goal*60/rate);
  let remainingMinutes:number|null=null;
  const warnings:string[]=beforeStartWarnings(all,p.start_date);
  if(openingUnknown) warnings.push('Consommation antérieure du projet à préciser.');
  if(p.opening_source==='amount'&&historicalLinked>historicalCost) warnings.push('Les prestations historiques dépassent le montant de reprise du projet : vérifiez la ventilation.');
  if(missing) warnings.push(`${missing} prestation(s) sans tarif client historique.`);
  let remaining: number|null=ended?0:p.forecast_mode==='amount'?(p.estimate_cents==null?null:Math.max(0,p.estimate_cents-((p.opening_cents??0)+currentCost-p.baseline_cents))):null;
  if(p.forecast_mode==='hours') {
   if(p.estimate_source==='manual') remainingMinutes=ended?0:p.estimate_minutes==null?null:Math.max(0,p.estimate_minutes-(eligible.reduce((n,e)=>n+entryMinutes(e,c.time_basis),0)-p.baseline_minutes));
   else {
    if(team.length&&team.every(a=>a.hours.remaining!=null)) remainingMinutes=ended?0:team.reduce((n,a)=>n+a.hours.remaining!,0);
    if(!ended&&all.some(e=>!team.some(a=>a.member_id===e.member_id))) { remainingMinutes=null;warnings.push('Un intervenant du projet ne possède pas encore d’affectation.'); }
   }
   remaining=ended?0:hoursValue(remainingMinutes,rate);
   if(!ended&&remaining==null) warnings.push('Renseignez le reste à faire en heures et le tarif du client.');
  }
  if(p.goal_basis==='hours'&&goal==null) warnings.push('Tarif client manquant : objectif financier non valorisé.');
  if(db.prepare("SELECT 1 FROM budget_events WHERE kind='allocation' AND created_at>? AND (json_extract(before_json,'$.project_id')=? OR json_extract(after_json,'$.project_id')=?) LIMIT 1").get(p.reviewed_at,p.id,p.id))warnings.push('Des prestations ont été reclassées depuis la dernière estimation : vérifiez le reste à faire.');
  if(team.some(a=>a.reviewed_at>p.reviewed_at)) warnings.push('Un prestataire a révisé son reste à faire : vérifiez la prévision du projet.');
  if(remaining==null) warnings.push('Reste à faire financier inconnu.');
  if(!ended&&remaining===0) warnings.push('Estimation épuisée : confirmez la fin du projet ou révisez son reste à faire.');
  if(!ended&&(!p.start_date||!p.end_date)) warnings.push('Calendrier du projet à préciser.');
  if(!ended&&p.end_date&&p.end_date<today) warnings.push('Période prévue terminée : revoyez le projet.');
  if(days(p.reviewed_at.slice(0,10),today)>30&&!ended) warnings.push('Estimation non révisée depuis plus de 30 jours.');
  return {...p,historical_cents:historicalCost,historical_linked_cents:historicalLinked,historical_minutes:historical.reduce((n,e)=>n+entryMinutes(e,c.time_basis),0),historical_count:historical.length,current_cents:currentCost,current_minutes:eligible.reduce((n,e)=>n+entryMinutes(e,c.time_basis),0),current_count:eligible.length,available_cents:goal==null||missing||openingUnknown?null:goal-actual,goal_cents:goal,goal_hours:goalHours,rate_cents:rate,remaining_minutes:remainingMinutes,time_basis:c.time_basis,client_id:c.client_id,client:clients.get(c.client_id)||'',contract_name:c.name,actual_cents:actual,missing_rates:missing,remaining_cents:remaining,forecast_cents:remaining==null||missing||openingUnknown?null:actual+remaining,warnings,minutes:all.reduce((n,e)=>n+entryMinutes(e,c.time_basis),0),assignments:team};
 });
 if(current.role!=='admin') return {admin:false,calculated_at:new Date().toISOString(),projects:projectSummaries.filter(p=>p.assignments.some(a=>a.member_id===current.id)).map(p=>{
  const a=p.assignments.find(a=>a.member_id===current.id)!;
  const sum=(key:'goal'|'actual'|'remaining'|'forecast')=>p.assignments.some(a=>a.hours[key]==null)?null:p.assignments.reduce((n,a)=>n+a.hours[key]!,0);
  return {time_basis:p.time_basis,id:p.id,name:p.name,client_id:p.client_id,client:p.client,status:p.status,start_date:p.start_date,end_date:p.end_date,version:p.version,own:a.hours,team:a.share_team?{goal:sum('goal'),actual:p.minutes,remaining:sum('remaining'),forecast:sum('remaining')==null?null:p.minutes+sum('remaining')!}:null,warnings:[...beforeStartWarnings(entries.filter(e=>e.project_id===p.id&&e.contract_id===p.contract_id&&e.member_id===current.id&&e.date<=today),p.start_date,true),...(a.hours.remaining==null?['Reste à faire à estimer.']:[]),...(a.hours.exhausted?['Estimation épuisée : signalez la fin du travail ou réévaluez le reste à faire.']:[]),...(days(a.reviewed_at.slice(0,10),today)>30&&!['done','cancelled'].includes(p.status)?['Estimation à réviser (plus de 30 jours).']:[])]};
 })};
 const periods=db.prepare('SELECT * FROM budget_periods ORDER BY start_date').all() as BudgetPeriod[];
 const summaries: ContractSummary[]=contracts.map(c=>{
  const rows=entries.filter(e=>e.contract_id===c.id && e.date>=c.opening_date && e.date<=today && e.date<=c.end_date);
  const ps=projectSummaries.filter(p=>p.contract_id===c.id);
  const missing=rows.filter(e=>entryCost(e,c)===null).length;
  const actual=(c.opening_cents??0)+rows.reduce((n,e)=>n+(entryCost(e,c)??0),0);
  const warnings:string[]=[];
  if(c.opening_cents==null) warnings.push('Historique incomplet : consommation de reprise inconnue.');
  if(c.cap_cents==null) warnings.push('Plafond contractuel à préciser.');
  if(missing) warnings.push(`${missing} prestation(s) sans tarif client historique : consommé partiel.`);
  if(rows.some(e=>e.work_kind==='unclassified')) warnings.push('Des prestations restent à classer (déjà incluses dans le consommé).');
  const cutoff=today<c.end_date?today:c.end_date;
  const first=new Date(cutoff.slice(0,7)+'-01T12:00:00Z');first.setUTCMonth(first.getUTCMonth()-3);
  const sampleStart=first.toISOString().slice(0,10),sampleEnd=cutoff.slice(0,7)+'-01';
  const sample=rows.filter(e=>e.work_kind==='support'&&e.date>=sampleStart&&e.date<sampleEnd);
  let monthly=c.support_basis==='hours'?hoursValue(c.support_monthly_minutes,clientProjectRate(db,c.client_id,c.support_rate_kind)):c.support_monthly_cents;
  if(c.support_basis!=='hours' && monthly==null && c.opening_date<=sampleStart && c.start_date<=sampleStart && sample.length && !rows.some(e=>e.date>=sampleStart&&e.date<sampleEnd&&(e.work_kind==='unclassified'||entryCost(e,c)==null))) monthly=Math.round(sample.reduce((n,e)=>n+(entryCost(e,c)??0),0)/3);
  const futureDays=days(today>c.opening_date?today:c.opening_date,c.end_date);
  const support=futureDays===0?0:monthly==null?null:Math.round(monthly*futureDays/(365.2425/12));
  if(support==null) warnings.push('Support futur inconnu : historique de trois mois insuffisant ou estimation mensuelle manquante.');
  const projectFuture=ps.some(p=>p.remaining_cents==null)?null:ps.reduce((n,p)=>n+p.remaining_cents!,0);
  if(projectFuture==null) warnings.push('Des projets n’ont pas encore de reste à faire valorisé.');
  if(ps.some(p=>p.warnings.length)) warnings.push('Des estimations projet demandent une vérification.');
  if(c.opening_cents!=null&&ps.reduce((n,p)=>n+p.historical_cents,0)>c.opening_cents) warnings.push('La reprise ventilée des projets dépasse le solde de reprise du contrat.');
  const forecast=c.opening_cents==null||missing||support==null||projectFuture==null?null:actual+support+projectFuture;
  const knownForecast=actual+(support??0)+ps.reduce((n,p)=>n+(p.remaining_cents??0),0);
  const forecastMissing=[...(c.opening_cents==null?['Consommation antérieure à préciser']:[]),...(missing?['Prestations sans tarif historique']:[]),...(support==null?['Support futur à estimer']:[]),...ps.filter(p=>p.remaining_cents==null).map(p=>'Travail restant à estimer : '+p.name)];

  const split={support:0,project:0,unclassified:0,opening:c.opening_cents??0}; for(const e of rows) split[e.work_kind]+=entryCost(e,c)??0;
  const ownPeriods=periods.filter(p=>p.contract_id===c.id);
  for(let i=0;i<ownPeriods.length;i++) if(i===0?ownPeriods[i].start_date>c.start_date:days(ownPeriods[i-1].end_date,ownPeriods[i].start_date)>1) warnings.push('Les périodes de suivi ne couvrent pas tout le contrat.');
  if(ownPeriods.length&&ownPeriods.at(-1)!.end_date<c.end_date) warnings.push('La fin du contrat n’a pas de période de suivi.');
  const dates=new Set<string>([c.opening_date,cutoff,c.end_date]);
  const step=Math.max(1,Math.ceil(days(c.opening_date,c.end_date)/24));
  for(let n=0;n<days(c.opening_date,c.end_date);n+=step) dates.add(new Date(Date.parse(c.opening_date)+n*86400000).toISOString().slice(0,10));
  const points=[...dates].filter(d=>d>=c.opening_date&&d<=c.end_date).sort().map(d=>{
   if(d<=today) return {date:d,actual:c.opening_cents==null?null:(c.opening_cents??0)+rows.filter(e=>e.date<=d).reduce((n,e)=>n+(entryCost(e,c)??0),0),forecast:d===cutoff&&forecast!=null?actual:null,known_forecast:d===cutoff?actual:null};
   const fraction=futureDays?Math.min(1,days(today>c.opening_date?today:c.opening_date,d)/futureDays):1;
   const projectsAtDate=ps.reduce((n,p)=>{const a=p.start_date&&p.start_date>today?p.start_date:today; const b=p.end_date||c.end_date;return n+(p.remaining_cents??0)*(d>=b?1:d<=a?0:Math.min(1,days(a,d)/Math.max(1,days(a,b))));},0);
   return {date:d,actual:null,forecast:forecast==null?null:Math.round(actual+(support??0)*fraction+projectsAtDate),known_forecast:Math.round(actual+(support??0)*fraction+projectsAtDate)};
  });
  return {...c,known_forecast_cents:knownForecast,known_margin_cents:c.cap_cents==null?null:c.cap_cents-knownForecast,forecast_missing:forecastMissing,client_rate_cents:clientProjectRate(db,c.client_id,'remote'),client_onsite_rate_cents:clientProjectRate(db,c.client_id,'onsite'),client:clients.get(c.client_id)||'',actual_cents:actual,missing_rates:missing,remaining_cents:c.cap_cents==null||c.opening_cents==null||missing?null:c.cap_cents-actual,support_future_cents:support,projects_future_cents:projectFuture,forecast_cents:forecast,margin_cents:c.cap_cents==null||forecast==null?null:c.cap_cents-forecast,warnings:[...new Set(warnings)],split,points,periods:ownPeriods,project_ids:ps.map(p=>p.id)};
 });
 return {admin:true,contracts:summaries,projects:projectSummaries,unassigned:Number((db.prepare('SELECT COUNT(*) AS n FROM entries WHERE contract_id IS NULL').get() as {n:number}).n),calculated_at:new Date().toISOString()};
}
export function checkProject(db: DatabaseSync, actor: Member, projectId: unknown, clientId: string, entryDate: string, owner=actor.id) {
 actor=live(db,actor.id);
 if(projectId==null||projectId==='') return null;
 const id=txt(projectId,'Le projet');
 const p=db.prepare('SELECT p.*,c.client_id,c.start_date AS contract_start,c.end_date AS contract_end FROM budget_projects p JOIN budget_contracts c ON c.id=p.contract_id WHERE p.id=?').get(id) as (BudgetProject&{client_id:string;contract_start:string;contract_end:string})|undefined;
 if(!p||p.client_id!==clientId||entryDate<p.contract_start||entryDate>p.contract_end) throw new BudgetError('Ce projet ne correspond pas au client et à la période de prestation.');
 if(actor.role!=='admin'&&!db.prepare('SELECT 1 FROM budget_assignments WHERE project_id=? AND member_id=?').get(id,owner)) throw new BudgetError('Vous n’êtes pas affecté à ce projet.',403);
 if(p.status==='cancelled') throw new BudgetError('Ce projet est annulé.');
 return p;
}
export function setEntryProject(db:DatabaseSync,actor:Member,id:string,projectId:unknown) {
 actor=live(db,actor.id); const e=db.prepare('SELECT * FROM entries WHERE id=?').get(id) as BudgetEntry|undefined; if(e&&e.member_id!==actor.id&&actor.role!=='admin')throw new BudgetError('Prestation inaccessible.',403); if(!e) throw new BudgetError('Prestation introuvable.',404);
 const p=checkProject(db,actor,projectId,e.client_id,e.date,e.member_id);
 db.prepare('UPDATE entries SET project_id=?,work_kind=?,contract_id=COALESCE(?,contract_id) WHERE id=?').run(p?.id??null,p?'project':'support',p?.contract_id??null,id);
}
export function mutateBudget(db: DatabaseSync, actor: Member, body: Record<string,unknown>, now: string, today: string) {
 const me=live(db,actor.id); const action=body.action;
 if(action==='reviseOwn') {
  const id=txt(body.project_id,'Le projet'); const a=db.prepare('SELECT * FROM budget_assignments WHERE project_id=? AND member_id=?').get(id,me.id) as BudgetAssignment|undefined;
  if(!a) throw new BudgetError('Projet inaccessible.',403);optimistic(a,body);
  const state=budgetState(db,me,today);const hours=state.admin?state.projects.find(p=>p.id===id)?.assignments.find(a=>a.member_id===me.id)?.hours:state.projects.find(p=>p.id===id)?.own;
  if(!hours) throw new BudgetError('Projet inaccessible.',403);
  const p=db.prepare('SELECT status FROM budget_projects WHERE id=?').get(id) as {status:string};if(['done','cancelled'].includes(p.status)) throw new BudgetError('Ce projet est terminé ou annulé.',409);
  const comment=typeof body.comment==='string'?body.comment.trim():'';if(comment.length>1000) throw new BudgetError('Commentaire trop long.');
  const estimate=minutes(body.estimate_minutes);if(estimate==null) throw new BudgetError('Renseignez les heures restant à réaliser.');
  db.prepare('UPDATE budget_assignments SET estimate_minutes=?,baseline_minutes=?,comment=?,reviewed_at=?,version=version+1 WHERE project_id=? AND member_id=?').run(estimate,hours.actual,comment,now,id,me.id);
  audit(db,me.id,'estimate',id+':'+me.id,a,{estimate_minutes:estimate,baseline_minutes:hours.actual,comment},now);return {ok:true};
 }
 live(db,actor.id,true);
 if(action==='saveContract') {
  const id=body.id?txt(body.id,'Le contrat'):crypto.randomUUID();const old=db.prepare('SELECT * FROM budget_contracts WHERE id=?').get(id) as BudgetContract|undefined;optimistic(old,body);
  const client=txt(body.client_id,'Le client'),name=txt(body.name,'Le nom'),start=date(body.start_date),end=date(body.end_date),opening=date(body.opening_date);
  if(!db.prepare('SELECT 1 FROM clients WHERE id=?').get(client)||start>end||opening<start||opening>end) throw new BudgetError('Client ou période du contrat invalide.');
  if(old&&old.client_id!==client) throw new BudgetError('Le client d’un contrat existant ne peut pas être remplacé.');
  if(db.prepare('SELECT id FROM budget_contracts WHERE client_id=? AND id<>? AND start_date<=? AND end_date>=?').get(client,id,end,start)) throw new BudgetError('Un autre contrat de ce client couvre déjà une partie de cette période.');
  if(db.prepare('SELECT id FROM budget_projects WHERE contract_id=? AND ((start_date IS NOT NULL AND start_date<?) OR (end_date IS NOT NULL AND end_date>?))').get(id,start,end)) throw new BudgetError('Les projets datés doivent rester dans la période du contrat.');
  if(!['billable','actual'].includes(String(body.time_basis))) throw new BudgetError('Choisissez la base de temps.');
  if(old&&old.time_basis!==body.time_basis&&(db.prepare('SELECT 1 FROM budget_projects WHERE contract_id=?').get(id))) throw new BudgetError('La base de temps est verrouillée dès qu’un projet existe pour préserver ses estimations.');
  const cap=money(body.cap),target=old?.target_cents??null,initial=money(body.opening),rate=body.future_rate===undefined?old?.future_rate_cents??null:money(body.future_rate),monthly=money(body.support_monthly);
  const supportBasis=String(body.support_basis??old?.support_basis??'amount'),supportRateKind=String(body.support_rate_kind??old?.support_rate_kind??'remote');
  if(!['amount','hours'].includes(supportBasis)||!['remote','onsite'].includes(supportRateKind)) throw new BudgetError('Unité ou tarif du support invalide.');
  const supportMinutes=minutes(body.support_monthly_minutes===undefined?old?.support_monthly_minutes:body.support_monthly_minutes);
  const rawPeriods=body.periods??[];if(!Array.isArray(rawPeriods)||rawPeriods.length>60) throw new BudgetError('60 périodes de suivi maximum.');
  const periods=rawPeriods.map((r:Record<string,unknown>)=>{if(!r||typeof r!=='object'||Array.isArray(r))throw new BudgetError('Période invalide.');return ({name:txt(r.name,'Le nom de période'),start:date(r.start_date),end:date(r.end_date),target:money(r.target)});}).sort((a,b)=>a.start.localeCompare(b.start));
  for(let i=0;i<periods.length;i++) if(periods[i].start<start||periods[i].end>end||periods[i].start>periods[i].end||(i>0&&periods[i-1].end>=periods[i].start)) throw new BudgetError('Les périodes doivent rester dans le contrat et ne pas se chevaucher.');
  if(initial!=null&&Number((db.prepare('SELECT COALESCE(SUM(opening_cents),0) AS n FROM budget_projects WHERE contract_id=?').get(id) as {n:number}).n)>initial) throw new BudgetError('La reprise ventilée des projets dépasse la consommation initiale du contrat.');
  if(old) db.prepare('UPDATE budget_contracts SET name=?,start_date=?,end_date=?,cap_cents=?,target_cents=?,opening_date=?,opening_cents=?,time_basis=?,future_rate_cents=?,support_monthly_cents=?,version=version+1,updated_at=? WHERE id=?').run(name,start,end,cap,target,opening,initial,String(body.time_basis),rate,monthly,now,id);
  else db.prepare('INSERT INTO budget_contracts(id,client_id,name,start_date,end_date,cap_cents,target_cents,opening_date,opening_cents,time_basis,future_rate_cents,support_monthly_cents,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,client,name,start,end,cap,target,opening,initial,String(body.time_basis),rate,monthly,now,now);
  db.prepare('UPDATE budget_contracts SET support_basis=?,support_monthly_minutes=?,support_rate_kind=? WHERE id=?').run(supportBasis,supportMinutes,supportRateKind,id);
  db.prepare('DELETE FROM budget_periods WHERE contract_id=?').run(id);for(const p of periods)db.prepare('INSERT INTO budget_periods VALUES(?,?,?,?,?,?)').run(crypto.randomUUID(),id,p.name,p.start,p.end,p.target);
  // Only metadata changes. Rates, times, tickets and billing state remain untouched.
  db.prepare("UPDATE entries SET contract_id=NULL,project_id=NULL,work_kind=CASE WHEN project_id IS NOT NULL THEN 'unclassified' ELSE work_kind END,version=version+1 WHERE contract_id=? AND (date<? OR date>?)").run(id,start,end);
  db.prepare('UPDATE entries SET contract_id=?,version=version+1 WHERE client_id=? AND date BETWEEN ? AND ? AND contract_id IS NULL').run(id,client,start,end);
  audit(db,me.id,'contract',id,old,{...body,id},now);return {ok:true,id};
 }
 if(action==='saveProject') {
  const id=body.id?txt(body.id,'Le projet'):crypto.randomUUID();const old=db.prepare('SELECT * FROM budget_projects WHERE id=?').get(id) as BudgetProject|undefined;optimistic(old,body);
  const contract=txt(body.contract_id,'Le contrat'),c=db.prepare('SELECT * FROM budget_contracts WHERE id=?').get(contract) as BudgetContract|undefined;if(!c)throw new BudgetError('Contrat introuvable.');
  if(old&&old.contract_id!==contract) throw new BudgetError('Le contrat d’un projet existant ne peut pas être remplacé.');
  const name=txt(body.name,'Le nom'),status=String(body.status),mode=String(body.forecast_mode);if(!['planned','active','done','cancelled'].includes(status)||!['amount','hours'].includes(mode)) throw new BudgetError('État ou mode de prévision invalide.');
  const start=body.start_date?date(body.start_date):null,end=body.end_date?date(body.end_date):null;
  if((start&&(start<c.start_date||start>c.end_date))||(end&&(end<c.start_date||end>c.end_date))||(start&&end&&start>end))throw new BudgetError('Les dates du projet doivent rester dans la période du contrat.');
  // A new project planned after takeover starts without an opening balance.
  // Changing an existing project's dates must never reset its recorded history.
  const startsAfterTakeover=!old&&start!=null&&start>c.opening_date;
  const goal=money(body.goal),declaredOpening=startsAfterTakeover?0:body.opening===undefined&&old?old.opening_cents:money(body.opening),estimate=money(body.estimate);
  const openingSource=startsAfterTakeover?'entries':String(body.opening_source??old?.opening_source??(declaredOpening===0?'entries':'amount'));
  const opening=openingSource==='entries'?0:declaredOpening;
  if(!['entries','amount'].includes(openingSource)) throw new BudgetError('Origine de l’historique invalide.');
  const goalBasis=String(body.goal_basis??old?.goal_basis??'amount'),source=String(body.estimate_source??old?.estimate_source??'team'),rateKind=String(body.rate_kind??old?.rate_kind??'remote');
  if(!['amount','hours'].includes(goalBasis)||!['manual','team'].includes(source)||!['remote','onsite'].includes(rateKind)) throw new BudgetError('Unité ou tarif de prévision invalide.');
  const goalMinutes=minutes(body.goal_minutes===undefined?old?.goal_minutes:body.goal_minutes),estimateMinutes=minutes(body.estimate_minutes===undefined?old?.estimate_minutes:body.estimate_minutes);

  const others=Number((db.prepare('SELECT COALESCE(SUM(opening_cents),0) AS n FROM budget_projects WHERE contract_id=? AND id<>?').get(contract,id) as {n:number}).n);
  if(c.opening_cents!=null&&opening!=null&&others+opening>c.opening_cents)throw new BudgetError('La reprise des projets ne peut pas dépasser le solde de reprise du contrat.');
  const rows=db.prepare('SELECT * FROM entries WHERE project_id=? AND date>=? AND date<=?').all(id,c.opening_date,today<c.end_date?today:c.end_date) as BudgetEntry[];
  const baseline=(opening??0)+rows.reduce((n,e)=>n+(entryCost(e,c)??0),0);
  if(old) db.prepare('UPDATE budget_projects SET name=?,status=?,start_date=?,end_date=?,goal_cents=?,opening_cents=?,forecast_mode=?,estimate_cents=?,baseline_cents=?,reviewed_at=?,version=version+1,updated_at=? WHERE id=?').run(name,status,start,end,goal,opening,mode,estimate,baseline,now,now,id);
  else db.prepare('INSERT INTO budget_projects(id,contract_id,name,status,start_date,end_date,goal_cents,opening_cents,forecast_mode,estimate_cents,baseline_cents,reviewed_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id,contract,name,status,start,end,goal,opening,mode,estimate,baseline,now,now,now);
  db.prepare('UPDATE budget_projects SET opening_source=? WHERE id=?').run(openingSource,id);
  const baselineMinutes=(db.prepare('SELECT start,end,people_count FROM entries WHERE project_id=? AND date>=? AND date<=?').all(id,c.opening_date,today<c.end_date?today:c.end_date) as BudgetEntry[]).reduce((n,e)=>n+entryMinutes(e,c.time_basis),0);
  db.prepare('UPDATE budget_projects SET goal_basis=?,goal_minutes=?,estimate_source=?,estimate_minutes=?,baseline_minutes=?,rate_kind=? WHERE id=?').run(goalBasis,goalMinutes,source,estimateMinutes,baselineMinutes,rateKind,id);
  audit(db,me.id,'project',id,old,{...body,id,opening:opening==null?null:(opening/100).toFixed(2),opening_source:openingSource,baseline_cents:baseline},now);return {ok:true,id};
 }
 if(action==='removeAssignment') {
  const project=txt(body.project_id,'Le projet'),member=txt(body.member_id,'Le prestataire');
  const old=db.prepare('SELECT * FROM budget_assignments WHERE project_id=? AND member_id=?').get(project,member) as BudgetAssignment|undefined;if(!old)throw new BudgetError('Affectation introuvable.',404);optimistic(old,body);
  db.prepare('DELETE FROM budget_assignments WHERE project_id=? AND member_id=?').run(project,member);audit(db,me.id,'assignment-removed',project+':'+member,old,null,now);return {ok:true};
 }
 if(action==='saveAssignment') {
  const project=txt(body.project_id,'Le projet'),member=txt(body.member_id,'Le prestataire');
  const p=db.prepare('SELECT p.*,c.time_basis,c.client_id FROM budget_projects p JOIN budget_contracts c ON c.id=p.contract_id WHERE p.id=?').get(project) as (BudgetProject&{time_basis:BudgetContract['time_basis'];client_id:string})|undefined;
  if(!p||!db.prepare('SELECT 1 FROM members WHERE id=? AND active=1').get(member))throw new BudgetError('Projet ou prestataire introuvable.');
  const old=db.prepare('SELECT * FROM budget_assignments WHERE project_id=? AND member_id=?').get(project,member) as BudgetAssignment|undefined;optimistic(old,body);
  if(typeof body.share_team!=='boolean')throw new BudgetError('Visibilité équipe invalide.');
  if(body.goal_unit!=null&&!['hours','amount'].includes(String(body.goal_unit))) throw new BudgetError('Unité du quota invalide.');
  const quotaRate=clientProjectRate(db,p.client_id,p.rate_kind),quotaAmount=body.goal_unit==='amount'?money(body.goal_amount):null;
  if(quotaAmount!=null&&quotaAmount>0&&(quotaRate==null||quotaRate<=0)) throw new BudgetError('Renseignez le tarif client pour convertir ce budget en heures.');
  const goal=body.goal_unit==='amount'?minutes(quotaAmount==null?null:quotaAmount===0?0:Math.floor(quotaAmount*60/quotaRate!)):minutes(body.goal_minutes),estimate=minutes(body.estimate_minutes);
  const rows=db.prepare('SELECT start,end,people_count FROM entries WHERE project_id=? AND member_id=? AND date<=?').all(project,member,today) as {start:number;end:number;people_count?:number}[];
  const baseline=rows.reduce((n,e)=>n+entryMinutes(e,p.time_basis),0);
  db.prepare(`INSERT INTO budget_assignments(project_id,member_id,goal_minutes,estimate_minutes,baseline_minutes,share_team,reviewed_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(project_id,member_id) DO UPDATE SET goal_minutes=excluded.goal_minutes,estimate_minutes=excluded.estimate_minutes,baseline_minutes=excluded.baseline_minutes,share_team=excluded.share_team,reviewed_at=excluded.reviewed_at,version=budget_assignments.version+1`).run(project,member,goal,estimate,baseline,Number(body.share_team),now);
  audit(db,me.id,'assignment',project+':'+member,old,body,now);return {ok:true};
 }
 if(action==='bulkPreview'||action==='bulkAllocate') {
  if(!Array.isArray(body.items)||!body.items.length||body.items.length>1000)throw new BudgetError('Sélectionnez entre 1 et 1 000 prestations.');
  const contract=txt(body.contract_id,'Le contrat'),c=db.prepare('SELECT * FROM budget_contracts WHERE id=?').get(contract) as BudgetContract|undefined;if(!c)throw new BudgetError('Contrat introuvable.');
  const project=body.project_id?txt(body.project_id,'Le projet'):null;
  const kind=project?'project':body.work_kind;if(!['support','unclassified','project'].includes(String(kind)))throw new BudgetError('Classement invalide.');
  const ids=new Set<string>(); const selected=body.items.map((item:{id:string;version:number})=>{
   if(!item||typeof item.id!=='string'||!Number.isSafeInteger(item.version)||item.version<1||ids.has(item.id))throw new BudgetError('Sélection invalide ou dupliquée.');ids.add(item.id);
   const e=db.prepare('SELECT e.*,c.name AS client,m.name AS member FROM entries e JOIN clients c ON c.id=e.client_id JOIN members m ON m.id=e.member_id WHERE e.id=?').get(item.id) as BudgetEntry|undefined;
   if(!e||e.version!==item.version)throw new BudgetError('Une prestation a changé. Actualisez toute la sélection.',409);
   if(e.client_id!==c.client_id||e.date<c.start_date||e.date>c.end_date)throw new BudgetError('Une prestation ne correspond pas au client ou à la période du contrat.');
   if(e.billed&&body.allow_billed!==true)throw new BudgetError('La sélection contient des prestations facturées. Autorisez explicitement leur reclassement administratif.');
   if(project)checkProject(db,me,project,e.client_id,e.date,e.member_id);return e;
  });
  const preview={count:selected.length,minutes:selected.reduce((n,e)=>n+entryMinutes(e,c.time_basis),0),billed:selected.filter(e=>e.billed).length};
  if(action==='bulkPreview')return preview;
  for(const e of selected) {db.prepare('UPDATE entries SET contract_id=?,project_id=?,work_kind=?,version=version+1,updated_at=? WHERE id=?').run(contract,project,String(kind),now,e.id);audit(db,me.id,'allocation',e.id,{contract_id:e.contract_id,project_id:e.project_id,work_kind:e.work_kind},{contract_id:contract,project_id:project,work_kind:kind},now);}
  return {ok:true,...preview};
 }
 throw new BudgetError('Action inconnue.');
}
