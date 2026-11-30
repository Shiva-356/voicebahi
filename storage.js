const KEY = "voicebahi.v2";
const LEGACY_KEY = "voicebahi.v1";
const DEFAULT = {entries:[],audit:[],attempts:[],held:[],draft:null,settings:{fingerLimit:10000,atmLimit:10000,monthlyLimit:5,depositLimit:40000,sharedCount:true}};
const clone = value => JSON.parse(JSON.stringify(value));
function lastFour(value) { return String(value ?? "").replace(/\D/g,"").slice(-4); }
function sanitizeIdentifiers(value) {
  if (Array.isArray(value)) { value.forEach(sanitizeIdentifiers); return value; }
  if (!value || typeof value !== "object") return value;
  for (const [key, child] of Object.entries(value)) {
    // Cover current and older entry/audit schemas, including nested before/after snapshots.
    if (/(identifier|account.?number|account.?no)/i.test(key) && child != null && typeof child !== "object") {
      value[key] = lastFour(child);
    } else sanitizeIdentifiers(child);
  }
  return value;
}
function sanitizeState(data) { return sanitizeIdentifiers(data); }
export function loadState() {
  try {
    let raw=localStorage.getItem(KEY);
    if(!raw) {
      const legacy=localStorage.getItem(LEGACY_KEY);
      if(legacy) {
        const old=JSON.parse(legacy);
        const migrated=sanitizeState({...clone(DEFAULT),...old,entries:old.entries||[],held:old.held||[],draft:old.draft||null,audit:old.audit||[],settings:{...DEFAULT.settings,...(old.settings||{})}});
        localStorage.setItem(KEY,JSON.stringify(migrated));
        localStorage.removeItem(LEGACY_KEY);
        return migrated;
      }
      return clone(DEFAULT);
    }
    const parsed=JSON.parse(raw);
    const cleaned=sanitizeState({...clone(DEFAULT),...parsed,settings:{...DEFAULT.settings,...(parsed.settings||{})}});
    const serialized=JSON.stringify(cleaned);
    // Also clean existing v2 installations on first load, not only v1 migrations.
    if(serialized!==JSON.stringify(parsed)) localStorage.setItem(KEY,serialized);
    return cleaned;
  } catch(error) { console.warn("VoiceBahi storage could not be read:",error); return clone(DEFAULT); }
}
let state=loadState();
export function getState(){return state;}
export function saveState(){try{sanitizeState(state);localStorage.setItem(KEY,JSON.stringify(state));return true;}catch(error){console.error(error);window.dispatchEvent(new CustomEvent("storage-full"));return false;}}
function restore(snapshot){for(const key of Object.keys(state))delete state[key];Object.assign(state,snapshot);}
export function updateState(mutator){const before=clone(state);try{mutator(state);if(saveState())return true;restore(before);return false;}catch(error){restore(before);console.error(error);return false;}}
export function resetState(){state=clone(DEFAULT);localStorage.removeItem(LEGACY_KEY);return saveState();}
window.addEventListener("storage",event=>{if(event.key===KEY||event.key===LEGACY_KEY){state=loadState();window.dispatchEvent(new CustomEvent("voicebahi-sync"));}});
