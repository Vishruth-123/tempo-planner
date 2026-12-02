import {test} from 'node:test';
import assert from 'node:assert/strict';
import {askAssistant,requestSchema,responseSchema,readAssistantRequest,validateImage,MAX_IMAGE_BYTES,assistantContext,type AssistantDraft,type AssistantRequest} from '../lib/assistant.ts';
import {blank,findSlot,eventConflicts,type Task} from '../lib/planner.ts';
import {taskSchema} from '../lib/tasks.ts';
const draft:AssistantDraft={kind:'event',title:'AIS meeting',date:'',time:'19:00',minutes:null,location:'ECSW 2.210',notes:''};
const input:AssistantRequest={message:'I have to go to an AIS meeting at 7pm at ECSW room 2.210',history:[],pendingDraft:null,context:{localDate:'2026-12-02',localTime:'11:00',timezone:'America/Chicago',scheduleSummary:'{}'}};
function fake(value:unknown,check?:(body:any)=>void):typeof fetch{return (async (_url,options)=>{check?.(JSON.parse(String(options?.body)));return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(value)}]}}]});}) as typeof fetch;}
test('general answers remain chat without a calendar draft',async()=>{
 const answer=await askAssistant({...input,message:'Explain machine learning simply.'},'test-key','gemini-2.5-flash',fake({intent:'chat',reply:'Machine learning finds patterns in examples.',draft:null}));
 assert.equal(answer.draft,null);assert.equal(answer.intent,'chat');
 assert.equal(responseSchema.safeParse({...answer,draft}).success,false);
});
test('AIS extraction preserves room, short title and missing date; no automatic invented date',async()=>{
 const answer=await askAssistant(input,'test-key','gemini-2.5-flash',fake({intent:'draft',reply:'Here is your event.',draft}));
 assert.equal(answer.intent,'clarify');assert.equal(answer.draft?.title,'AIS meeting');assert.equal(answer.draft?.location,'ECSW 2.210');assert.equal(answer.draft?.date,'');assert.match(answer.reply,/date/);
});
test('follow-up transmits previous draft, history and local timezone',async()=>{
 const complete={...draft,date:'2026-12-03',minutes:60};
 const answer=await askAssistant({...input,message:'Tomorrow, one hour',pendingDraft:draft,history:[{role:'user',text:input.message},{role:'assistant',text:'Which day and how long?'}]},'test-key','gemini-2.5-flash',fake({intent:'draft',reply:'Review this event.',draft:complete},body=>{
 const context=JSON.parse(body.contents[0].parts[0].text);assert.equal(context.pendingDraft.location,'ECSW 2.210');assert.equal(context.history.length,2);assert.equal(context.context.timezone,'America/Chicago');assert.equal(body.generationConfig.thinkingConfig.thinkingBudget,0);
 }));assert.equal(answer.draft?.date,'2026-12-03');
});
test('image payload reaches Gemini inline; it is not stored as a draft field',async()=>{
 const image={mimeType:'image/png' as const,data:'iVBORw0KGgo='};
 await askAssistant({...input,image,message:''},'test-key','gemini-2.5-flash',fake({intent:'clarify',reply:'Which year?',draft},body=>assert.deepEqual(body.contents[0].parts[1].inlineData,image)));
});
test('invalid images, excessive size and invalid dates are rejected',()=>{
 assert.throws(()=>validateImage({mimeType:'image/jpeg',data:'iVBORw0KGgo='}));
 assert.throws(()=>validateImage({mimeType:'image/png',data:'not base64!'}));
 assert.throws(()=>validateImage({mimeType:'image/png',data:Buffer.alloc(MAX_IMAGE_BYTES+1).toString('base64')}));
 assert.equal(responseSchema.safeParse({intent:'draft',reply:'OK',draft:{...draft,date:'2026-02-30'}}).success,false);
 assert.equal(requestSchema.safeParse({...input,message:'x'.repeat(3001)}).success,false);
});
test('quota errors make only one request and do not retry or fall back to another service',async()=>{
 let calls=0;await assert.rejects(()=>askAssistant(input,'test-key','gemini-2.5-flash',(async()=>{calls++;return new Response('',{status:429});}) as typeof fetch),/usage limit/);assert.equal(calls,1);
});
test('invalid JSON and truncated Gemini answers cannot become drafts',async()=>{
 await assert.rejects(()=>askAssistant(input,'test-key','gemini-2.5-flash',fake({intent:'draft',reply:'OK',draft:{title:'Bad'}})),/invalid reply/);
 await assert.rejects(()=>askAssistant(input,'test-key','gemini-2.5-flash',(async()=>Response.json({candidates:[{finishReason:'MAX_TOKENS'}]})) as typeof fetch),/incomplete/);
});
test('request parsing rejects invalid or oversized JSON without calling Gemini',async()=>{
 assert.equal((await readAssistantRequest(new Request('https://test',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(input)}))).message,input.message);
 await assert.rejects(()=>readAssistantRequest(new Request('https://test',{method:'POST',headers:{'content-type':'application/json'},body:'{'})),/Check the message/);
 await assert.rejects(()=>readAssistantRequest(new Request('https://test',{method:'POST',headers:{'content-type':'application/json','content-length':'9999999'},body:'{}'})),/too large/);
});
const event:Task={id:'e',kind:'event',title:'AIS meeting',date:'2026-12-02',time:'09:00',minutes:60,location:'ECSW 2.210',notes:'Bring laptop',category:'blue',done:false};
test('saved event retains details and blocks scheduling; ordinary deadlines do not',()=>{
 const data=structuredClone(blank);data.tasks=[taskSchema.parse(event)];const now=new Date(2026,11,2,9);const deadline=new Date(2026,11,2,12);
 assert.equal(data.tasks[0].location,'ECSW 2.210');assert.equal(findSlot(data,60,deadline,now)?.getHours(),10);
 data.tasks[0].kind='task';assert.equal(findSlot(data,60,deadline,now)?.getHours(),9);
});
test('overlap checks include classes, reserved work, and overnight events',()=>{
 const data=structuredClone(blank);data.blocks=[{id:'b',title:'Class',day:3,start:'09:00',end:'10:00',category:'violet'}];
 assert.deepEqual(eventConflicts(data,event),['Class']);
 data.tasks=[{...event,id:'other',kind:'task',session:new Date(2026,11,2,9).toISOString()}];assert.deepEqual(eventConflicts(data,event),['Class','AIS meeting']);
 data.blocks=[{id:'next',title:'Early class',day:4,start:'00:00',end:'01:00',category:'violet'}];
 assert.deepEqual(eventConflicts({...data,tasks:[]},{...event,time:'23:30',minutes:90}),['Early class']);
});
test('calendar context includes event details, free slots, and explicit snapshot limits',()=>{
 const data=structuredClone(blank);data.tasks=[event];const context=assistantContext(data,new Date(2026,11,2,9));const summary=JSON.parse(context.scheduleSummary);
 assert.equal(context.localDate,'2026-12-02');assert.equal(summary.tasks[0].location,'ECSW 2.210');assert.equal(summary.firstAvailableHourEachDay[0].start,'10:00');assert.match(summary.scope,/Do not assume/);
});
