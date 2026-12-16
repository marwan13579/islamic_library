import { ask } from "./src/lib/ask-search.js";
const form=document.getElementById("questionForm"),input=document.getElementById("question"),sendBtn=document.getElementById("sendBtn"),messages=document.getElementById("messages"),welcome=document.getElementById("welcome"),counter=document.getElementById("counter"),level=document.getElementById("level"),madhhab=document.getElementById("madhhab"),language=document.getElementById("language");
const history=[];let busy=false;
try{const theme=localStorage.getItem("lib-theme-pref");if(theme==="dark"||theme==="light")document.documentElement.dataset.theme=theme}catch{}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function scrollBottom(){messages.scrollTop=messages.scrollHeight}
function safeHref(v){if(!v)return"";if(v.startsWith("/")&&!v.startsWith("//"))return v;try{const u=new URL(v);return u.protocol==="https:"?u.href:""}catch{return""}}
function appendMessage(role,content,sources=[],disclaimer=""){
 welcome?.remove();const bubble=el("article","bubble "+role);bubble.dir="auto";bubble.append(el("span","who",role==="user"?"أنت":"المعلّم الإسلامي"),el("div","body",content));
 if(sources.length){const list=el("div","source-list");list.append(el("strong","","مواد استرجعها البحث من المكتبة (راجع النص الأصلي):"));for(const s of sources.slice(0,8)){const href=safeHref(s.url),label="["+s.ref+"] "+s.title;const item=href?el("a","source-item"):el("div","source-item");item.textContent=label;if(href){item.href=href;item.target="_blank";item.rel="noopener noreferrer"}item.append(el("small","",[s.sourceName,s.category,s.type].filter(Boolean).join(" · ")));list.append(item)}bubble.append(list)}
 if(disclaimer)bubble.append(el("p","side-note",disclaimer));
 if(role==="assistant"){const actions=el("div","bubble-actions"),copy=el("button","mini-btn","نسخ الإجابة");copy.type="button";copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(content);copy.textContent="تم النسخ";setTimeout(()=>copy.textContent="نسخ الإجابة",1500)}catch{}});actions.append(copy);if("speechSynthesis"in window){const speak=el("button","mini-btn","استمع");speak.type="button";speak.addEventListener("click",()=>{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(content);u.lang=language.value==="auto"?"":language.value;speechSynthesis.speak(u)});actions.append(speak)}bubble.append(actions)}
 messages.append(bubble);scrollBottom();return bubble
}
function makeSources(results){return(Array.isArray(results)?results:[]).slice(0,8).map(x=>({title:String(x.title||"مصدر إسلامي").slice(0,180),excerpt:String(x.summary||x.description||"").slice(0,1800),category:String(x.category||"").slice(0,80),type:String(x.type||"").slice(0,60),sourceName:String(x.sourceName||x.sourceDomain||x.sourceId||"").slice(0,120),url:safeHref(x.route||x.canonicalUrl||"")})).filter(x=>x.title&&x.excerpt.length>20)}
async function retrieveSources(q){try{const r=await ask(q,{limit:12,includeExternal:true,searchMode:"all"});return makeSources(r.rawAnswer)}catch(e){console.warn("Teacher retrieval unavailable",e);return[]}}
function setBusy(v){busy=v;sendBtn.disabled=v;sendBtn.textContent=v?"جارٍ الإجابة…":"إرسال";input.disabled=v}
async function submitQuestion(question){
 const q=String(question||"").trim();if(!q||busy)return;if(q.length>2500){appendMessage("assistant","السؤال طويل جدًا. اختصره إلى ٢٥٠٠ حرف أو أقل.");return}
 appendMessage("user",q);history.push({role:"user",content:q});input.value="";counter.textContent="٠ / ٢٥٠٠";setBusy(true);
 const typing=el("div","typing","أبحث في المكتبة الإسلامية وأجهّز الشرح…");messages.append(typing);scrollBottom();
 try{
  const sources=await retrieveSources(q);typing.textContent=sources.length?"عُثر على "+sources.length+" مواد ذات صلة. جارٍ إعداد الإجابة…":"لم أعثر على مواد كافية في الفهرس المحلي. جارٍ طلب إجابة حذرة…";
  const response=await fetch("/api/islamic-teacher",{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",body:JSON.stringify({question:q,history:history.slice(-8,-1),sources,level:level.value,madhhab:madhhab.value,language:language.value})});
  const data=await response.json().catch(()=>({}));typing.remove();if(!response.ok){const b=appendMessage("assistant",data.error||"تعذر إكمال الإجابة. حاول مرة أخرى.");if(data.code==="AI_PROVIDER_NOT_CONFIGURED")b.classList.add("error");return}
  const answer=String(data.answer||"").trim();if(!answer)throw new Error("لم تصل إجابة صالحة.");history.push({role:"assistant",content:answer});appendMessage("assistant",answer,data.sources||[],data.disclaimer||"")
 }catch(e){typing.remove();appendMessage("assistant",e.message||"حدث خطأ في الاتصال. تحقق من الإنترنت ثم حاول مجددًا.")}
 finally{setBusy(false);input.focus()}
}
form.addEventListener("submit",e=>{e.preventDefault();submitQuestion(input.value)});
input.addEventListener("input",()=>counter.textContent=input.value.length.toLocaleString("ar-EG")+" / ٢٥٠٠");
input.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();form.requestSubmit()}});
document.querySelectorAll("[data-question]").forEach(b=>b.addEventListener("click",()=>{input.value=b.dataset.question||"";form.requestSubmit()}));
document.getElementById("newChat")?.addEventListener("click",()=>{history.length=0;messages.replaceChildren();const w=el("div","welcome");w.append(el("div","big","🌿"),el("strong","","بدأت محادثة جديدة"),el("p","","اكتب سؤالك الأول للبدء."));messages.append(w);input.value="";input.focus()});
