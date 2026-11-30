export class VoiceInput {
 constructor(onResult,onStatus){this.onResult=onResult;this.onStatus=onStatus;this.recognition=null;this.listening=false;}
 supported(){return !!(window.SpeechRecognition||window.webkitSpeechRecognition);}
 start(locale){
  const API=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!API){this.onStatus("Speech recognition is unavailable. Please use typed entry.",true);return false;}
  try{
   this.recognition=new API();this.recognition.lang=locale;this.recognition.interimResults=false;this.recognition.maxAlternatives=1;
   this.recognition.onstart=()=>{this.listening=true;this.onStatus("Listening… speak one transaction",false);};
   this.recognition.onresult=e=>{const r=e.results[0][0];this.onResult(r.transcript,r.confidence??null);};
   this.recognition.onerror=e=>{this.onStatus(e.error==="not-allowed"?"Microphone permission denied. Allow microphone access in browser settings, then use typed entry.":e.error==="network"?"Voice needs internet in this browser. Use typed entry.":"Could not hear clearly. Keep the entry and try again.",true);};
   this.recognition.onend=()=>{this.listening=false;document.querySelector("#micButton")?.classList.remove("listening");};
   this.recognition.start();return true;
  }catch(error){this.onStatus("Microphone could not start. Use typed entry.",true);return false;}
 }
 stop(){try{this.recognition?.stop();}catch{}this.listening=false;}
}
let currentRec=null,currentAudio=null,cancelToken=0,onlineFailedAt=0;
const PREF_KEY="voicebahi.voiceprefs";
const ONLINE_CODES={"te-IN":"te","hi-IN":"hi"};
export function getVoicePrefs(){try{return {mode:"auto",names:{},...JSON.parse(localStorage.getItem(PREF_KEY)||"{}")};}catch{return {mode:"auto",names:{}};}}
export function setVoicePrefs(p){try{localStorage.setItem(PREF_KEY,JSON.stringify(p));}catch{}}
export function getVoicesSafe(){try{return window.speechSynthesis?.getVoices()||[];}catch{return [];}}
const norm=v=>String(v.lang||"").replace("_","-").toLowerCase();
export function voicesFor(lang){const code=String(lang).slice(0,2).toLowerCase();return getVoicesSafe().filter(v=>norm(v).startsWith(code));}
export function pickVoice(lang){
 const vs=getVoicesSafe(),want=getVoicePrefs().names[lang];
 if(want){const v=vs.find(x=>x.name===want);if(v)return v;}
 return vs.find(v=>norm(v)===String(lang).toLowerCase())||vs.find(v=>norm(v).startsWith(String(lang).slice(0,2).toLowerCase()))||null;
}
function deviceReady(lang){if(!("speechSynthesis" in window))return false;return getVoicesSafe().length===0?true:!!pickVoice(lang);}
function onlineReady(lang){return getVoicePrefs().mode!=="device"&&!!ONLINE_CODES[lang]&&navigator.onLine!==false&&Date.now()-onlineFailedAt>60000;}
// Which engine will speak this language: "device", "online" or "none".
export function voiceSource(lang){
 const mode=getVoicePrefs().mode;
 if(mode!=="online"&&deviceReady(lang)&&(getVoicesSafe().length===0||pickVoice(lang)))return "device";
 if(onlineReady(lang))return "online";
 return "none";
}
export function speechAvailable(lang){return voiceSource(lang)!=="none";}
export function voiceAvailable(lang){return speechAvailable(lang);}
export function stopSpeech(){
 cancelToken++;
 try{window.speechSynthesis?.cancel();}catch{}
 try{if(currentAudio){currentAudio.pause();currentAudio=null;}}catch{}
}
function chunkText(t){
 const parts=String(t).split(/(?<=[.!?।])\s+/).map(x=>x.trim()).filter(Boolean),out=[];
 for(const p of parts){
  if(p.length<=180){out.push(p);continue;}
  let cur="";for(const w of p.split(/\s+/)){if((cur+" "+w).length>180){out.push(cur);cur=w;}else cur=cur?cur+" "+w:w;}
  if(cur)out.push(cur);
 }
 return out;
}
function playUrl(url){
 return new Promise(resolve=>{
  const a=new Audio();currentAudio=a;let done=false,startT=null,allT=null;
  const fin=ok=>{if(done)return;done=true;clearTimeout(startT);clearTimeout(allT);resolve(ok);};
  a.onended=()=>fin(true);a.onerror=()=>fin(false);a.onplaying=()=>clearTimeout(startT);
  startT=setTimeout(()=>{try{a.pause();}catch{}fin(false);},7000);
  allT=setTimeout(()=>{try{a.pause();}catch{}fin(false);},30000);
  a.src=url;a.playbackRate=0.92;
  a.play().catch(()=>fin(false));
 });
}
async function speakOnline(text,lang){
 const my=cancelToken,code=ONLINE_CODES[lang];
 for(const chunk of chunkText(text)){
  if(my!==cancelToken)return true;
  const url=`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${code}&q=${encodeURIComponent(chunk)}`;
  const ok=await playUrl(url);
  if(my!==cancelToken)return true;
  if(!ok)return false;
 }
 return true;
}
function speakDevice(text,lang){
 return new Promise(resolve=>{
  if(!("speechSynthesis" in window)||!text){resolve(false);return;}
  const synth=window.speechSynthesis;let done=false,timer=null;
  const finish=ok=>{if(done)return;done=true;clearTimeout(timer);resolve(ok);};
  try{
   synth.cancel();
   const u=new SpeechSynthesisUtterance(String(text));
   u.lang=lang;u.rate=lang==="en-IN"?.9:.8;u.pitch=1;
   const voice=pickVoice(lang);if(voice)u.voice=voice;
   u.onend=()=>finish(true);u.onerror=()=>finish(false);
   timer=setTimeout(()=>finish(false),4000+String(text).length*190);
   synth.speak(u);
  }catch{finish(false);}
 });
}
// Speaks text in lang. Resolves true when played; false when it could not be spoken.
export async function speakAsync(text,lang="en-IN"){
 if(!text)return false;
 const src=voiceSource(lang);
 if(src==="online"){const ok=await speakOnline(text,lang);if(!ok)onlineFailedAt=Date.now();return ok;}
 if(src==="device")return speakDevice(text,lang);
 return false;
}
// Never send transaction-specific text (customer name, amount, identifier) to an online TTS service.
export function deviceVoiceReady(lang){return deviceReady(lang)&&(getVoicesSafe().length===0||!!pickVoice(lang));}
export async function speakPrivateAsync(text,lang="en-IN"){
 if(!text||!deviceReady(lang))return false;
 return speakDevice(text,lang);
}
export function speak(text,locale="en-IN"){speakAsync(text,locale);}
export function stopListening(){try{currentRec?.abort();}catch{}currentRec=null;}
export function listenOnce(lang){
 return new Promise(resolve=>{
  const API=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!API){resolve({error:"unsupported"});return;}
  let got=null,err=null,timer=null;
  try{
   const r=new API();currentRec=r;
   r.lang=lang;r.interimResults=false;r.maxAlternatives=1;
   r.onresult=e=>{const x=e.results[0][0];got={text:x.transcript,confidence:x.confidence??null};};
   r.onerror=e=>{err=e.error||"error";};
   r.onend=()=>{clearTimeout(timer);resolve(got||{error:err||"no-speech"});};
   timer=setTimeout(()=>{try{r.stop();}catch{}},9000);
   r.start();
  }catch{resolve({error:"start-failed"});}
 });
}
export function voiceReport(lang){
 const vs=voicesFor(lang),src=voiceSource(lang);
 return {deviceVoices:vs.map(v=>v.name),source:src,chosen:pickVoice(lang)?.name||""};
}
export function whenVoicesReady(maxMs=1800){
 return new Promise(resolve=>{
  if(!("speechSynthesis" in window)||getVoicesSafe().length>0){resolve();return;}
  let done=false;const fin=()=>{if(done)return;done=true;clearTimeout(t);try{window.speechSynthesis.removeEventListener("voiceschanged",fin);}catch{}resolve();};
  const t=setTimeout(fin,maxMs);
  try{window.speechSynthesis.addEventListener("voiceschanged",fin);}catch{}
  try{window.speechSynthesis.getVoices();}catch{}
 });
}
if("speechSynthesis" in window){try{window.speechSynthesis.getVoices();}catch{}}
