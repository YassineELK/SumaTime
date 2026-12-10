import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
const file=join(mkdtempSync(join(tmpdir(),'sumatime-companies-')),'qa.sqlite'),url='http://127.0.0.1:8789';
const env={...process.env,DATABASE_PATH:file,SETUP_TOKEN:randomBytes(32).toString('hex'),APP_URL:url,ENTRA_ENABLED:'false',ENTRA_AUTO_PROVISION:'false',LDAP_ENABLED:'false',HOSTNAME:'127.0.0.1',PORT:'8789',NEXT_TELEMETRY_DISABLED:'1'};
const child=spawn(process.execPath,['.next/standalone/server.js'],{env,stdio:['ignore','pipe','pipe']});let logs='',db,checks=0;child.stdout.on('data',c=>logs+=c);child.stderr.on('data',c=>logs+=c);
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);checks++;};
function session(id){const token=randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(createHash('sha256').update(token).digest('hex'),id,Date.now()+3600000);return token;}
async function request(token,body,path='/api/time'){const r=await fetch(url+path,{method:body?'POST':'GET',headers:{...(token?{Cookie:'sumatoni_session='+token}:{}),...(body?{'Content-Type':'application/json',Origin:url}:{})},...(body?{body:JSON.stringify(body)}:{})});const value=r.headers.get('content-type')?.includes('text/csv')?await r.text():await r.json();return{status:r.status,body:value};}
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Brussels',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const query='/api/time?from='+today+'&to='+today;
const csvRows=s=>s.replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(';').map(c=>c.slice(1,-1)));
try{
 for(let n=0;n<200;n++){if(child.exitCode!==null)throw Error(logs);try{if((await fetch(url+'/api/auth')).ok&&existsSync(file))break;}catch{}if(n===199)throw Error('not ready');await new Promise(r=>setTimeout(r,200));}
 db=new DatabaseSync(file);db.exec('PRAGMA foreign_keys=ON;PRAGMA busy_timeout=5000');
 for(const[id,role]of[['owner','admin'],['alice','partner'],['bob','partner']]){db.prepare('INSERT INTO members(id,email,name,role,active,created_at) VALUES(?,?,?,?,1,?)').run(id,id+'@qa.invalid',id,role,'now');db.prepare("INSERT INTO accounts VALUES (?,?,'local','qa-hash',0)").run(id,id+'@qa.invalid');}
 db.exec("INSERT INTO clients(id,name,active,hourly_rate_cents) VALUES('c','Client QA',1,10000)");
 const owner=session('owner'),alice=session('alice');
 eq((await request(alice,{action:'company',name:'Forbidden'})).status,403);
 const created=await request(owner,{action:'company',name:'Entreprise QA'});eq(created.status,200);const company=created.body.id;
 eq((await request(owner,{action:'company',name:'entreprise qa'})).status,409,'duplicate company');
 eq({...db.prepare('SELECT kind,role FROM members WHERE id=?').get(company)},{kind:'company',role:'partner'});
 eq(db.prepare('SELECT COUNT(*) AS n FROM accounts WHERE member_id=?').get(company).n,0,'company has no account');
 let state=(await request(owner,null,query)).body;eq(state.members.find(m=>m.id===company).email,'','internal placeholder not exposed');
 const contract={action:'saveContract',id:'contract',client_id:'c',name:'Contrat QA',start_date:'2026-01-01',end_date:'2029-12-31',opening_date:'2026-01-01',opening:'0',cap:'10000',time_basis:'billable',support_monthly:'0',future_rate:'100',periods:[]};
 eq((await request(owner,contract,'/api/budgets')).status,200);
 eq((await request(owner,{action:'saveProject',id:'p',contract_id:'contract',name:'Projet QA',status:'active',forecast_mode:'hours',estimate_source:'manual',estimate_minutes:1200,goal_basis:'hours',goal_minutes:1200,opening_source:'entries',opening:'0',start_date:'2026-01-01',end_date:'2029-12-31'},'/api/budgets')).status,200);
 eq((await request(owner,{action:'memberFee',id:company,travel_fee:'15'})).status,200,'company travel setting');
 eq((await request(owner,{member_id:company,effective_from:'2026-01-01',hourly_rate:'80',version:0},'/api/provider-rate')).status,200,'company remuneration setting');
 const entry={action:'saveEntry',id:randomUUID(),member_id:company,people_count:3,client_id:'c',date:today,start:'09:00',end:'12:00',ticket_source:'pending',glpi_ticket_id:null,description:'PRIVATE note',on_site:true,project_id:'p'};
 eq((await request(alice,entry)).status,403,'provider cannot delegate');eq((await request(owner,{...entry,member_id:'alice'})).status,400,'individual cannot have headcount');
 eq((await request(owner,entry)).status,200,'3 person activity');eq((await request(owner,entry)).status,200,'safe retry');
 eq((await request(owner,{...entry,people_count:2})).status,409,'UUID cannot silently change count');eq((await request(owner,{...entry,member_id:'bob',people_count:1})).status,409,'UUID cannot change owner');
 const stored=db.prepare('SELECT * FROM entries WHERE id=?').get(entry.id);eq([stored.start,stored.end,stored.people_count,stored.recorded_by_member_id],[540,720,3,'owner']);
 let budget=(await request(owner,null,'/api/budgets')).body;let p=budget.projects.find(p=>p.id==='p');eq(p.minutes,540,'9 actual person-hours');eq(p.actual_cents,90000);eq(p.remaining_cents,110000);eq(budget.contracts[0].forecast_cents,200000,'actual replaces remaining once');
 const detail=(await request(owner,null,'/api/budgets?entries=p')).body.entries[0];eq(detail.people_count,3);eq(detail.amount_cents,90000);
 const second={...entry,id:randomUUID(),start:'10:00',end:'11:00',people_count:2,project_id:null};eq((await request(owner,second)).status,200,'parallel company activity');
 const a={...entry,id:randomUUID(),member_id:'alice',people_count:1,on_site:false,project_id:null};eq((await request(owner,a)).status,200,'parallel distinct person');eq((await request(owner,{...a,id:randomUUID()})).status,409,'same person overlap refused');eq((await request(owner,{...a,id:randomUUID(),member_id:'bob'})).status,200,'different individual overlap allowed');
 eq(db.prepare('SELECT COUNT(*) AS n FROM travel_days WHERE member_id=?').get(company).n,1,'one travel per company day/client');
 const client=csvRows((await request(owner,null,query+'&client=c&member='+company+'&export=client')).body);eq(client[0].length,8);eq(client.slice(1).map(r=>[r[3],r[7]]),[['9,00','3'],['2,00','2']]);eq(/PRIVATE|Entreprise QA|8000|90000/.test(JSON.stringify(client)),false,'client privacy');
 const supplier=csvRows((await request(owner,null,query+'&member='+company+'&export=partner')).body);eq(supplier.every(r=>r.length===18),true);eq(supplier.at(-1)[16],'895,00','11h x 80 plus single travel 15');
 const summary=csvRows((await request(owner,null,query+'&member='+company+'&export=summary')).body);eq(summary[1][5],'660');eq(summary[1][7],'1100,00');eq(summary[1][8],'1');
 const personal=(await request(alice,null,query)).body;eq(personal.entries.length,1);eq(personal.entries[0].recorded_by_member_id,undefined);eq(personal.entries[0].hourly_rate_cents,null);eq(personal.entries[0].member_id,'alice');
 db.exec("UPDATE clients SET hourly_rate_cents=20000 WHERE id='c'");
 eq((await request(owner,{...entry,version:1,people_count:4})).status,200);eq(db.prepare('SELECT hourly_rate_cents FROM entries WHERE id=?').get(entry.id).hourly_rate_cents,10000,'historical sale price retained');
 eq((await request(owner,{...entry,version:1,people_count:2})).status,409,'stale version');eq((await request(owner,{...entry,version:2,member_id:'alice',people_count:1})).status,409,'existing owner immutable');
 eq((await request(owner,{action:'restoreEntryRange',id:entry.id,version:2,date:today,start:'09:00',end:'12:15'})).status,200,'resize permits company overlap');eq(db.prepare('SELECT people_count FROM entries WHERE id=?').get(entry.id).people_count,4);
 const oldClient=structuredClone(entry);delete oldClient.people_count;eq((await request(owner,{...oldClient,version:3})).status,200,'old client omitting count keeps four');eq(db.prepare('SELECT people_count FROM entries WHERE id=?').get(entry.id).people_count,4);
 eq((await request(owner,{action:'billed',id:entry.id,version:4,billed:true})).status,200);eq((await request(owner,{...entry,version:5,people_count:2})).status,409,'billed entry locked');eq((await request(owner,{action:'billed',id:entry.id,version:5,billed:false})).status,200);
 eq((await request(owner,{action:'memberActive',id:company,active:false})).status,200);eq((await request(owner,{...second,id:randomUUID()})).status,400,'archived company cannot get new work');eq((await request(owner,{...entry,version:6,people_count:2})).status,200,'archived existing activity remains editable');
 for(const count of [0,-1,1.5,1001,'3'])eq((await request(owner,{...a,id:randomUUID(),start:'14:00',end:'15:00',people_count:count})).status,400,'invalid count '+count);
 eq((await request(alice,{action:'start',member_id:company,people_count:3,client_id:'c'},'/api/workday')).status,400,'individual timer cannot delegate');
 eq(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');eq(db.prepare('PRAGMA foreign_key_check').all(),[]);
 console.log(checks+' company activity API assertions passed. Temporary database only.');
}catch(e){console.error(logs);throw e;}finally{db?.close();child.kill();await new Promise(r=>child.once('exit',r));}
