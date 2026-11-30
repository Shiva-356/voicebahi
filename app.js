import {getState,updateState,resetState} from "./storage.js";
import {parseTransaction,maskAccount} from "./parser.js";
import {money,dayKey,monthKey,activeEntries,totals,validateEntry,warnings,tallySuggestions,bankStatus,tallyTotal} from "./rules.js";
import {VoiceInput,speak} from "./speech.js";
import {applyLanguage,STRINGS} from "./i18n.js";
import {initGuide,announceSaved} from "./guide.js";
import {getVoicePrefs,setVoicePrefs,voicesFor,voiceReport,speakAsync} from "./speech.js";

const DRAFT_TTL=5*60*1000;
let guide=null;
let state=getState(),locale="te-IN",pending=null,editingId=null,confirming=false,page="home";
const $=id=>document.getElementById(id);
const newId=()=>globalThis.crypto?.randomUUID?globalThis.crypto.randomUUID():`vb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,12)}`;
const voice=new VoiceInput((text,confidence)=>{
  pending={...parseTransaction(text),confidence};fillForm(pending);
  const notice=$("parseNotice");notice.classList.remove("hidden");
  notice.textContent=pending.missing.length?`Please complete: ${pending.missing.join(", ")}. Check every field before saving.`:confidence!==null&&confidence<.55?"Speech may be unclear. Please check every field.":"Review every field before saving.";
  show("entry");
},(msg,error)=>{$("speechStatus").textContent=msg;$("speechStatus").classList.toggle("error",error);});
function toast(msg){const el=$("toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600);}
function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function audit(s,action,entry,before=null){s.audit.push({id:newId(),action,entryId:entry.id,before:before?{type:before.type,amount:before.amount,customer:before.customer,bank:before.bank,identifierLast4:before.identifier||""}:null,after:{type:entry.type,amount:entry.amount,customer:entry.customer,bank:entry.bank,identifierLast4:entry.identifier||""},timestamp:new Date().toISOString()});}
function show(id){if(page==="guide"&&id!=="guide"&&guide)guide.leave();page=id;document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===id));document.querySelectorAll("[data-go]").forEach(b=>b.classList.toggle("selected",b.dataset.go===id));if(id==="home")renderHome();if(id==="entry")renderHeld();if(id==="settings")renderVoicePanel();if(id==="history")renderHistory();if(id==="tally")renderTally();if(id==="bank")renderBanks();if(id==="settings")renderSettings();}
function renderHome(){
 const t=totals(activeEntries(state));$("cashOut").textContent=money(t.cashOut);$("cashIn").textContent=money(t.cashIn);$("net").textContent=money(t.cashIn-t.cashOut);$("count").textContent=t.count;
 $("todayDate").textContent=new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
 const d=state.draft;$("draftBanner").classList.toggle("hidden",!d);
 if(d){$("draftBanner").innerHTML=`Pending entry: ${escapeHtml(d.customer||"Unfinished transaction")} — ${money(d.amount||0)} <button id="resumeDraft" class="secondary">Resume</button> <button id="discardDraft" class="danger-outline">Discard</button>`;
  $("resumeDraft").addEventListener("click",()=>{pending=d;editingId=d.editingId||null;fillForm(d);show("entry");});
  $("discardDraft").addEventListener("click",()=>{updateState(s=>s.draft=null);pending=null;renderHome();});}
}
function readForm(){return {type:$("type").value,method:$("method").value,amount:Number($("amount").value),customer:$("customer").value.trim(),identifier:$("identifier").value.trim().replace(/\s/g,""),bank:$("bank").value.trim()};}
function cleanId(e){const d=String(e.identifier||"").replace(/\D/g,"");return d.slice(-4);}
function maskId(e){const d=String(e.identifier||"");return d?"•••• "+d.slice(-4):"";}
function updateIdentifierLabel(){const e=readForm(),T=STRINGS[locale]||STRINGS["en-IN"];$("methodWrap").classList.toggle("hidden",e.type!=="withdrawal");$("identifierLabel").textContent=e.type==="withdrawal"?(e.method==="fingerprint"?T.aadhaarLabel:T.atmLabel):T.accountLabel;$("identifierWrap").classList.remove("hidden");$("identifier").placeholder=e.type==="withdrawal"?"4821":"Enter 9–18 digits";}
function keepMaskedId(e){if(!editingId)return false;const old=state.entries.find(x=>x.id===editingId);return !!old&&old.type!=="withdrawal"&&e.type!=="withdrawal"&&String(e.identifier||"")===String(old.identifier||"");}
function validateCurrent(){const e=readForm(),errors=validateEntry(e,state,{keepMasked:keepMaskedId(e)});$("validation").textContent=errors.join(" ");$("confirm").disabled=!!errors.length||confirming;const ws=warnings(e,state,editingId);$("limitWarning").classList.toggle("hidden",!ws.length);$("limitWarning").textContent=ws.join(" ");return {e,errors};}
function safeDraft(e){return {...e,identifier:cleanId(e),editingId,updatedAt:Date.now()};}
function saveDraft(){if(!pending)return;const e=readForm();updateState(s=>s.draft=safeDraft(e));}
function fillForm(e){
 $("type").value=e.type||"";$("method").value=e.method||"fingerprint";$("amount").value=e.amount||"";$("customer").value=e.customer||"";$("bank").value=e.bank||"";
 // For an edit, re-enter full account digits because only the last four were retained by design.
 $("identifier").value=e.identifier||"";updateIdentifierLabel();validateCurrent();saveDraft();
 if(e.type!=="withdrawal"&&String(e.identifier||"").length===4)$("parseNotice").textContent="Privacy protection: re-enter the full account number to validate it. Only its final four digits are saved.";
}
function openNewEntry(){pending={};editingId=null;$("parseNotice").classList.add("hidden");fillForm(pending);show("entry");}
function confirmEntry(event){
 event.preventDefault();if(confirming)return;const {e,errors}=validateCurrent();if(errors.length)return;
 confirming=true;$("confirm").disabled=true;
 const now=new Date();let saved;
 const ok=updateState(s=>{
   if(editingId){const idx=s.entries.findIndex(x=>x.id===editingId&&!x.deleted);if(idx<0)throw new Error("Entry no longer exists");const before={...s.entries[idx]};saved={...before,...e,identifier:cleanId(e),timestamp:before.timestamp,date:before.date,updatedAt:now.toISOString()};s.entries[idx]=saved;audit(s,"EDIT",saved,before);}
   else {saved={...e,identifier:cleanId(e),id:newId(),timestamp:now.toISOString(),date:dayKey(now),deleted:false};s.entries.push(saved);audit(s,"CREATE",saved);}
   s.draft=null;
 });
 confirming=false;$("confirm").disabled=false;if(!ok){toast("Could not save. Storage may be full; export records and retry.");return;}
 pending=null;editingId=null;toast("Transaction saved");announceSaved(e,locale);show("home");
}
function renderEntries(container,entries){container.innerHTML=entries.length?entries.map(e=>`<div class="entry-row"><span class="badge ${e.type==="withdrawal"?"out":"in"}">${e.type==="withdrawal"?"💸":"🏦"}</span><div class="entry-text"><strong>${escapeHtml(e.customer)} · ${escapeHtml(e.type)}</strong><small>${new Date(e.timestamp).toLocaleTimeString("en-IN")} ${e.bank?"· "+escapeHtml(e.bank)+" ":""}· ${e.identifier?escapeHtml(maskId(e)):escapeHtml(e.method||"")}</small></div><span class="entry-amount">${e.type==="withdrawal"?"−":"+"}${money(e.amount)}</span></div>`).join("") : "<p class='muted'>No entries found.</p>";}
function renderHeld(){const h=state.held||[];$("heldPanel").classList.toggle("hidden",!h.length);$("heldList").innerHTML=h.map((x,i)=>`<div class="entry-row"><div><strong>${escapeHtml(x.customer||"Unnamed")} · ${escapeHtml(x.type||"?")}</strong><small>${money(x.amount||0)}</small></div><button type="button" class="secondary" data-resume="${i}">Resume</button></div>`).join("");$("heldList").querySelectorAll("[data-resume]").forEach(b=>b.addEventListener("click",()=>{const i=Number(b.dataset.resume),item=state.held[i];updateState(s=>s.held.splice(i,1));pending=item;editingId=item.editingId||null;fillForm(item);renderHeld();}));}
function renderTally(){const entries=activeEntries(state),t=totals(entries);$("tallyCashIn").textContent=money(t.cashIn);$("tallyCashOut").textContent=money(t.cashOut);$("tallyLedgerTotal").textContent=money(tallyTotal(entries));renderEntries($("tallyEntries"),entries);}
function checkTally(){
 const entered=Number($("appTotal").value);if(!Number.isSafeInteger(entered)||entered<0){toast("Enter a valid whole-rupee app total");return;}
 const entries=activeEntries(state),t=totals(entries),expected=tallyTotal(entries),gap=entered-expected,el=$("tallyResult");el.classList.remove("hidden","bad");
 const detail=`Cash-in ${money(t.cashIn)} + cash-out ${money(t.cashOut)} = ledger gross volume ${money(expected)}. Company app total: ${money(entered)}.`;
 if(gap===0){el.textContent=`✓ Matched. ${detail}`;return;}
 el.classList.add("bad");el.innerHTML=`<strong>Difference: ${money(Math.abs(gap))}</strong><p>${escapeHtml(detail)}</p><small>${tallySuggestions(entries,gap).map(escapeHtml).join("<br>")}</small>`;
}
function renderHistory(){
 const q=$("historySearch").value.toLowerCase(),date=$("historyDate").value;
 const list=state.entries.filter(e=>(!q||e.customer.toLowerCase().includes(q)||e.bank.toLowerCase().includes(q))&&(!date||e.date===date)).sort((a,b)=>b.timestamp.localeCompare(a.timestamp));
 $("historyList").innerHTML=list.length?list.map(e=>`<article class="history-card ${e.deleted?"deleted":""}"><div class="history-main"><div><strong>${escapeHtml(e.customer)} · ${escapeHtml(e.type)} ${e.deleted?"· DELETED":""}</strong><small>${escapeHtml(e.date)} · ${new Date(e.timestamp).toLocaleTimeString("en-IN")} ${e.bank?"· "+escapeHtml(e.bank)+" ":""}· ${e.identifier?`<span class="idtext">${escapeHtml(maskId(e))}</span>`:"No identifier"}</small></div><b>${e.type==="withdrawal"?"−":"+"}${money(e.amount)}</b></div>${!e.deleted?`<div class="history-actions"><button class="secondary" data-edit="${e.id}">Edit</button><button class="danger-outline" data-delete="${e.id}">Delete</button></div>`:""}</article>`).join("") : "<p class='muted'>No entries found.</p>";
 $("historyList").querySelectorAll("[data-edit]").forEach(b=>b.addEventListener("click",()=>editEntry(b.dataset.edit)));
 $("historyList").querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteEntry(b.dataset.delete)));
 $("auditList").innerHTML=state.audit.slice().reverse().map(a=>`<div class="entry-row"><div><strong>${escapeHtml(a.action)} · ${escapeHtml(String(a.entryId).slice(0,8))}</strong><small>${new Date(a.timestamp).toLocaleString("en-IN")}${a.before?` · ${money(a.before.amount)} → ${money(a.after.amount)}`:""}</small></div></div>`).join("")||"<p class='muted'>No changes recorded.</p>";
}
function editEntry(id){const entry=state.entries.find(e=>e.id===id&&!e.deleted);if(!entry)return;editingId=id;pending={...entry};$("parseNotice").classList.remove("hidden");$("parseNotice").textContent="Editing a saved transaction. Review carefully; the previous version will remain in the audit trail.";fillForm(pending);show("entry");}
function deleteEntry(id){const entry=state.entries.find(e=>e.id===id&&!e.deleted);if(!entry||!confirm(`Delete ${entry.customer}'s ${money(entry.amount)} transaction? It will be retained as a deleted record in history.`))return;const ok=updateState(s=>{const target=s.entries.find(e=>e.id===id);target.deleted=true;target.deletedAt=new Date().toISOString();audit(s,"DELETE",target,{...target});});if(ok){toast("Entry deleted and audited");renderHistory();}else toast("Could not delete entry");}
function renderBanks(){const list=bankStatus(state.attempts);$("bankList").innerHTML=list.map(b=>`<div class="panel"><strong>${escapeHtml(b.bank)}</strong><p>${b.attempts} recorded attempts · ${b.streak} consecutive failures</p>${b.downEstimate?'<p class="validation">Possible outage — estimate from your recorded attempts only.</p>':'<p class="muted">No current three-failure warning.</p>'}</div>`).join("")||"<p class='muted'>No bank attempts recorded.</p>";}
function renderSettings(){const s=state.settings;for(const [id,key] of [["fingerLimit","fingerLimit"],["atmLimit","atmLimit"],["monthlyLimit","monthlyLimit"],["depositLimit","depositLimit"]])$(id).value=s[key];$("sharedCount").checked=s.sharedCount;}
function attempt(status){const bank=$("attemptBank").value.trim();if(!bank){toast("Enter bank name");return;}const ok=updateState(s=>s.attempts.push({bank,status,timestamp:new Date().toISOString()}));if(ok){renderBanks();toast("Attempt recorded");}}
function exportCsv(){const rows=[["Date","Time","Type","Method","Amount","Customer","Identifier (masked)","Bank","Status"]];state.entries.forEach(e=>rows.push([e.date,new Date(e.timestamp).toLocaleTimeString("en-IN"),e.type,e.method,e.amount,e.customer,e.identifier?maskId(e).replace("••••","****"):"",e.bank,e.deleted?"deleted":"active"]));const csv="\uFEFF"+rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\r\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=`voicebahi-${dayKey()}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function exportPdf(){window.print();}
function sampleDay(){
 const data=[["withdrawal","fingerprint",5000,"Ramesh","4821","SBI"],["savings","",2000,"Lakshmi","123456789012","SBI"],["withdrawal","atm",3000,"Suresh","5521","HDFC"],["loan","",4500,"Anitha","987654321098","SBI"],["sb","",1500,"Mahesh","456789123456","Canara"],["withdrawal","fingerprint",8000,"Kavitha","1234","SBI"],["savings","",2500,"Raju","234567891234","Union Bank"],["withdrawal","atm",2000,"Swapna","7743","ICICI"],["loan","",6000,"Prasad","345678912345","SBI"],["withdrawal","fingerprint",4000,"Geetha","7788","SBI"],["sb","",1000,"Naveen","456123789012","PNB"],["savings","",3500,"Padma","567891234567","SBI"]];
 const today=dayKey();$("appTotal").value=43000;const ok=updateState(s=>{s.entries=[];s.audit=[];s.draft=null;s.held=[];data.forEach((d,i)=>{if(i===5)return;const [type,method,amount,customer,identifier,bank]=d;const e={id:newId(),type,method,amount,customer,identifier,bank,date:today,timestamp:new Date(Date.now()-(data.length-i)*60000).toISOString(),deleted:false};s.entries.push(e);audit(s,"SAMPLE_CREATE",e);});});if(ok){renderHome();toast("Sample day loaded. One ₹8,000 transaction is intentionally missing.");}}
function resetAll(){if(!confirm("Delete all VoiceBahi data from this browser? This cannot be undone."))return;if(resetState()){state=getState();pending=null;editingId=null;show("home");toast("Local data reset");}}
function queryVoice(text){const t=text.toLowerCase(),entries=state.entries.filter(e=>!e.deleted);if(/withdraw|निकाल|విత్‌డ్రా/.test(t)&&/today|आज|ఈ రోజు/.test(t))return `Today's withdrawals are ${money(totals(activeEntries(state)).cashOut)}.`;const name=entries.find(e=>t.includes(e.customer.toLowerCase()))?.customer;if(name){const found=entries.filter(e=>e.customer.toLowerCase()===name.toLowerCase()&&e.date.startsWith(monthKey()));return `${name} has ${found.length} entries this month, total ${money(found.reduce((a,e)=>a+Number(e.amount),0))}.`;}return "I could not understand. Ask about today's withdrawals or a customer's entries.";}
function startQuery(){voice.stop();const API=window.SpeechRecognition||window.webkitSpeechRecognition;if(!API){toast("Voice queries unavailable. Use typed entry.");return;}const r=new API();r.lang=locale;r.onresult=e=>{const answer=queryVoice(e.results[0][0].transcript);$("speechStatus").textContent=answer;speak(answer,locale);};r.onerror=()=>toast("Could not hear query. Try again.");r.start();}
function expireDraft(){if(state.draft&&Date.now()-Number(state.draft.updatedAt||0)>DRAFT_TTL){updateState(s=>s.draft=null);state=getState();toast("An unfinished draft older than five minutes expired for privacy.");}}

$("micButton").addEventListener("click",()=>{if(!voice.supported()){$("speechStatus").textContent="Speech recognition unavailable. Use typed entry.";openNewEntry();return;}voice.start(locale);$("micButton").classList.add("listening");});
$("typedToggle").addEventListener("click",openNewEntry);$("respeak").addEventListener("click",()=>voice.start(locale));$("entryForm").addEventListener("submit",confirmEntry);
["type","method","amount","customer","identifier","bank"].forEach(id=>$(id).addEventListener("input",()=>{updateIdentifierLabel();validateCurrent();saveDraft();}));
$("cancelEntry").addEventListener("click",()=>{pending=null;editingId=null;updateState(s=>s.draft=null);show("home");});
$("hold").addEventListener("click",()=>{const e=readForm(),held={...e,identifier:cleanId(e),editingId,heldAt:Date.now()};const ok=updateState(s=>{s.held.push(held);s.draft=null;});if(ok){pending=null;editingId=null;show("home");toast("Entry held.");}});
$("checkTally").addEventListener("click",checkTally);$("historySearch").addEventListener("input",renderHistory);$("historyDate").addEventListener("change",renderHistory);$("clearFilters").addEventListener("click",()=>{$("historySearch").value="";$("historyDate").value="";renderHistory();});
$("exportCsv").addEventListener("click",exportCsv);$("exportPdf").addEventListener("click",exportPdf);$("sampleButton").addEventListener("click",sampleDay);$("resetButton").addEventListener("click",resetAll);$("attemptSuccess").addEventListener("click",()=>attempt("success"));$("attemptFail").addEventListener("click",()=>attempt("failed"));
$("saveSettings").addEventListener("click",()=>{const values={fingerLimit:Number($("fingerLimit").value),atmLimit:Number($("atmLimit").value),monthlyLimit:Number($("monthlyLimit").value),depositLimit:Number($("depositLimit").value),sharedCount:$("sharedCount").checked};if(Object.entries(values).some(([k,v])=>k!=="sharedCount"&&(!Number.isFinite(v)||v<=0))){toast("All limits must be positive numbers");return;}if(updateState(s=>s.settings=values))toast("Settings saved");});
function syncLangSwitch(){document.querySelectorAll("#langSwitch button").forEach(b=>b.classList.toggle("on",b.dataset.lang===locale));}
document.querySelectorAll("#langSwitch button").forEach(b=>b.addEventListener("click",()=>{$("language").value=b.dataset.lang;$("language").dispatchEvent(new Event("change"));}));
function renderVoicePanel(){const rep=voiceReport(locale),prefs=getVoicePrefs(),sel=$("voiceName");const names={"te-IN":"Telugu","hi-IN":"Hindi","en-IN":"English"};
 $("voiceMode").value=prefs.mode;sel.innerHTML="";const vs=voicesFor(locale);const auto=document.createElement("option");auto.value="";auto.textContent=vs.length?"Automatic":"No phone voice found";sel.append(auto);vs.forEach(v=>{const o=document.createElement("option");o.value=v.name;o.textContent=v.name;sel.append(o);});sel.value=prefs.names[locale]||"";
 $("voiceReport").textContent=`${names[locale]}: ${rep.source==="device"?"phone voice will be used"+(rep.chosen?" ("+rep.chosen+")":""):rep.source==="online"?"no phone voice found, the online voice will be used (needs internet)":"no voice available, prompts will be spoken in English"}.`;}
$("voiceMode").addEventListener("change",()=>{const p=getVoicePrefs();p.mode=$("voiceMode").value;setVoicePrefs(p);renderVoicePanel();});
$("voiceName").addEventListener("change",()=>{const p=getVoicePrefs();p.names={...p.names,[locale]:$("voiceName").value};setVoicePrefs(p);renderVoicePanel();});
$("voiceTest").addEventListener("click",async()=>{const t={"te-IN":"ఇది తెలుగు వాయిస్ పరీక్ష. మొత్తం ఐదు వేల రూపాయలు. సేవ్ బటన్ నొక్కండి.","hi-IN":"यह हिंदी आवाज़ का परीक्षण है। कुल पाँच हज़ार रुपये। सेव बटन दबाएँ।","en-IN":"This is a voice test. Total five thousand rupees. Press the save button."};$("voiceTestResult").textContent="…";const ok=await speakAsync(t[locale],locale);$("voiceTestResult").textContent=ok?"✓ Played.":"✗ Could not play this voice. Install a voice for this language in the phone settings, or turn on the internet for the online voice.";});
$("language").addEventListener("change",e=>{locale=e.target.value;applyLanguage(locale);syncLangSwitch();renderVoicePanel();updateIdentifierLabel();guide&&guide.onLanguageChange();});document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>show(b.dataset.go)));
window.addEventListener("storage-full",()=>toast("Browser storage is full. Export CSV and clear old records."));window.addEventListener("voicebahi-sync",()=>{state=getState();show(page);});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&pending)saveDraft();else if(!document.hidden){state=getState();expireDraft();show(page);}});window.addEventListener("beforeunload",()=>{if(pending)saveDraft();});window.addEventListener("error",()=>toast("Something went wrong. Your saved records are preserved."));
function saveNewEntry(e){const now=new Date();return updateState(s=>{const saved={...e,identifier:cleanId(e),bank:e.bank||"",id:newId(),timestamp:now.toISOString(),date:dayKey(now),deleted:false};s.entries.push(saved);audit(s,"CREATE",saved);s.draft=null;});}
function openEditFromGuide(e){pending={...e};editingId=null;const n=$("parseNotice");n.classList.remove("hidden");n.textContent="Edit the details, then press Confirm & save.";fillForm(pending);show("entry");}
function recentNames(){return [...new Set(state.entries.filter(x=>!x.deleted).slice().reverse().map(x=>x.customer))].slice(0,5);}
guide=initGuide({getLocale:()=>locale,show:id=>show(id),goHome:()=>show("home"),saveNew:saveNewEntry,openEdit:openEditFromGuide,saveDraft:e=>updateState(s=>{s.draft={...e,identifier:cleanId(e),editingId:null,updatedAt:Date.now()};}),toast,recentNames});
guide.applyLanguage();syncLangSwitch();renderVoicePanel();
expireDraft();applyLanguage(locale);show("home");
