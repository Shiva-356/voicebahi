import {parseSpokenAmount} from "./parser.js";
import {speakAsync,speakPrivateAsync,deviceVoiceReady,whenVoicesReady,listenOnce,stopListening,stopSpeech,speechAvailable} from "./speech.js";

/* ---------- Texts: every prompt exists in English, Telugu and Hindi ---------- */
export const TEXT = {
  "en-IN": {
    stepOf:(n,t)=>`Step ${n} of ${t}`, reviewTitle:"Check the details, then press Save", reviewStatic:"The details are on the screen. Please check them and press the green Save button.", 
    idAadhaar:"Enter the last four digits of the Aadhaar number.", idAtm:"Enter the last four digits of the ATM card.", idAccount:"Enter the full account number. Only the last four digits will be saved.",
    retryId:"I could not get the digits. Please say them again, one by one.", skip:"Skip", typeDigits:"Type the digits",
    idLabels:{aadhaar:"Aadhaar last four digits",atm:"ATM card last four digits",account:"Account number"}, notEntered:"Not entered",
    trimNote:"Only the last 4 digits are kept.", startLabel:"Start transaction", startHint:"I will ask. You answer.",
    quickLabel:"Or say everything in one sentence",
    mode:"Select the mode: withdrawal or deposit.",
    withdrawSub:"Withdrawal by fingerprint or ATM card?",
    depositSub:"Deposit type: savings, SB or loan?",
    amount:"Enter the amount. Say it in rupees.",
    name:"Enter the customer name.",
    retry:"Sorry, I did not catch that. Please say it again.",
    retryAmount:"I could not understand the amount. Say it like five thousand.",
    retryName:"I could not hear the name. Please say the name again.",
    summary:(w,a,n,i)=>`${w}. ${a} rupees. ${n}. ${i}Please check the details and press the green Save button.`,
    notSaved:"Warning! The transaction is not saved yet. Please press the Save button.",
    saved:"Transaction saved.", leftUnsaved:"Not saved! It is kept as a pending entry.",
    nameOnScreen:"the name shown on screen", listening:"Listening…", speaking:"Speaking…",
    tapOrType:"Tap a button or type below.", micBlocked:"Microphone is not available. Use the buttons or type.",
    voiceMissing:"This device has no voice for this language. Prompts are spoken in English; the screen stays in your language.",
    labels:{withdrawal:"Withdrawal",deposit:"Deposit",fingerprint:"Fingerprint",atm:"ATM card",savings:"Savings",sb:"SB",loan:"Loan"},
    fields:{type:"Type",amount:"Amount",name:"Customer"},
    typeWords:{fingerprint:"Withdrawal by fingerprint",atm:"Withdrawal by ATM card",savings:"Savings deposit",sb:"SB deposit",loan:"Loan deposit"},
    save:"✓ Save", edit:"✎ Edit", repeat:"🔁 Repeat", back:"← Back", ok:"OK", typeAmount:"Type amount", typeName:"Type name",
    recent:"Recent customers", notSavedBanner:"NOT SAVED YET — press Save", heard:"Heard"
  },
  "te-IN": {
    stepOf:(n,t)=>`దశ ${n} / ${t}`, reviewTitle:"వివరాలు సరిచూసి, సేవ్ నొక్కండి", reviewStatic:"వివరాలు స్క్రీన్ మీద ఉన్నాయి. సరిచూసి, ఆకుపచ్చ సేవ్ బటన్ నొక్కండి.", 
    idAadhaar:"ఆధార్ నంబర్ చివరి నాలుగు అంకెలు చెప్పండి.", idAtm:"ఏటీఎం కార్డ్ చివరి నాలుగు అంకెలు చెప్పండి.", idAccount:"పూర్తి ఖాతా నంబర్ చెప్పండి. చివరి నాలుగు అంకెలు మాత్రమే సేవ్ అవుతాయి.",
    retryId:"అంకెలు సరిగా వినపడలేదు. దయచేసి ఒక్కొక్కటిగా మళ్లీ చెప్పండి.", skip:"వదిలేయండి", typeDigits:"అంకెలు టైప్ చేయండి",
    idLabels:{aadhaar:"ఆధార్ చివరి నాలుగు అంకెలు",atm:"ఏటీఎం కార్డ్ చివరి నాలుగు అంకెలు",account:"ఖాతా నంబర్"}, notEntered:"నమోదు చేయలేదు",
    trimNote:"చివరి 4 అంకెలు మాత్రమే ఉంచబడతాయి.", startLabel:"లావాదేవీ ప్రారంభించండి", startHint:"నేను అడుగుతాను, మీరు చెప్పండి",
    quickLabel:"లేదా ఒకే వాక్యంలో చెప్పండి",
    mode:"రకం ఎంచుకోండి: విత్‌డ్రా లేదా డిపాజిట్.",
    withdrawSub:"విత్‌డ్రా వేలిముద్రతోనా లేదా ఏటీఎం కార్డ్‌తోనా?",
    depositSub:"డిపాజిట్ రకం చెప్పండి: సేవింగ్స్, ఎస్‌బి లేదా లోన్.",
    amount:"మొత్తం ఎంత? రూపాయల్లో చెప్పండి.",
    name:"కస్టమర్ పేరు చెప్పండి.",
    retry:"క్షమించండి, సరిగా వినపడలేదు. దయచేసి మళ్లీ చెప్పండి.",
    retryAmount:"మొత్తం అర్థం కాలేదు. ఐదు వేలు లాగా చెప్పండి.",
    retryName:"పేరు వినపడలేదు. దయచేసి పేరు మళ్లీ చెప్పండి.",
    summary:(w,a,n,i)=>`${w}. ${a} రూపాయలు. ${n}. ${i}వివరాలు సరిచూసి, ఆకుపచ్చ సేవ్ బటన్ నొక్కండి.`,
    notSaved:"హెచ్చరిక! లావాదేవీ ఇంకా సేవ్ కాలేదు. దయచేసి సేవ్ బటన్ నొక్కండి.",
    saved:"లావాదేవీ సేవ్ అయ్యింది.", leftUnsaved:"సేవ్ కాలేదు! పెండింగ్ ఎంట్రీగా ఉంచాను.",
    nameOnScreen:"స్క్రీన్ మీద ఉన్న పేరు", listening:"వింటున్నాను…", speaking:"చెబుతున్నాను…",
    tapOrType:"బటన్ నొక్కండి లేదా కింద టైప్ చేయండి.", micBlocked:"మైక్రోఫోన్ అందుబాటులో లేదు. బటన్లు వాడండి లేదా టైప్ చేయండి.",
    voiceMissing:"ఈ ఫోన్‌లో ఈ భాషకు వాయిస్ లేదు. ప్రశ్నలు ఇంగ్లీషులో వినిపిస్తాయి; స్క్రీన్ మీ భాషలోనే ఉంటుంది.",
    labels:{withdrawal:"విత్‌డ్రా",deposit:"డిపాజిట్",fingerprint:"వేలిముద్ర",atm:"ఏటీఎం కార్డ్",savings:"సేవింగ్స్",sb:"ఎస్‌బి",loan:"లోన్"},
    fields:{type:"రకం",amount:"మొత్తం",name:"కస్టమర్"},
    typeWords:{fingerprint:"వేలిముద్రతో విత్‌డ్రా",atm:"ఏటీఎం కార్డ్‌తో విత్‌డ్రా",savings:"సేవింగ్స్ డిపాజిట్",sb:"ఎస్‌బి డిపాజిట్",loan:"లోన్ డిపాజిట్"},
    save:"✓ సేవ్", edit:"✎ మార్చు", repeat:"🔁 మళ్లీ చెప్పు", back:"← వెనుకకు", ok:"సరే", typeAmount:"మొత్తం టైప్ చేయండి", typeName:"పేరు టైప్ చేయండి",
    recent:"ఇటీవలి కస్టమర్లు", notSavedBanner:"ఇంకా సేవ్ కాలేదు — సేవ్ నొక్కండి", heard:"విన్నది"
  },
  "hi-IN": {
    stepOf:(n,t)=>`चरण ${n} / ${t}`, reviewTitle:"विवरण जाँचें, फिर सेव दबाएँ", reviewStatic:"विवरण स्क्रीन पर हैं। कृपया जाँचें और हरा सेव बटन दबाएँ।", 
    idAadhaar:"आधार नंबर के आख़िरी चार अंक बोलें।", idAtm:"एटीएम कार्ड के आख़िरी चार अंक बोलें।", idAccount:"पूरा खाता नंबर बोलें। केवल आख़िरी चार अंक सेव होंगे।",
    retryId:"अंक ठीक से सुनाई नहीं दिए। कृपया एक-एक करके दोबारा बोलें।", skip:"छोड़ें", typeDigits:"अंक टाइप करें",
    idLabels:{aadhaar:"आधार के आख़िरी चार अंक",atm:"एटीएम कार्ड के आख़िरी चार अंक",account:"खाता नंबर"}, notEntered:"दर्ज नहीं",
    trimNote:"केवल आख़िरी 4 अंक रखे जाएँगे।", startLabel:"लेन-देन शुरू करें", startHint:"मैं पूछूँगा, आप बोलिए",
    quickLabel:"या एक ही वाक्य में बोलें",
    mode:"प्रकार चुनें: निकासी या जमा।",
    withdrawSub:"निकासी फिंगरप्रिंट से या एटीएम कार्ड से?",
    depositSub:"जमा का प्रकार बोलें: सेविंग्स, एस बी या लोन।",
    amount:"राशि कितनी है? रुपयों में बोलें।",
    name:"ग्राहक का नाम बोलें।",
    retry:"क्षमा करें, ठीक से सुनाई नहीं दिया। कृपया दोबारा बोलें।",
    retryAmount:"राशि समझ नहीं आई। पाँच हज़ार की तरह बोलें।",
    retryName:"नाम सुनाई नहीं दिया। कृपया नाम दोबारा बोलें।",
    summary:(w,a,n,i)=>`${w}। ${a} रुपये। ${n}। ${i}विवरण जाँचें और हरा सेव बटन दबाएँ।`,
    notSaved:"चेतावनी! लेन-देन अभी सेव नहीं हुआ है। कृपया सेव बटन दबाएँ।",
    saved:"लेन-देन सेव हो गया।", leftUnsaved:"सेव नहीं हुआ! इसे पेंडिंग एंट्री में रखा है।",
    nameOnScreen:"स्क्रीन पर दिखा नाम", listening:"सुन रहा हूँ…", speaking:"बोल रहा हूँ…",
    tapOrType:"बटन दबाएँ या नीचे टाइप करें।", micBlocked:"माइक्रोफ़ोन उपलब्ध नहीं है। बटन दबाएँ या टाइप करें।",
    voiceMissing:"इस फ़ोन में इस भाषा की आवाज़ नहीं है। सवाल अंग्रेज़ी में बोले जाएँगे; स्क्रीन आपकी भाषा में रहेगी।",
    labels:{withdrawal:"निकासी",deposit:"जमा",fingerprint:"फिंगरप्रिंट",atm:"एटीएम कार्ड",savings:"सेविंग्स",sb:"एस बी",loan:"लोन"},
    fields:{type:"प्रकार",amount:"राशि",name:"ग्राहक"},
    typeWords:{fingerprint:"फिंगरप्रिंट से निकासी",atm:"एटीएम कार्ड से निकासी",savings:"सेविंग्स जमा",sb:"एस बी जमा",loan:"लोन जमा"},
    save:"✓ सेव", edit:"✎ बदलें", repeat:"🔁 दोहराएँ", back:"← पीछे", ok:"ठीक है", typeAmount:"राशि टाइप करें", typeName:"नाम टाइप करें",
    recent:"हाल के ग्राहक", notSavedBanner:"अभी सेव नहीं हुआ — सेव दबाएँ", heard:"सुना"
  }
};

/* ---------- Understanding what the agent said (English, Telugu, Hindi, mixed) ---------- */
const RX = {
  withdrawal:/withdraw|nikal|निकास|निकाल|विड्रॉ|विथड्रॉ|विड्रा|విత్\s*[\u200c\u200d]?\s*డ్రా|డ్రా|తీసు|తీయ/i,
  deposit:/deposit|jama|जमा|डिपॉज|डिपोज|डिपाज|డిపాజిట్|డిపోజిట్|జమ/i,
  fingerprint:/finger|thumb|biometric|ఫింగర్|వేలి|బొటన|अंगूठा|उंगली|अंगुली|फिंगर/i,
  atm:/atm|card|ఏటీఎం|ఎటిఎం|ఏ\s*టి\s*ఎం|కార్డ్|कार्ड|एटीएम/i,
  savings:/saving|సేవింగ్|పొదుపు|सेविंग|बचत/i,
  loan:/loan|లోన్|రుణ|అప్పు|लोन|ऋण|कर्ज/i,
  sb:/(^|[^a-z])s\.?\s*b\.?($|[^a-z])|ఎస్\s*[\u200c\u200d]?\s*బి|एस\s*बी/i
};
const DEPOSIT_SUBS=["savings","sb","loan"], WITHDRAW_SUBS=["fingerprint","atm"];
export function detect(text){
  const t=String(text||"").toLowerCase();
  let sub=null;
  for(const k of ["savings","loan","sb","atm","fingerprint"]) if(RX[k].test(t)){sub=k;break;}
  let mode=null;
  if(sub) mode=DEPOSIT_SUBS.includes(sub)?"deposit":"withdrawal";
  else if(RX.withdrawal.test(t)&&!RX.deposit.test(t)) mode="withdrawal";
  else if(RX.deposit.test(t)&&!RX.withdrawal.test(t)) mode="deposit";
  return {mode,sub};
}
export function interpretAmount(text){
  const n=parseSpokenAmount(text);
  return Number.isSafeInteger(n)&&n>0&&n<=10000000?n:0;
}
export function cleanName(text){
  let s=String(text||"").replace(/[.,!?।]/g," ").replace(/\s+/g," ").trim();
  s=s.replace(/^(my name is|the name is|name is|it is|this is|నా పేరు|పేరు|मेरा नाम|नाम)\s+/i,"").trim();
  if(s.length<2||/^[\d\s]+$/.test(s))return "";
  s=s.slice(0,40);
  return /^[a-z]/.test(s)?s.charAt(0).toUpperCase()+s.slice(1):s;
}
const DIGIT_MAP={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,oh:0,
 shunya:0,ek:1,do:2,teen:3,char:4,chaar:4,paanch:5,panch:5,chhe:6,chah:6,saat:7,aath:8,nau:9,
 "శూన్యం":0,"సున్నా":0,"సున్న":0,"ఒకటి":1,"రెండు":2,"మూడు":3,"నాలుగు":4,"ఐదు":5,"అయిదు":5,"ఆరు":6,"ఏడు":7,"ఎనిమిది":8,"తొమ్మిది":9,
 "शून्य":0,"एक":1,"दो":2,"तीन":3,"चार":4,"पाँच":5,"पांच":5,"छह":6,"छः":6,"छ":6,"सात":7,"आठ":8,"नौ":9};
export function parseDigits(text){
 let s=String(text||"").replace(/[౦-౯]/g,c=>String(c.charCodeAt(0)-0xC66)).replace(/[०-९]/g,c=>String(c.charCodeAt(0)-0x966));
 let out="";
 for(const tok of s.toLowerCase().split(/[\s,.\-]+/)){
  if(/^\d+$/.test(tok))out+=tok;
  else if(tok in DIGIT_MAP)out+=DIGIT_MAP[tok];
 }
 return out;
}
export function idKindOf(entry){return entry.type==="withdrawal"?(entry.method==="atm"?"atm":"aadhaar"):"account";}
// kind: "aadhaar" | "atm" (exactly 4 digits kept) | "account" (9-18 digits)
export function interpretId(kind,text){
 const d=parseDigits(text);
 if(kind==="account")return d.length>=9&&d.length<=18?{value:d,trimmed:true}:null;
 if(d.length<4)return null;
 return {value:d.slice(-4),trimmed:d.length>4};
}
export function groupDigits(d){return String(d||"").replace(/(\d{4})(?=\d)/g,"$1 ");}
export function toEntry(mode,sub,amount,customer,identifier=""){
  return mode==="withdrawal"
    ? {type:"withdrawal",method:sub,amount,customer,bank:"",identifier}
    : {type:sub,method:"",amount,customer,bank:"",identifier};
}
export function typeKey(entry){return entry.type==="withdrawal"?entry.method:entry.type;}

/* ---------- Speaking helpers that never read the wrong language ---------- */
function spokenLocaleFor(locale){return speechAvailable(locale)?locale:"en-IN";}
export function summarySentence(entry,locale){
  const sl=spokenLocaleFor(locale),T=TEXT[sl];
  let name=entry.customer;
  if(sl!==locale&&/[^\u0000-\u024f]/.test(name))name=T.nameOnScreen;
  const idPart=entry.identifier?`${T.idLabels[idKindOf(entry)]}: ${String(entry.identifier).split("").join(", ")}. `:"";
  return {text:T.summary(T.typeWords[typeKey(entry)],entry.amount,name,idPart),lang:sl};
}
export async function announceSaved(entry,locale){
  const sl=spokenLocaleFor(locale),T=TEXT[sl];
  let name=entry.customer;
  if(sl!==locale&&/[^\u0000-\u024f]/.test(name))name=T.nameOnScreen;
  if(sl!=="en-IN"&&!deviceVoiceReady(sl)){
    // Generic confirmation only; customer details are never sent to the online voice.
    const okStatic=await speakAsync(T.saved,sl);
    if(okStatic)return true;
    return speakPrivateAsync(`${TEXT["en-IN"].saved} ${TEXT["en-IN"].typeWords[typeKey(entry)]}.`,"en-IN");
  }
  const text=`${T.saved} ${T.typeWords[typeKey(entry)]}. ${entry.amount}. ${name}.`;
  const ok=await speakPrivateAsync(text,sl);
  if(!ok&&sl!=="en-IN")return speakPrivateAsync(`${TEXT["en-IN"].saved} ${TEXT["en-IN"].typeWords[typeKey(entry)]}.`,"en-IN");
  return ok;
}

/* ---------- The guided screen ---------- */
const BLOCKING=["not-allowed","service-not-allowed","unsupported","network","start-failed","audio-capture"];
export function initGuide(api){
  const $=id=>document.getElementById(id);
  let S=null,token=0,reminderTimer=null;
  const REMIND_MS=()=>Number(window.__VB_REMINDER_MS)||15000;
  const L=()=>TEXT[api.getLocale()]||TEXT["en-IN"];
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const textFor=(sl,key,a)=>{const v=TEXT[sl][key];return typeof v==="function"?v(...a):v;};
  // Speaks in the selected language. If that voice fails, repeats once in English.
  async function say(key,...a){
    const loc=api.getLocale();let sl=spokenLocaleFor(loc);
    let ok=await speakAsync(textFor(sl,key,a),sl);
    if(!ok&&sl!=="en-IN"){sl=spokenLocaleFor(loc);if(sl==="en-IN"){showVoiceWarn();ok=await speakAsync(textFor("en-IN",key,a),"en-IN");}}
    return ok;
  }
  function showVoiceWarn(){const w=$("gVoiceWarn");w.textContent=L().voiceMissing;w.classList.remove("hidden");}
  function idKind(){return S.mode==="withdrawal"?(S.sub==="atm"?"atm":"aadhaar"):"account";}
  function cleanup(){token++;clearTimeout(reminderTimer);reminderTimer=null;stopListening();stopSpeech();}
  function orb(state,text){$("gOrb").dataset.state=state;$("gOrbIcon").textContent=state==="speaking"?"🔊":"🎙️";$("gStatus").textContent=text||"";}
  function promptKey(){
    if(S.step==="sub")return S.mode==="withdrawal"?"withdrawSub":"depositSub";
    if(S.step==="id")return {aadhaar:"idAadhaar",atm:"idAtm",account:"idAccount"}[idKind()];
    return S.step;
  }
  function retryKey(){return {amount:"retryAmount",name:"retryName",id:"retryId"}[S.step]||"retry";}
  function stepNumber(){return {mode:1,sub:1,amount:2,name:3,id:4,review:5}[S.step];}

  function options(){
    const T=L(),box=$("gOptions");box.innerHTML="";
    const add=(value,icon,label,cls)=>{const b=document.createElement("button");b.type="button";b.className="g-option "+(cls||"");b.innerHTML=`<span class="g-icon">${icon}</span><span>${label}</span>`;b.addEventListener("click",()=>choose(value));box.append(b);};
    if(S.step==="mode"){add("withdrawal","💸",T.labels.withdrawal,"opt-w");add("deposit","🏦",T.labels.deposit,"opt-d");}
    else if(S.step==="sub"&&S.mode==="withdrawal"){add("fingerprint","👆",T.labels.fingerprint,"opt-w");add("atm","💳",T.labels.atm,"opt-w");}
    else if(S.step==="sub"){add("savings","🐷",T.labels.savings,"opt-d");add("sb","📒",T.labels.sb,"opt-d");add("loan","🤝",T.labels.loan,"opt-d");}
    else if(S.step==="amount"){for(const v of [500,1000,2000,5000,10000])add(v,"₹",String(v),"opt-chip");}
    else if(S.step==="name"){const names=api.recentNames?api.recentNames():[];if(names.length){const h=document.createElement("p");h.className="g-recent";h.textContent=T.recent;box.append(h);}for(const n of names)add(n,"👤",n,"opt-chip");}
    else if(S.step==="id"){add("__skip","⏭",T.skip,"opt-chip");}
    box.classList.toggle("chips",["amount","name","id"].includes(S.step));
  }

  function render(){
    const T=L(),step=S.step,isReview=step==="review";
    $("gStepLabel").textContent=T.stepOf(stepNumber(),5);
    $("gTitle").textContent=isReview?T.reviewTitle:T[promptKey()];
    document.querySelectorAll("#gProgress i").forEach((d,i)=>d.classList.toggle("on",i<stepNumber()));
    $("gStage").classList.toggle("hidden",isReview);$("gOptions").classList.toggle("hidden",isReview);
    $("gReview").classList.toggle("hidden",!isReview);
    const typed=["amount","name","id"].includes(step);$("gTyped").classList.toggle("hidden",!typed);
    if(typed){const inp=$("gTypedInput");inp.value="";inp.placeholder=step==="amount"?T.typeAmount:step==="name"?T.typeName:T.typeDigits;inp.inputMode=step==="name"?"text":"numeric";}
    $("gHeard").textContent="";$("gAlert").classList.add("hidden");
    $("gNote").classList.toggle("hidden",!(isReview&&S.trimmed));$("gNote").textContent=T.trimNote;
    const missing=!speechAvailable(api.getLocale());
    $("gVoiceWarn").classList.toggle("hidden",!missing&&!S.micBlocked);
    if(missing)$("gVoiceWarn").textContent=T.voiceMissing;else if(S.micBlocked)$("gVoiceWarn").textContent=T.micBlocked;
    applyLanguage();
    if(!isReview)options();
  }

  function applyLanguage(){
    const T=L(),set=(id,txt)=>{const el=$(id);if(el)el.textContent=txt;};
    set("startGuideLabel",T.startLabel);set("startGuideHint",T.startHint);set("quickLabel",T.quickLabel);
    set("gSave",T.save);set("gEdit",T.edit);set("gBack",T.back);set("gTypedOk",T.ok);
  }

  // Asks, listens, and keeps asking again by itself until it gets an answer or the agent leaves.
  async function runStep(){
    const my=++token;clearTimeout(reminderTimer);
    render();
    if(S.step==="review")return runReview(my);
    let unclear=false;
    while(my===token){
      orb("speaking",L().speaking);
      await say(unclear?retryKey():promptKey());if(my!==token)return;
      if(S.micBlocked){orb("idle",L().tapOrType);await sleep(7000);if(my!==token)return;continue;}
      orb("listening",L().listening);
      const r=await listenOnce(api.getLocale());if(my!==token)return;
      if(r.error){
        if(BLOCKING.includes(r.error)){S.micBlocked=true;$("gVoiceWarn").textContent=L().micBlocked;$("gVoiceWarn").classList.remove("hidden");continue;}
        unclear=false;orb("idle","");await sleep(900);if(my!==token)return;continue;
      }
      $("gHeard").textContent=`${L().heard}: “${r.text}”`;
      if(accept(S.step,r.text))return;
      unclear=true;
    }
  }

  function accept(step,text){
    if(step==="mode"){const d=detect(text);if(!d.mode)return false;S.mode=d.mode;
      if(d.sub&&(d.mode==="deposit"?DEPOSIT_SUBS:WITHDRAW_SUBS).includes(d.sub)){S.sub=d.sub;S.step="amount";}else S.step="sub";
      runStep();return true;}
    if(step==="sub"){const d=detect(text);if(!d.sub||!(S.mode==="deposit"?DEPOSIT_SUBS:WITHDRAW_SUBS).includes(d.sub))return false;S.sub=d.sub;S.step="amount";runStep();return true;}
    if(step==="amount"){const n=interpretAmount(text);if(!n)return false;S.amount=n;S.step="name";runStep();return true;}
    if(step==="name"){const n=cleanName(text);if(!n)return false;S.customer=n;S.step="id";runStep();return true;}
    if(step==="id"){const r=interpretId(idKind(),text);if(!r)return false;S.identifier=r.value;S.trimmed=r.trimmed;S.step="review";runStep();return true;}
    return false;
  }

  function choose(value){
    cleanup();
    if(S.step==="mode"){S.mode=value;S.step="sub";}
    else if(S.step==="sub"){S.sub=value;S.step="amount";}
    else if(S.step==="amount"){S.amount=Number(value);S.step="name";}
    else if(S.step==="name"){S.customer=value;S.step="id";}
    else if(S.step==="id"){S.identifier=value==="__skip"?"":value;S.step="review";}
    runStep();
  }

  function entry(){return toEntry(S.mode,S.sub,S.amount,S.customer,S.identifier||"");}
  function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

  async function runReview(my){
    const e=entry(),T=L(),kind=idKindOf(e);
    const lastFourEntry={...e,identifier:e.identifier?String(e.identifier).slice(-4):""};
    const idCell=lastFourEntry.identifier?`<dd class="digits">•••• ${escapeHtml(lastFourEntry.identifier)}</dd>`:`<dd class="muted-dd">${T.notEntered}</dd>`;
    $("gRecord").innerHTML=`<div><dt>${T.fields.type}</dt><dd>${T.typeWords[typeKey(e)]}</dd></div><div><dt>${T.fields.amount}</dt><dd class="big">₹${e.amount}</dd></div><div><dt>${T.fields.name}</dt><dd>${escapeHtml(e.customer)}</dd></div><div><dt>${T.idLabels[kind]}</dt>${idCell}</div>`;
    orb("speaking",T.speaking);
    const loc=api.getLocale(),sum=summarySentence(lastFourEntry,loc);
    let ok;
    if(sum.lang!=="en-IN"&&!deviceVoiceReady(sum.lang)){
      // No phone voice for this language: only a generic sentence (no name, amount or digits) may use the online voice.
      ok=await speakAsync(TEXT[sum.lang].reviewStatic,sum.lang);if(my!==token)return;
      if(!ok){showVoiceWarn();const en=summarySentence(lastFourEntry,"en-IN");await speakPrivateAsync(en.text,"en-IN");if(my!==token)return;}
    }else{
      ok=await speakPrivateAsync(sum.text,sum.lang);if(my!==token)return;
      if(!ok&&sum.lang!=="en-IN"){showVoiceWarn();const en=summarySentence(lastFourEntry,"en-IN");await speakPrivateAsync(en.text,"en-IN");if(my!==token)return;}
    }
    scheduleReminder(my);
  }
  function scheduleReminder(my){
    clearTimeout(reminderTimer);
    reminderTimer=setTimeout(async()=>{
      if(my!==token||!S||S.step!=="review")return;
      $("gAlert").textContent=L().notSavedBanner;$("gAlert").classList.remove("hidden");
      await say("notSaved");if(my!==token)return;
      scheduleReminder(my);
    },REMIND_MS());
  }

  function save(){
    if(!S||S.step!=="review")return;
    const e=entry();cleanup();
    if(api.saveNew(e)){S=null;api.toast(L().saved);announceSaved(e,api.getLocale());api.goHome();}
    else{api.toast("Could not save. Storage may be full; export records and retry.");S.step="review";runStep();}
  }
  function edit(){if(!S)return;const e=entry();cleanup();S=null;api.openEdit(e);}
  function back(){
    if(!S)return;cleanup();
    if(S.step==="review")S.step="id";else if(S.step==="id")S.step="name";else if(S.step==="name")S.step="amount";
    else if(S.step==="amount")S.step=S.sub?"sub":"mode";else if(S.step==="sub")S.step="mode";
    else{S=null;api.goHome();return;}
    runStep();
  }
  function start(){S={step:"mode",mode:null,sub:null,amount:0,customer:"",identifier:"",trimmed:false,micBlocked:false};api.show("guide");render();whenVoicesReady().then(()=>{if(S)runStep();});}
  function leave(){
    if(!S)return;
    const unsaved=S.step==="review",e=unsaved?entry():null,loc=api.getLocale();
    cleanup();S=null;
    if(unsaved){api.saveDraft(e);const sl=spokenLocaleFor(loc);api.toast(TEXT[loc].leftUnsaved);speakAsync(TEXT[sl].leftUnsaved,sl);}
  }
  function onLanguageChange(){applyLanguage();if(S){cleanup();S.micBlocked=false;runStep();}}
  function typedOk(){
    const v=$("gTypedInput").value.trim();if(!S||!v)return;
    if(S.step==="amount"){const n=Number(v.replace(/\D/g,""));if(n>0&&n<=10000000)choose(n);}
    else if(S.step==="name"){const n=cleanName(v);if(n)choose(n);}
    else if(S.step==="id"){const r=interpretId(idKind(),v);if(r){S.trimmed=r.trimmed;choose(r.value);}else $("gHeard").textContent=L().retryId;}
  }

  $("startGuide").addEventListener("click",start);
  $("gSave").addEventListener("click",save);$("gEdit").addEventListener("click",edit);
  $("gBack").addEventListener("click",back);
  $("gClose").addEventListener("click",()=>api.goHome());
  $("gTypedOk").addEventListener("click",typedOk);
  $("gTypedInput").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();typedOk();}});
  return {start,leave,applyLanguage,onLanguageChange,isActive:()=>!!S};
}
