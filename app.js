const KEY="pelo.v01.data";
const blank=()=>({tasks:[],followups:[],meetings:[],chatMessages:[]});
let data=load();
let currentType="task";
let currentArea="";
const AREAS=["Gauteng Civil Society Forum","Gauteng AIDS Council","African Youth Development Fund","Motlapele International","Personal"];
const AREA_DESCRIPTIONS={"Gauteng Civil Society Forum":"Governance, sector coordination, engagements and institutional follow-through.","Gauteng AIDS Council":"Youth sector priorities, HAST coordination, plans and accountability.","African Youth Development Fund":"Board administration, minutes, governance records and decisions.","Motlapele International":"Procurement opportunities, business development and commercial activity.","Personal":"Your own priorities, family commitments, ideas and things that matter to you."};
const AREA_ALIASES={"CSF":"Gauteng Civil Society Forum","Gauteng CSF":"Gauteng Civil Society Forum","GAC":"Gauteng AIDS Council","AYDF":"African Youth Development Fund","MI":"Motlapele International","Motlapele":"Motlapele International"};
function canonicalArea(value){return AREA_ALIASES[value]||value||"";}
[...data.tasks,...data.followups,...data.meetings].forEach(record=>{if(record.area)record.area=canonicalArea(record.area)});
let deferredInstall=null;
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function load(){try{return {...blank(),...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{return blank()}}
function save(){localStorage.setItem(KEY,JSON.stringify(data));render()}
function id(){return crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random()}
function dateOnly(v){if(!v)return "";return new Date(v+"T12:00:00").toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})}
function today(){return new Date().toISOString().slice(0,10)}
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}
function setView(name){document.querySelectorAll(".view").forEach(x=>x.classList.toggle("active",x.id==="view-"+name));document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x.dataset.view===name));if(name!=="responsibilities")closeArea()}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>setView(b.dataset.view)));
document.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>openForm(b.dataset.open)));
$("#todayLabel").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"}).toUpperCase();

function itemHTML(type,x){
 const done=type==="task"&&x.done;
 let meta="";
 if(type==="task")meta=[x.area,x.due?`Due ${dateOnly(x.due)}`:"No due date",x.priority||"Normal"].filter(Boolean).join(" · ");
 if(type==="followup")meta=[x.area,x.organisation,x.next?`Next contact ${dateOnly(x.next)}`:"No follow-up date",x.context].filter(Boolean).join(" · ");
 if(type==="meeting")meta=[x.area,x.date?dateOnly(x.date):"",x.time,x.location,x.organisation].filter(Boolean).join(" · ");
 return `<div class="item ${done?"done":""}">${type==="task"?`<input class="check" type="checkbox" data-done="${x.id}" ${done?"checked":""} aria-label="Mark ${esc(x.title)} complete">`:""}<div class="item-main"><p class="item-title">${esc(x.title||x.person)}</p><div class="item-meta">${esc(meta||"No additional details")}</div>${x.notes?`<div class="item-meta">${esc(x.notes)}</div>`:""}</div><div class="item-actions"><button class="icon-btn" data-edit="${type}:${x.id}">Edit</button><button class="icon-btn" data-delete="${type}:${x.id}" aria-label="Delete">×</button></div></div>`;
}
function list(el,arr,type,empty){el.innerHTML=arr.length?arr.map(x=>itemHTML(type,x)).join(""):`<div class="empty-state">${empty}</div>`}

function renderChat(){
 const box=$("#chatMessages");
 if(!box)return;
 const messages=data.chatMessages||[];
 box.innerHTML='<div class="chat-note"><strong>Pelo</strong><p>Heita, Ben. Your chat space is ready. Send me a message and I’ll help you move the work forward.</p></div>'+messages.map(m=>'<div class="chat-user-message '+(m.role==="assistant"?"chat-assistant-message":"")+'"><strong>'+(m.role==="assistant"?"Pelo":"You")+'</strong><div>'+esc(m.text)+'</div></div>').join("");
 box.scrollTop=box.scrollHeight;
}
$("#chatForm")?.addEventListener("submit",async e=>{
 e.preventDefault();
 const input=$("#chatInput"),value=input.value.trim();
 if(!value)return;
 data.chatMessages=data.chatMessages||[];
 data.chatMessages.push({id:id(),role:"user",text:value,createdAt:new Date().toISOString()});
 save();input.value="";
 const sendButton=$("#chatForm").querySelector('button[type="submit"]');
 if(sendButton){sendButton.disabled=true;sendButton.textContent="Pelo is thinking…";}
 try{
  const history=data.chatMessages.slice(-12).map(m=>({role:m.role==="assistant"?"assistant":"user",content:m.text}));
  const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:history})});
  const result=await response.json();
  if(!response.ok)throw new Error(result.error||"Pelo couldn't reply. Please try again.");
  data.chatMessages.push({id:id(),role:"assistant",text:result.reply,createdAt:new Date().toISOString()});
  save();
 }catch(error){
  toast(error.message||"Pelo couldn't connect. Please try again.");
 }finally{
  if(sendButton){sendButton.disabled=false;sendButton.textContent="Send message";}
 }
});

function render(){
 const open=data.tasks.filter(x=>!x.done),due=data.followups.filter(x=>!x.done&&(!x.next||x.next<=today()));
 const soon=data.meetings.filter(x=>x.date>=today()&&x.date<=new Date(Date.now()+7*864e5).toISOString().slice(0,10)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 $("#openCount").textContent=open.length;$("#followCount").textContent=due.length;$("#meetingCount").textContent=soon.length;
 $("#todayTaskPill").textContent=`${open.length} open`;
 list($("#todayTasks"),open.slice(0,6),"task","Nothing on the list yet. Add the first thing you need to move.");
 list($("#todayFollowups"),due.slice(0,5),"followup","No follow-ups due right now.");
 list($("#todayMeetings"),soon.slice(0,5),"meeting","No meetings recorded for the next seven days.");
 const q=($("#taskSearch")?.value||"").toLowerCase(),filter=$("#taskFilter")?.value||"open";
 let tasks=data.tasks.filter(x=>(filter==="all"||(filter==="done"?x.done:!x.done))&&[x.title,x.area,x.notes].join(" ").toLowerCase().includes(q));
 list($("#allTasks"),tasks,"task","No tasks match this view.");
 list($("#allFollowups"),data.followups.filter(x=>!x.done),"followup","No relationships added yet.");
 list($("#allMeetings"),[...data.meetings].sort((a,b)=>(a.date||"").localeCompare(b.date||"")),"meeting","No meetings added yet.");
 renderChat();
  if(currentArea){
   const areaTasks=data.tasks.filter(x=>canonicalArea(x.area)===currentArea);
   const areaFollows=data.followups.filter(x=>canonicalArea(x.area)===currentArea);
   const areaMeetings=data.meetings.filter(x=>canonicalArea(x.area)===currentArea).sort((a,b)=>(a.date||"").localeCompare(b.date||""));
   $("#areaTaskCount").textContent=areaTasks.filter(x=>!x.done).length;
   $("#areaFollowCount").textContent=areaFollows.filter(x=>!x.done).length;
   $("#areaMeetingCount").textContent=areaMeetings.filter(x=>x.date>=today()).length;
   list($("#areaTasks"),areaTasks.filter(x=>!x.done),"task","No commitments in this workspace yet.");
   list($("#areaFollowups"),areaFollows.filter(x=>!x.done),"followup","No follow-ups in this workspace yet.");
   list($("#areaMeetings"),areaMeetings,"meeting","No meetings in this workspace yet.");
  }
 document.querySelectorAll("[data-done]").forEach(el=>el.addEventListener("change",()=>{const t=data.tasks.find(x=>x.id===el.dataset.done);if(t)t.done=el.checked;save()}));
 document.querySelectorAll("[data-delete]").forEach(el=>el.addEventListener("click",()=>{const [type,key]=el.dataset.delete.split(":");if(confirm("Delete this item from Pelo?")){data[type==="task"?"tasks":type==="followup"?"followups":"meetings"]=data[type==="task"?"tasks":type==="followup"?"followups":"meetings"].filter(x=>x.id!==key);save();toast("Item deleted")}}));
 document.querySelectorAll("[data-edit]").forEach(el=>el.addEventListener("click",()=>{const [type,key]=el.dataset.edit.split(":");const bucket=type==="task"?"tasks":type==="followup"?"followups":"meetings";openForm(type,data[bucket].find(x=>x.id===key))}));
}
function openArea(name){
 currentArea=name;
 $("#areaTitle").textContent=name;
 $("#areaEyebrow").textContent=name==="Personal"?"PRIVATE SPACE":"RESPONSIBILITY WORKSPACE";
 $("#areaDescription").textContent=AREA_DESCRIPTIONS[name]||"Your working space.";
 $("#areaDetail").hidden=false;
 $(".responsibility-grid").hidden=true;
 $(".responsibility-note").hidden=true;
 render();
}
function closeArea(){
 currentArea="";
 const detail=$("#areaDetail"),grid=$(".responsibility-grid"),note=$(".responsibility-note");
 if(detail)detail.hidden=true;
 if(grid)grid.hidden=false;
 if(note)note.hidden=false;
}
document.querySelectorAll("[data-area-open]").forEach(card=>{
 const activate=()=>openArea(card.dataset.areaOpen);
 card.addEventListener("click",activate);
 card.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();activate()}});
});
$("#areaBack").addEventListener("click",closeArea);
document.querySelectorAll("[data-area-add]").forEach(button=>button.addEventListener("click",()=>openForm(button.dataset.areaAdd)));
$("#taskSearch").addEventListener("input",render);$("#taskFilter").addEventListener("change",render);

const fields={
 task:[["title","Task or commitment","text",true],["area","Responsibility space","select",false,AREAS],["due","Due date","date",false],["priority","Priority","select",false,["Normal","High","Urgent"]],["notes","Next action / notes","textarea",false]],
 followup:[["person","Person or organisation","text",true],["area","Responsibility space","select",false,AREAS],["organisation","Relationship / institution","text",false],["next","Follow-up date","date",false],["context","What is the context?","text",false],["notes","Last conversation / next move","textarea",false]],
 meeting:[["title","Meeting title","text",true],["area","Responsibility space","select",false,AREAS],["organisation","Institution","text",false],["date","Date","date",true],["time","Time","time",false],["location","Location / link","text",false],["notes","Agenda / preparation notes","textarea",false]]
};
function openForm(type,existing=null){
 currentType=type;const title={task:"Add task",followup:"Add follow-up",meeting:"Add meeting"}[type];
 $("#formTitle").textContent=existing?"Edit "+type:title;$("#formEyebrow").textContent=existing?"UPDATE RECORD":"NEW "+type.toUpperCase();
 $("#formFields").innerHTML=fields[type].map(([name,label,input,required,opts])=>`<div class="field-wrap"><label for="f-${name}">${label}${required?" *":""}</label>${input==="textarea"?`<textarea class="field" id="f-${name}" name="${name}">${esc(existing?.[name]||"")}</textarea>`:input==="select"?`<select class="field" id="f-${name}" name="${name}">${name==="area"?`<option value="">Choose a space</option>`:""}${opts.map(o=>`<option value="${esc(o)}" ${(existing?.[name]||(name==="area"?currentArea:""))===o?"selected":""}>${esc(o)}</option>`).join("")}</select>`:`<input class="field" id="f-${name}" name="${name}" type="${input}" value="${esc(existing?.[name]||"")}" ${required?"required":""}>`}</div>`).join("");
 $("#entryForm").dataset.editId=existing?.id||"";$("#entryDialog").showModal();
}
function closeForm(){$("#entryDialog").close()}
$("#closeDialog").onclick=closeForm;$("#cancelDialog").onclick=closeForm;
$("#entryForm").addEventListener("submit",e=>{e.preventDefault();const form=new FormData(e.currentTarget),obj=Object.fromEntries(form.entries());obj.id=e.currentTarget.dataset.editId||id();if(!obj.area&&currentArea)obj.area=currentArea;if(currentType==="task")obj.done=data.tasks.find(x=>x.id===obj.id)?.done||false;const bucket=currentType==="task"?"tasks":currentType==="followup"?"followups":"meetings";const idx=data[bucket].findIndex(x=>x.id===obj.id);if(idx>=0)data[bucket][idx]=obj;else data[bucket].unshift(obj);save();closeForm();toast("Saved to Pelo")});

$("#focusBtn").onclick=()=>{const next=data.tasks.filter(x=>!x.done).sort((a,b)=>({Urgent:0,High:1,Normal:2}[a.priority]??2)-({Urgent:0,High:1,Normal:2}[b.priority]??2))[0];if(next)toast("Next action: "+next.title);else toast("Add one meaningful task. Start small.")};
$("#notifyBtn").onclick=async()=>{if(!("Notification"in window)){toast("Notifications are not supported by this browser.");return}const p=await Notification.requestPermission();$("#notifyStatus").textContent="Notification permission: "+p;if(p==="granted")new Notification("Pelo is ready",{body:"Your workspace is set up on this device."})};
$("#exportBtn").onclick=()=>{const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="pelo-backup-"+today()+".json";a.click();URL.revokeObjectURL(a.href);toast("Backup exported")};
$("#importFile").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const parsed=JSON.parse(await f.text());if(!Array.isArray(parsed.tasks)||!Array.isArray(parsed.followups)||!Array.isArray(parsed.meetings))throw Error();if(confirm("Replace the current Pelo data with this backup?")){data=parsed;save();toast("Backup imported")}}catch{toast("That file is not a valid Pelo backup")}e.target.value=""};
$("#clearBtn").onclick=()=>{if(confirm("This permanently deletes all Pelo data stored in this browser. Export a backup first if needed. Continue?")){data=blank();save();toast("Local data cleared")}};
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("#installBtn").hidden=false});
$("#installBtn").onclick=async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("#installBtn").hidden=true};
if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("./sw.js").catch(()=>{});
render();