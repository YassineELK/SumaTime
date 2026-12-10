import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import React,{act} from 'react';
const dom=new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>',{url:'http://127.0.0.1:5174/'});
for(const k of ['window','document','navigator','HTMLElement','HTMLInputElement','HTMLSelectElement','HTMLTextAreaElement','Node','NodeFilter','HTMLButtonElement','HTMLAnchorElement','SVGElement','Element','DocumentFragment','MutationObserver','getComputedStyle','Event','CustomEvent','MouseEvent','KeyboardEvent','FocusEvent'])Object.defineProperty(globalThis,k,{configurable:true,writable:true,value:dom.window[k]});
globalThis.IS_REACT_ACT_ENVIRONMENT=true;globalThis.requestAnimationFrame=f=>setTimeout(f,0);globalThis.cancelAnimationFrame=clearTimeout;globalThis.ResizeObserver=class{observe(){}unobserve(){}disconnect(){}};
const {createRoot}=await import('react-dom/client');
const {default:BudgetPanel}=await import('../app/budget-panel.tsx');
const wait=(n=0)=>new Promise(r=>setTimeout(r,n));
async function until(check){for(let i=0;i<60;i++){if(check())return;await act(async()=>{await wait(10);});}assert.ok(check(),'UI did not reach expected state');}
const base={me:{id:'qa',name:'QA',role:'partner',active:1},clients:[],members:[],entries:[]};
function button(name){const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===name);assert.ok(b,'button '+name);return b;}
test('provider opens own project and revises remaining hours without financial fields',async()=>{
 let posts=[];const own={goal:2400,actual:1200,remaining:1200,forecast:2400,exhausted:false,reviewed_at:'2026-12-10T12:00:00Z',version:7,comment:''};
 const provider={admin:false,calculated_at:'2026-12-10T12:00:00Z',projects:[{id:'p',name:'Migration QA',client:'ARRG',client_id:'c',status:'active',start_date:'2026-01-01',end_date:'2029-12-31',time_basis:'billable',version:1,own,team:null,warnings:[]}]};
 globalThis.fetch=async(url,init={})=>{if(init.method==='POST'){const body=JSON.parse(init.body);posts.push(body);assert.equal(body.action,'reviseOwn');own.remaining=body.estimate_minutes;own.forecast=own.actual+own.remaining;own.version++;return Response.json({ok:true});}return Response.json(String(url).includes('?entries=')?{entries:[]}:provider);};
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);try{await act(async()=>{root.render(React.createElement(BudgetPanel,{workspace:base,revision:0,onQuick:()=>{},onEntries:()=>{}}));await wait(30);});
 await until(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Migration QA')));
 const card=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Migration QA'));await act(async()=>{card.click();await wait(10);});
 assert.match(document.body.textContent,/Mon objectif/);assert.match(document.body.textContent,/20 h 00/);assert.equal(document.body.textContent.includes('€'),false);assert.equal(document.body.textContent.includes('Paramètres'),false);
 await act(async()=>{button('Réviser mon reste à faire').click();await wait(10);});
 const input=document.querySelector('[role=dialog] input');await act(async()=>{Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype,'value').set.call(input,'25');input.dispatchEvent(new dom.window.Event('input',{bubbles:true}));await wait(0);});
 await act(async()=>{document.querySelector('[role=dialog] form').dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));await wait(20);});
 assert.equal(posts.length,1);assert.equal(posts[0].version,7);assert.equal(posts[0].estimate_minutes,1500);assert.equal('goal_minutes' in posts[0],false);assert.match(document.body.textContent,/45 h 00/);assert.match(document.body.textContent,/Dépassement prévu/);
 }finally{await act(async()=>{root.unmount();await wait(0);});container.remove();}
});
test('contract distinguishes exceeded management target and opens its editable dates',async()=>{
 const contract={id:'c',client_id:'client',client:'ARRG',name:'Contrat QA',start_date:'2026-01-01',end_date:'2029-12-31',opening_date:'2026-01-01',opening_cents:0,cap_cents:14300000,target_cents:10000000,time_basis:'billable',future_rate_cents:10000,support_monthly_cents:0,version:1,actual_cents:4500000,missing_rates:0,remaining_cents:9800000,support_future_cents:4000000,projects_future_cents:3000000,forecast_cents:11500000,margin_cents:2800000,warnings:[],points:[],periods:[],project_ids:[],split:{support:3000000,project:1500000,unclassified:0,opening:0}};
 globalThis.fetch=async()=>Response.json({admin:true,calculated_at:'2026-12-10T12:00:00Z',contracts:[contract],projects:[],unassigned:0});
 const container=document.createElement('div');document.body.appendChild(container);const root=createRoot(container);try{await act(async()=>{root.render(React.createElement(BudgetPanel,{workspace:{...base,me:{...base.me,role:'admin'},clients:[{id:'client',name:'ARRG'}]},revision:0,onQuick:()=>{},onEntries:()=>{}}));await wait(30);});
 await until(()=>document.body.textContent.includes('Repère de gestion dépassé'));
 assert.match(document.body.textContent,/Repère de gestion dépassé/);assert.match(document.body.textContent,/Marge après support et projets prévus/);
 await act(async()=>{button('Paramètres').click();await wait(10);});
 const dates=[...document.querySelectorAll('[role=dialog] input[type=date]')].map(e=>e.value);assert.deepEqual(dates,['2026-01-01','2029-12-31','2026-01-01']);assert.ok(document.querySelector('[role=dialog] input[value="143000.00"]'));
 }finally{await act(async()=>{root.unmount();await wait(0);});container.remove();}
});
