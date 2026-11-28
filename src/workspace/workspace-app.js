import { WorkspaceEngine } from "./WorkspaceEngine.js";
import { studyhelpComponents } from "../apps/studyhelp/components/index.js";
import { tradeforgeComponents } from "../apps/tradeforge/components/index.js";

const registries = { studyhelp: studyhelpComponents, tradeforge: tradeforgeComponents };
const $ = (selector) => document.querySelector(selector);
const desktop = $("#desktop"), layer = $("#window-layer");
let appId = "studyhelp";
let engine = new WorkspaceEngine({ appId, viewport: { width: desktop.clientWidth, height: desktop.clientHeight } });
let selectedId = null, category = "all", search = "";
let toastTimer;
const savedLayouts = new Map();

function notify(message) {
  const el = $("#toast"); el.textContent = message; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 1900);
}
function esc(value) { return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
function registry() { return registries[appId]; }
function renderLibrary() {
  const all = registry().list();
  const categories = ["all", ...new Set(all.map(x => x.category))];
  $("#category-list").innerHTML = categories.map(c => `<button class="category-chip ${category===c?"active":""}" data-category="${esc(c)}">${esc(c==="all"?"All":c)}</button>`).join("");
  const items = registry().list({ category: category==="all"?undefined:category, search });
  $("#component-count").textContent = items.length;
  $("#component-list").innerHTML = items.map(item => `<button class="component-card" data-add="${esc(item.type)}"><strong>${esc(item.title)}</strong><span>${esc(item.description)}</span><em>＋ Add component</em></button>`).join("") || '<div class="inspector-empty">No matching components.</div>';
}
function describe(type) {
  const def = registry().get(type);
  const descriptions = {
    LearningQuestionPanel:["LEARNING ACTIVITY","Question workspace","A dedicated area for the current exercise. The live learning flow will be connected in a later implementation step."],
    TutorExplanationPanel:["TUTOR","Explanation workspace","A separate space for guided explanations and worked steps."],
    HintPanel:["LEARNING SUPPORT","Progressive hints","A focused panel for revealing hints one step at a time."],
    ProgressPanel:["PROGRESS","Learning progress","A compact view for session activity and learning milestones."],
    NotesPanel:["STUDENT NOTES","Notes workspace","A separate writing area associated with the current study thread."],
    TradeforgeOptionChain:["MARKET DATA","Option chain","Independent option-chain window. Live market data is not connected in this UI prototype."],
    TradeforgeChart:["MARKET DATA","Chart workspace","Independent chart settings. Chart rendering and market feeds are not connected yet."],
    TradeforgeMarketMetrics:["ANALYSIS","Market metrics","A panel reserved for PCR, open interest and Max Pain metrics."],
    TradeforgePositions:["TRADING","Positions","A panel reserved for positions and mark-to-market data."],
    TradeforgeOrderBook:["TRADING","Order book","A panel reserved for order and execution status."],
  };
  return descriptions[type] || ["WORKSPACE COMPONENT",def.title,def.description];
}
function renderWindow(win) {
  const [kicker,title,copy] = describe(win.type);
  const el = document.createElement("section");
  el.className = "workspace-window" + (win.id===selectedId?" selected":"");
  el.dataset.window = win.id;
  el.style.left = win.geometry.x+"px"; el.style.top = win.geometry.y+"px";
  el.style.width = win.geometry.width+"px"; el.style.height = (win.state==="collapsed"?34:win.geometry.height)+"px";
  el.style.zIndex = win.zIndex;
  if (win.state==="collapsed") {
    el.innerHTML = `<div class="window-titlebar" data-drag="${esc(win.id)}"><span class="window-title">${esc(win.title)}</span><div class="window-actions"><button data-action="expand" title="Expand">⌄</button><button data-action="minimize" title="Minimise">−</button><button data-action="close" title="Close">×</button></div></div>`;
  } else {
    el.innerHTML = `<div class="window-titlebar" data-drag="${esc(win.id)}"><span class="window-title">${esc(win.title)}</span><span class="window-type">${esc(win.type)}</span><div class="window-actions"><button data-action="collapse" title="Collapse">⌃</button><button data-action="minimize" title="Minimise">−</button><button data-action="maximize" title="Maximise">□</button><button data-action="close" title="Close">×</button></div></div><div class="window-body"><div class="placeholder-kicker">${esc(kicker)}</div><h3 class="placeholder-title">${esc(title)}</h3><p class="placeholder-copy">${esc(copy)}</p><div class="placeholder-lines"><i></i><i></i><i></i></div></div><div class="resize-handle" data-resize="${esc(win.id)}"></div>`;
  }
  return el;
}
function renderDock() {
  const minimized = engine.windows.filter(w=>w.state==="minimized");
  $("#dock-items").innerHTML = minimized.length ? minimized.map(w=>`<button class="dock-item" data-restore="${esc(w.id)}">${esc(w.title)}</button>`).join("") : '<span class="dock-empty">No minimised windows</span>';
}
function renderInspector() {
  const win = engine.windows.find(w=>w.id===selectedId);
  if (!win) { $("#inspector-content").innerHTML='<div class="inspector-empty">Select a window to view its settings.</div>'; return; }
  const def = registry().get(win.type);
  const fields = Object.entries(def.properties).map(([name,rule])=>{
    const value=win.properties[name];
    let control;
    if(rule.type==="boolean") control=`<label class="check-field"><input type="checkbox" data-prop="${esc(name)}" ${value?"checked":""}><span>${esc(name)}</span></label>`;
    else if(rule.enum) control=`<div class="field"><label>${esc(name)}</label><select data-prop="${esc(name)}">${rule.enum.map(v=>`<option value="${esc(v)}" ${v===value?"selected":""}>${esc(v)}</option>`).join("")}</select></div>`;
    else control=`<div class="field"><label>${esc(name)}${rule.type==="array"||rule.type==="object"?" (JSON)":""}</label><input data-prop="${esc(name)}" type="${rule.type==="number"||rule.type==="integer"?"number":"text"}" value="${esc(rule.type==="array"||rule.type==="object"?JSON.stringify(value??(rule.type==="array"?[]:{})):value??"")}" ${rule.type==="array"||rule.type==="object"?"placeholder=\'Enter valid JSON\'":""} ${rule.min!==undefined?`min="${rule.min}"`:""} ${rule.max!==undefined?`max="${rule.max}"`:""}></div>`;
    return control;
  }).join("");
  $("#inspector-content").innerHTML=`<div class="inspector-title">${esc(win.title)}</div><div class="field"><label>Window title</label><input id="edit-title" value="${esc(win.title)}"></div>${fields}<div class="inspector-note">These settings belong to this window instance only. Other windows of the same component keep their own values.</div>`;
}
function render() {
  const visible=engine.windows.filter(w=>w.state!=="minimized");
  layer.replaceChildren(...visible.map(renderWindow));
  $("#empty-state").style.display=engine.windows.length?"none":"flex";
  $("#window-count").textContent=engine.windows.length+` window${engine.windows.length===1?"":"s"}`;
  $("#workspace-label").textContent=appId.toUpperCase()+" WORKSPACE";
  $("#clear-workspace").disabled=!engine.windows.length;
  renderDock(); renderInspector();
}
function addComponent(type) {
  const component=registry().create(type);
  const win=engine.add(component);
  selectedId=win.id; render();
}
function selectWindow(id) { selectedId=id; const win=engine.windows.find(w=>w.id===id); if(win) engine._touch(win); render(); }
function updateProperty(name,raw,type) {
  const win=engine.windows.find(w=>w.id===selectedId); if(!win)return;
  let value=raw;
  if(type==="boolean") value=Boolean(raw);
  if(type==="number") value=Number(raw);
  if(type==="integer") value=Number.parseInt(raw,10);
  if((type==="number"||type==="integer")&&!Number.isFinite(value))return;
  try { registry().validate(win.type,{...win.properties,[name]:value}); engine.updateProperties(win.id,{[name]:value}); }
  catch(error){notify(error.message);renderInspector();}
}
$("#component-search").addEventListener("input",e=>{search=e.target.value;renderLibrary();});
$("#category-list").addEventListener("click",e=>{const b=e.target.closest("[data-category]");if(b){category=b.dataset.category;renderLibrary();}});
$("#component-list").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(b)addComponent(b.dataset.add);});
$("#inspector-content").addEventListener("change",e=>{
  if(e.target.id==="edit-title"){if(selectedId)engine.rename(selectedId,e.target.value);render();return;}
  if(!e.target.matches("[data-prop]"))return;
  const win=engine.windows.find(w=>w.id===selectedId);const rule=registry().get(win.type).properties[e.target.dataset.prop];
  let value=rule.type==="boolean"?e.target.checked:e.target.value;
  if(rule.type==="array"||rule.type==="object"){try{value=JSON.parse(value);}catch{notify("Enter valid JSON for "+e.target.dataset.prop);return;}}
  updateProperty(e.target.dataset.prop,value,rule.type);render();
});
$("#inspector-content").addEventListener("keydown",e=>{if(e.target.id==="edit-title"&&e.key==="Enter"){e.target.blur();}});
layer.addEventListener("pointerdown",e=>{
  const winEl=e.target.closest(".workspace-window");if(!winEl)return;
  const id=winEl.dataset.window;selectWindow(id);
  const drag=e.target.closest("[data-drag]"),resize=e.target.closest("[data-resize]");
  if(!drag&&!resize)return;
  const win=engine.windows.find(w=>w.id===id);if(!win)return;
  e.preventDefault();const startX=e.clientX,startY=e.clientY,base={...win.geometry};
  const move=ev=>{
    const dx=ev.clientX-startX,dy=ev.clientY-startY;
    if(resize)engine.resize(id,base.width+dx,base.height+dy);
    else engine.move(id,base.x+dx,base.y+dy);
    const current=engine.windows.find(w=>w.id===id);const el=layer.querySelector(`[data-window="${CSS.escape(id)}"]`);
    if(el){el.style.left=current.geometry.x+"px";el.style.top=current.geometry.y+"px";el.style.width=current.geometry.width+"px";el.style.height=current.geometry.height+"px";}
  };
  const up=()=>{window.removeEventListener("pointermove",move);window.removeEventListener("pointerup",up);render();};
  window.addEventListener("pointermove",move);window.addEventListener("pointerup",up,{once:true});
});
layer.addEventListener("click",e=>{
  const winEl=e.target.closest(".workspace-window");if(!winEl)return;
  const id=winEl.dataset.window,action=e.target.closest("[data-action]")?.dataset.action;
  if(!action){selectWindow(id);return;}
  if(action==="close"){engine.close(id);if(selectedId===id)selectedId=null;}
  if(action==="minimize")engine.minimize(id);
  if(action==="collapse")engine.collapse(id);
  if(action==="expand")engine.expand(id);
  if(action==="maximize")engine.maximize(id);
  render();
});
$("#dock-items").addEventListener("click",e=>{const b=e.target.closest("[data-restore]");if(b){engine.restore(b.dataset.restore);selectWindow(b.dataset.restore);}});
$("#tile-all").addEventListener("click",()=>{engine.tile();render();});
$("#cascade-all").addEventListener("click",()=>{engine.cascade();render();});
$("#clear-workspace").addEventListener("click",()=>{engine.windows.slice().forEach(w=>engine.close(w.id));selectedId=null;render();});
$("#save-layout").addEventListener("click",()=>{try { localStorage.setItem("workspace-layout-"+appId,JSON.stringify(engine.saveLayout())); notify("Layout saved in this browser."); } catch { notify("Could not save the layout in this browser."); }});
$("#restore-layout").addEventListener("click",()=>{try { const raw=localStorage.getItem("workspace-layout-"+appId);if(!raw){notify("No saved layout found for this app.");return;}engine.loadLayout(JSON.parse(raw));selectedId=engine.activeWindowId;render();notify("Layout restored."); } catch(error) { notify("Saved layout could not be restored: "+error.message); }});
document.querySelectorAll("[data-app]").forEach(button=>button.addEventListener("click",()=>{
  if(button.dataset.app===appId)return;
  appId=button.dataset.app;category="all";search="";$("#component-search").value="";
  document.querySelectorAll("[data-app]").forEach(b=>b.classList.toggle("active",b.dataset.app===appId));
  engine=engines[appId];engine.setViewport(desktop.clientWidth,desktop.clientHeight);
  selectedId=engine.activeWindowId;renderLibrary();render();
}));
const observer=new ResizeObserver(()=>{engine.setViewport(desktop.clientWidth,desktop.clientHeight);});
observer.observe(desktop);
renderLibrary();render();
