import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
const file=join(mkdtempSync(join(tmpdir(),'sumatime-projects-')),'qa.sqlite'),url='http://127.0.0.1:8788';
const env={...process.env,DATABASE_PATH:file,SETUP_TOKEN:randomBytes(32).toString('hex'),APP_URL:url,ENTRA_ENABLED:'false',ENTRA_AUTO_PROVISION:'false',LDAP_ENABLED:'false',HOSTNAME:'127.0.0.1',PORT:'8788',NEXT_TELEMETRY_DISABLED:'1'};
const child=spawn(process.execPath,['.next/standalone/server.js'],{env,stdio:['ignore','pipe','pipe']});let logs='',db,checks=0;child.stdout.on('data',c=>logs+=c);child.stderr.on('data',c=>logs+=c);
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
function session(id){const token=randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,Date.now()+3600000);return token;}
async function request(token,body,path='/api/budgets',origin=url){const r=await fetch(url+path,{method:body?'POST':'GET',headers:{...(token?{Cookie:'sumatoni_session='+token}:{}),...(body?{'Content-Type':'application/json',Origin:origin}:{})},...(body?{body:JSON.stringify(body)}:{})});return{status:r.status,body:await r.json()};}
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Brussels',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
try{
 for(let n=0;n<200;n++){if(child.exitCode!==null)throw Error(logs);try{if((await fetch(url+'/api/auth')).ok&&existsSync(file))break;}catch{}if(n===199)throw Error('not ready');await new Promise(r=>setTimeout(r,200));}
 db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON;PRAGMA busy_timeout=5000');
 for(const[id,role]of[['owner','admin'],['alice','partner'],['bob','partner']]){db.prepare('INSERT INTO members(id,email,name,role,active,created_at) VALUES(?,?,?,?,1,?)').run(id,id+'@qa.invalid',id,role,'now');db.prepare("INSERT INTO accounts VALUES (?,?,'local','qa-hash',0)").run(id,id+'@qa.invalid');}
 db.exec("INSERT INTO clients(id,name,active,hourly_rate_cents) VALUES('c','ARRG QA',1,10000),('d','Autre QA',1,8000)");
 const owner=session('owner'),alice=session('alice'),bob=session('bob');
 eq((await request(null)).status,401);eq((await request(alice,{action:'saveContract'})).status,403);eq((await request(owner,{action:'saveContract'},'/api/budgets','https://foreign.invalid')).status,403);
 const contract={action:'saveContract',id:'contract',client_id:'c',name:'Contrat de test',start_date:'2026-01-01',end_date:'2029-12-31',opening_date:'2026-01-01',opening:'0',cap:'143000',target:'100000',time_basis:'billable',support_monthly:'0',future_rate:'100',periods:[]};
 eq((await request(owner,contract)).status,200);eq((await request(owner,{...contract,id:'overlap'})).status,400);
 eq((await request(owner,{action:'saveProject',id:'p',contract_id:'contract',name:'Projet QA',status:'active',forecast_mode:'hours',goal:'10000',estimate:'10000',opening:'0',start_date:'2026-01-01',end_date:'2029-12-31'})).status,200);
 eq((await request(owner,{action:'saveAssignment',project_id:'p',member_id:'alice',goal_minutes:2400,estimate_minutes:2400,share_team:false})).status,200);
 const id=randomUUID(),entry={action:'saveEntry',id,client_id:'c',date:today,start:'09:00',end:'11:00',ticket_source:'pending',glpi_ticket_id:null,description:'QA',on_site:false,project_id:'p'};
 eq((await request(alice,entry,'/api/time')).status,200);eq((await request(alice,entry,'/api/time')).status,200,'same UUID is safe to retry');
 let state=(await request(owner)).body;eq(state.projects[0].actual_cents,20000);eq(state.projects[0].remaining_cents,380000);eq(state.contracts[0].forecast_cents,400000);
 const publicEntry=(await request(alice,null,'/api/budgets?entries=p')).body.entries[0];
 for(const field of ['amount_cents','hourly_rate_cents','opening_source','budget_period'])eq(field in publicEntry,false,'provider entries exclude '+field);
 const valuedEntry=(await request(owner,null,'/api/budgets?entries=p')).body.entries[0];eq(valuedEntry.amount_cents,20000);eq(valuedEntry.budget_period,'current');
 let personal=(await request(alice)).body;eq(personal.projects[0].own.actual,120);eq(personal.projects[0].own.remaining,2280);eq(personal.projects[0].own.forecast,2400);eq(personal.projects[0].team,null);
 for(const forbidden of ['cents','hourly_rate','contract_name','assignments'])eq(JSON.stringify(personal).includes(forbidden),false,forbidden+' not exposed');
 eq((await request(bob)).body.projects.length,0);eq((await request(bob,null,'/api/budgets?entries=p')).status,403);eq((await request(alice,null,'/api/budgets?history=p')).status,403);
 eq((await request(alice,{action:'reviseOwn',project_id:'p',version:1,estimate_minutes:3000,goal_minutes:1,comment:'Besoin de temps supplémentaire'})).status,200);
 eq((await request(alice)).body.projects[0].own.goal,2400);eq((await request(alice)).body.projects[0].own.forecast,3120);eq((await request(owner)).body.contracts[0].forecast_cents,520000);
 eq((await request(alice,{action:'reviseOwn',project_id:'p',version:1,estimate_minutes:0})).status,409);
 eq((await request(alice,{...entry,id:randomUUID(),start:'12:00',end:'13:00',project_id:'missing'},'/api/time')).status,400);eq(db.prepare('SELECT COUNT(*) AS n FROM entries').get().n,1,'bad allocation rolls back the entry');
 eq((await request(owner,null,'/api/time?from=2026-01-01&to=2029-12-31')).status,200,'four-year ledger supported');
 const before=db.prepare('SELECT member_id,client_id,ticket,date,start,end,billed,hourly_rate_cents FROM entries WHERE id=?').get(id);
 const items=[{id,version:1}];
 const preview=await request(owner,{action:'bulkPreview',items,contract_id:'contract',work_kind:'support'});eq(preview.status,200);eq(preview.body.count,1);eq(db.prepare('SELECT project_id FROM entries WHERE id=?').get(id).project_id,'p','preview does not mutate');
 eq((await request(owner,{action:'bulkAllocate',items,contract_id:'contract',work_kind:'support'})).status,200);eq(db.prepare('SELECT member_id,client_id,ticket,date,start,end,billed,hourly_rate_cents FROM entries WHERE id=?').get(id),before);
 eq((await request(owner,{action:'bulkAllocate',items,contract_id:'contract',project_id:'p'})).status,409);
 eq((await request(alice,{action:'bulkAllocate',items,contract_id:'contract',project_id:'p'})).status,403);
 eq((await request(owner,{action:'removeAssignment',project_id:'p',member_id:'alice',version:2})).status,200);eq((await request(alice)).body.projects.length,0);eq((await request(alice,null,'/api/budgets?entries=p')).status,403);
 eq((await request(owner,null,'/api/budgets?history=contract')).body.events.length,1);
 const manual={action:'saveProject',id:'manual',contract_id:'contract',name:'Estimation responsable',status:'active',forecast_mode:'hours',estimate_source:'manual',estimate_minutes:600,goal_basis:'hours',goal_minutes:1200,opening_source:'entries',opening:'0',start_date:'2026-01-01',end_date:'2029-12-31'};
 eq((await request(owner,manual)).status,200);state=(await request(owner)).body;eq(state.projects.find(p=>p.id==='manual').remaining_cents,100000);eq(state.projects.find(p=>p.id==='manual').goal_cents,200000);
 eq((await request(owner,{...contract,version:1,opening_date:'2026-02-01',opening:'100',support_monthly:null})).status,200);
 const historicId=randomUUID();const beforeHistoric=(await request(owner)).body.contracts[0].actual_cents;
 eq((await request(owner,{...entry,id:historicId,date:'2026-01-05',project_id:'manual'},'/api/time')).status,200);
 state=(await request(owner)).body;const mp=state.projects.find(p=>p.id==='manual');eq(mp.historical_cents,20000);eq(mp.actual_cents,20000);eq(mp.remaining_minutes,600);eq(state.contracts[0].actual_cents,beforeHistoric,'historical project does not add contract consumption twice');
 eq(state.contracts[0].forecast_cents,null);eq(state.contracts[0].known_forecast_cents>state.contracts[0].actual_cents,true);eq(state.contracts[0].forecast_missing.includes('Support futur à estimer'),true);eq(state.contracts[0].points.at(-1).known_forecast,state.contracts[0].known_forecast_cents);
 eq((await request(owner,{action:'saveAssignment',project_id:'manual',member_id:'bob',goal_unit:'amount',goal_amount:'1000',estimate_minutes:600,share_team:false})).status,200);eq((await request(bob)).body.projects[0].own.goal,600);
 const futureProject={action:'saveProject',id:'future',contract_id:'contract',name:'Projet après reprise',status:'planned',start_date:'2027-01-01',end_date:'2027-12-31',opening_source:'amount',opening:'100',goal:'1000',forecast_mode:'hours',estimate_source:'manual',estimate_minutes:600};
 eq((await request(owner,futureProject)).status,200);state=(await request(owner)).body;let future=state.projects.find(p=>p.id==='future');eq(future.opening_cents,0);eq(future.opening_source,'entries');eq(future.actual_cents,0);eq(future.remaining_cents,100000);const normalizedAudit=JSON.parse((await request(owner,null,'/api/budgets?history=future')).body.events[0].after_json);eq(normalizedAudit.opening,'0.00');eq(normalizedAudit.opening_source,'entries');
 eq((await request(owner,{action:'saveAssignment',project_id:'future',member_id:'bob',goal_minutes:600,estimate_minutes:600,share_team:false})).status,200);
 const contractBeforeFuture=(await request(owner)).body.contracts[0];const earlyId=randomUUID();eq((await request(bob,{...entry,id:earlyId,project_id:'future'},'/api/time')).status,200);
 state=(await request(owner)).body;future=state.projects.find(p=>p.id==='future');eq(future.actual_cents,20000);eq(future.remaining_cents,80000);eq(future.warnings.some(w=>w.includes('1 prestation(s) avant le début envisagé')),true);eq(state.contracts[0].actual_cents,contractBeforeFuture.actual_cents+20000);eq(state.contracts[0].known_forecast_cents,contractBeforeFuture.known_forecast_cents,'actual replaces planned work once');
 const personalFuture=(await request(bob)).body.projects.find(p=>p.id==='future');eq(personalFuture.own.actual,120);eq(personalFuture.warnings.some(w=>w.includes('Vous avez 1 prestation(s) avant')),true);
 const personalEarly=(await request(bob,null,'/api/budgets?entries=future')).body.entries[0];eq(personalEarly.before_start,true);for(const field of ['amount_cents','hourly_rate_cents','opening_source','budget_period'])eq(field in personalEarly,false,'early provider entry excludes '+field);
 const legacyProject={action:'saveProject',id:'legacy',contract_id:'contract',name:'Reprise manuelle existante',status:'active',start_date:'2026-01-01',end_date:'2027-12-31',opening:'50',opening_source:'amount',goal:'1000',forecast_mode:'amount',estimate:'100'};
 eq((await request(owner,legacyProject)).status,200);const legacyId=randomUUID();eq((await request(owner,{...entry,id:legacyId,date:'2026-01-05',start:'14:00',end:'14:15',project_id:'legacy'},'/api/time')).status,200);const legacyEntry=db.prepare('SELECT * FROM entries WHERE id=?').get(legacyId);
 eq((await request(owner,{...legacyProject,version:1,start_date:'2027-01-01'})).status,200);const legacy=(await request(owner)).body.projects.find(p=>p.id==='legacy');eq(legacy.opening_cents,5000);eq(legacy.actual_cents,5000);eq(legacy.minutes,15);eq(legacy.warnings.some(w=>w.includes('avant le début envisagé')),true);eq(db.prepare('SELECT * FROM entries WHERE id=?').get(legacyId),legacyEntry,'moving project start preserves the complete entry');
 db.exec("UPDATE accounts SET must_change=1 WHERE member_id='owner'");eq((await request(owner)).status,403);db.exec("UPDATE accounts SET must_change=0 WHERE member_id='owner';UPDATE members SET role='partner' WHERE id='owner'");eq((await request(owner,{action:'saveContract'})).status,403);
 eq(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');eq(db.prepare('PRAGMA foreign_key_check').all(),[]);
 console.log(checks+' budget/project API assertions passed. Temporary database only.');
}catch(e){console.error(logs);throw e;}finally{db?.close();child.kill();await new Promise(r=>child.once('exit',r));}
