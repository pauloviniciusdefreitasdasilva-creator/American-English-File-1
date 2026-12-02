(() => {
'use strict';
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const STORE='aef1-progress-v2', NOTE='aef1-notes-v2', THEME='aef1-theme-v2';
let course, media, activeUnitId=1;
const main=$('#main');
const HOME_HTML=main.innerHTML;
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)) ?? fallback}catch{return fallback}};
const save=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
const progress=()=>read(STORE,{});
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeArray=value=>Array.isArray(value)?value:[];
function toast(message){const el=$('#toast');if(!el)return;el.textContent=message;el.classList.add('show');window.clearTimeout(toast.timer);toast.timer=window.setTimeout(()=>el.classList.remove('show'),2200)}
function setTheme(theme){document.documentElement.dataset.theme=theme;localStorage.setItem(THEME,theme);const b=$('#themeToggle');if(b)b.textContent=theme==='dark'?'☀':'☾'}
function updateProgress(){
 const p=progress(),done=Object.values(p).filter(Boolean).length,percent=Math.round(done/24*100);
 const pct=$('#progressPercent'),count=$('#progressCount'),bar=$('#progressBar');
 if(pct)pct.textContent=percent+'%';if(count)count.textContent=done+' de 24 aulas';if(bar)bar.style.width=percent+'%';
}
function renderNav(){
 $('#unitNav').innerHTML=course.units.map(u=>'<a class="unit-nav-link" href="#unit-'+u.id+'/overview">Unit '+String(u.id).padStart(2,'0')+' <span class="muted">· '+esc(u.title)+'</span></a>').join('');
}
function renderHome(){
 const p=progress();
 $('#unitGrid').innerHTML=course.units.map(u=>{
  const done=Number(!!p[u.id+'-sb'])+Number(!!p[u.id+'-wb']);
  return '<a class="unit-card" href="#unit-'+u.id+'/overview"><div class="unit-num">UNIT '+String(u.id).padStart(2,'0')+'</div><h3>'+esc(u.title)+'</h3><p>'+esc(u.subtitle)+'<br>'+esc(u.theme)+'</p><div class="unit-footer"><span>'+done+'/2 lessons completed</span><span class="arrow">↗</span></div></a>';
 }).join('');
 updateProgress();
}
function grammarHTML(g,i){
 return '<article class="panel grammar-card"><span class="eyebrow">GRAMMAR LAB · '+String.fromCharCode(65+i)+'</span><h3>'+esc(g.title)+'</h3><p>'+esc(g.explanation)+'</p><div class="callout"><b>Form</b><br>'+esc(g.form)+'</div><div class="example-box"><b>'+esc(g.examples)+'</b><div class="muted">'+esc(g.translation)+'</div></div><p><b>Usage note:</b> '+esc(g.usage)+'</p><div class="error-box"><b>Common error:</b> <s>'+esc(g.commonError)+'</s><br><b>Correction:</b> '+esc(g.correction)+'<br>'+esc(g.errorExplanation)+'</div></article>';
}
function vocabHTML(v){return '<div class="vocab-row"><div><b>'+esc(v.word)+'</b><small>'+esc(v.meaning)+'</small></div><div>'+esc(v.example)+'<small>'+esc(v.translation)+'</small></div></div>'}
function chunksHTML(c){return '<div class="chunk-row"><div><b>'+esc(c.phrase)+'</b><small>'+esc(c.meaning)+'</small></div><div>'+esc(c.use)+'<small>'+esc(c.example)+' · '+esc(c.translation)+'</small></div></div>'}
function practiceHTML(qs,kind){
 return '<div class="quiz" data-kind="'+kind+'">'+safeArray(qs).map((q,i)=>{
  const name=kind+'-'+i;
  const options=q.type==='mc'?'<div class="option-list">'+safeArray(q.options).map((o,j)=>'<label class="option"><input type="radio" name="'+name+'" value="'+j+'"><span>'+esc(o)+'</span></label>').join('')+'</div>':'<input class="answer-input" type="text" autocomplete="off" placeholder="Write your answer...">';
  return '<div class="practice-q" data-q="'+name+'"><div class="question-label">'+(i+1)+'. '+esc(q.question)+'</div>'+options+'<div class="feedback" aria-live="polite"></div></div>';
 }).join('')+'<button class="action-btn" data-grade="'+kind+'">Check answers</button><span class="quiz-result" id="result-'+kind+'" aria-live="polite"></span></div>';
}
function scheduleHTML(items,title){
 return '<article class="panel"><span class="eyebrow">SUGGESTED LESSON ROUTE</span><h3>'+esc(title)+'</h3><div class="schedule-list">'+safeArray(items).map(x=>'<div class="schedule-row"><span>'+esc(x[0])+'</span><b>'+esc(x[1])+' min</b></div>').join('')+'</div><p class="muted small">Suggested timing; adapt to the learner’s pace.</p></article>';
}
function tabsHTML(active){
 const tabs=[['overview','Overview'],['student','Student’s Book'],['workbook','Workbook'],['conversation','Conversation Lab'],['media','Videos'],['notes','My Notes']];
 return '<nav class="tabs" aria-label="Unit sections" role="tablist">'+tabs.map(([id,label])=>'<button type="button" class="tab-btn '+(active===id?'active':'')+'" role="tab" aria-selected="'+(active===id)+'" data-tab="'+id+'">'+label+'</button>').join('')+'</nav>';
}
function renderUnit(id,tab='overview'){
 const unit=course.units.find(x=>Number(x.id)===Number(id));if(!unit)return;
 activeUnitId=Number(unit.id);
 const p=progress(),sbDone=!!p[id+'-sb'],wbDone=!!p[id+'-wb'];
 main.innerHTML='<div class="lesson-head"><div><div class="eyebrow">AMERICAN ENGLISH FILE 1 · ELEMENTARY · UNIT '+String(id).padStart(2,'0')+'</div><h1>'+esc(unit.title)+'</h1><p>'+esc(unit.subtitle)+' · '+esc(unit.theme)+'</p></div><div class="lesson-actions"><span class="pill">Unit '+id+' / 12</span><button class="secondary-btn" data-print>Print study view</button></div></div>'+tabsHTML(tab)+'<div id="unitContent" aria-live="polite"></div><div class="lesson-footer-actions"><button class="completion-btn '+(sbDone?'is-complete':'')+'" data-complete="sb"><span class="completion-icon">'+(sbDone?'✓':'○')+'</span><span>Student’s Book</span><span class="completion-state">'+(sbDone?'Completed':'Mark complete')+'</span></button><button class="completion-btn '+(wbDone?'is-complete':'')+'" data-complete="wb"><span class="completion-icon">'+(wbDone?'✓':'○')+'</span><span>Workbook</span><span class="completion-state">'+(wbDone?'Completed':'Mark complete')+'</span></button><a class="next-unit-link" href="#unit-'+Math.min(12,Number(id)+1)+'/overview">Next unit →</a></div>';
 renderTab(unit,tab);
}
function renderTab(u,tab){
 const box=$('#unitContent');if(!box)return;
 try{
  if(tab==='overview'){
   box.innerHTML='<div class="content-grid"><article class="panel"><span class="eyebrow">UNIT OVERVIEW</span><h2>'+esc(u.title)+'</h2><p>'+esc(u.theme)+'</p><h3>Lesson topics</h3><ul>'+safeArray(u.videoTopics).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><div class="callout">Explore grammar, vocabulary, useful expressions and guided practice for this unit.</div></article>'+scheduleHTML(u.studentBookSchedule,'Student’s Book · lesson route')+'</div><section class="section-block"><div class="section-heading"><div><span class="eyebrow">LANGUAGE PREVIEW</span><h2>Grammar focus</h2></div></div><div class="grammar-grid">'+safeArray(u.grammar).map(grammarHTML).join('')+'</div></section><section class="section-block"><div class="section-heading"><div><span class="eyebrow">QUICK CHECK</span><h2>Student’s Book practice</h2></div></div><article class="panel">'+practiceHTML(safeArray(u.practice?.studentBook).slice(0,3),'sb')+'</article></section>';
  }else if(tab==='student'||tab==='workbook'){
   const isSB=tab==='student',kind=isSB?'sb':'wb',qs=isSB?u.practice.studentBook:u.practice.workbook;
   box.innerHTML='<section class="section-block"><div class="section-heading"><div><span class="eyebrow">'+(isSB?'STUDENT’S BOOK':'WORKBOOK')+' · UNIT '+u.id+'</span><h2>'+(isSB?'Language input & guided study':'Practice & consolidation')+'</h2><p>'+esc(u.theme)+'</p></div></div></section><section class="section-block"><div class="section-heading"><div><h2>Grammar Lab</h2><p>Portuguese explanations, forms, examples and common-error corrections.</p></div></div><div class="grammar-grid">'+safeArray(u.grammar).map(grammarHTML).join('')+'</div></section><section class="section-block"><div class="section-heading"><div><h2>Vocabulary builder</h2><p>English words with Portuguese meanings and examples.</p></div></div><article class="panel"><div class="vocab-list">'+safeArray(u.vocabulary).map(vocabHTML).join('')+'</div></article></section><section class="section-block"><div class="section-heading"><div><h2>Useful English chunks</h2><p>Expressions, use cases and examples.</p></div></div><article class="panel"><div class="chunk-list">'+safeArray(u.chunks).map(chunksHTML).join('')+'</div></article></section><section class="section-block"><div class="section-heading"><div><h2>'+ (isSB?'Student’s Book':'Workbook')+' activities</h2><p>'+qs.length+' practice questions · automatic feedback.</p></div></div><article class="panel">'+practiceHTML(qs,kind)+'</article></section>'+scheduleHTML(isSB?u.studentBookSchedule:u.workbookSchedule,isSB?'Student’s Book lesson route':'Workbook lesson route');
  }else if(tab==='conversation'){
   box.innerHTML='<section class="panel"><span class="eyebrow">SPEAKING STUDIO · UNIT '+u.id+'</span><h2>Conversation Lab</h2><p>'+esc(u.theme)+'</p><p class="muted">Warm-up → develop your answer → give an example → ask a follow-up question.</p></section><div class="conversation-grid">'+safeArray(u.conversation).map((c,i)=>'<article class="panel conversation-card"><span class="eyebrow">SPEAKING TASK 0'+(i+1)+'</span><h3>'+esc(c.title)+'</h3><p>'+esc(c.prompt)+'</p><button class="secondary-btn" data-copy-prompt="'+i+'">Copy prompt</button></article>').join('')+'</div><article class="panel conversation-routine"><b>Fluency routine</b><p>Plan for 30 seconds. Speak for 60–90 seconds. Add one example and ask a follow-up question.</p></article>';
  }else if(tab==='media'){
   const videos=safeArray(media?.video).filter(v=>safeArray(v.units).map(Number).includes(Number(u.id)));
   const audio=safeArray(media?.audio).filter(a=>Number(a.unit)===Number(u.id));
   const videoHTML=videos.map(v=>'<article class="panel video-card"><div class="video-card-body"><h3>'+esc(v.title)+'</h3><p class="muted small">'+esc(v.kind||'Course video')+' · '+(v.durationSeconds?Math.round(v.durationSeconds/60)+' min':'')+'</p><p class="media-status">O arquivo de vídeo não está hospedado neste repositório. Use a playlist do curso para assistir.</p><a class="text-link" href="https://www.youtube.com/playlist?list=PLQxoluJ46Zz2JxOQUa0oLkCi4tZb9nisC" target="_blank" rel="noopener noreferrer">Abrir playlist do curso ↗</a></div></article>').join('');
   const audioHTML=audio.map(a=>'<details class="media-entry"><summary><span class="track-number">'+esc(a.trackLabel)+'</span><span><b>'+esc(a.section||a.unitTitle)+'</b><small>'+esc(a.focus)+' · '+esc(a.book)+'</small></span><span class="muted">＋</span></summary><div class="media-entry-body"><p class="media-status">Áudio não hospedado: '+esc(a.filename)+'</p><audio controls preload="none" src="'+esc(a.path)+'"></audio><div class="listening-prompts">'+safeArray(a.questions).map(q=>'<div class="prompt-row"><b>'+esc(q.stage)+'</b><p>'+esc(q.prompt)+'</p></div>').join('')+'</div></div></details>').join('');
   box.innerHTML='<section class="section-block"><div class="section-heading"><div><span class="eyebrow">VIDEO CLASSROOM</span><h2>Videos for Unit '+u.id+'</h2><p>Vídeos relacionados a esta unidade.</p></div></div><div class="video-grid">'+(videoHTML||'<article class="panel empty-state">Nenhum vídeo listado para esta unidade.</article>')+'</div></section><section class="section-block"><div class="section-heading"><div><span class="eyebrow">LISTENING PRACTICE</span><h2>Audio guide</h2><p>'+audio.length+' faixas catalogadas com tarefas de escuta.</p></div></div>'+(audioHTML||'<article class="panel empty-state">Nenhuma faixa listada.</article>')+'</section>';
  }else if(tab==='notes'){
   const notes=read(NOTE,{});box.innerHTML='<article class="panel"><span class="eyebrow">PERSONAL STUDY JOURNAL</span><h2>My Notes · Unit '+u.id+'</h2><p class="muted">Anotações salvas somente neste navegador.</p><textarea class="notes-area" id="unitNotes" placeholder="New vocabulary, questions, mistakes to review...">'+esc(notes[u.id]||'')+'</textarea><button class="action-btn" data-save-notes>Save notes</button></article>';
  }else{box.innerHTML='<article class="panel empty-state">Esta seção ainda não está disponível.</article>'}
 }catch(error){console.error('Section render failed:',tab,error);box.innerHTML='<article class="panel empty-state">Não foi possível montar esta seção. Atualize a página e tente novamente.</article>'}
}
function gradeQuiz(kind){
 const u=course.units.find(x=>Number(x.id)===activeUnitId);if(!u)return;
 const qs=kind==='sb'?u.practice.studentBook:u.practice.workbook;let score=0;
 qs.forEach((q,i)=>{
  const node=$('[data-q="'+kind+'-'+i+'"]',main);if(!node)return;let ok=false;
  if(q.type==='mc'){const chosen=$('input:checked',node);ok=!!chosen&&q.options[Number(chosen.value)]===q.answer}
  else{const value=$('input',node)?.value.trim().toLowerCase()||'';ok=String(q.answer).split('|').some(x=>x.trim().toLowerCase()===value)&&!!value}
  if(ok)score++;const fb=$('.feedback',node);fb.className='feedback '+(ok?'good':'bad');fb.textContent=(ok?'Correct. ':'Try again. ')+q.explanation;
 });
 const result=$('#result-'+kind);if(result)result.textContent='Score: '+score+'/'+qs.length;toast('Resultado: '+score+'/'+qs.length);
}
function renderLibrary(){main.innerHTML='<div class="lesson-head"><div><div class="eyebrow">RESOURCE CENTER</div><h1>Video Library</h1><p>Playlist de vídeos do curso.</p></div></div><article class="panel"><h2>All course videos</h2><div class="youtube-playlist-frame"><iframe src="https://www.youtube-nocookie.com/embed/videoseries?list=PLQxoluJ46Zz2JxOQUa0oLkCi4tZb9nisC" title="American English File 1 video playlist" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div><a class="text-link" href="https://www.youtube.com/playlist?list=PLQxoluJ46Zz2JxOQUa0oLkCi4tZb9nisC" target="_blank" rel="noopener noreferrer">Abrir playlist no YouTube ↗</a></article>'}
function renderProgress(){
 const p=progress(),done=Object.values(p).filter(Boolean).length;
 main.innerHTML='<div class="lesson-head"><div><div class="eyebrow">YOUR LEARNING JOURNEY</div><h1>Meu progresso</h1><p>Marque cada parte como concluída ao terminar.</p></div></div><article class="panel"><h2>Course completion</h2><div class="progress-track"><div class="progress-fill" style="width:'+Math.round(done/24*100)+'%"></div></div><p>'+done+' / 24 aulas concluídas</p>'+course.units.map(u=>'<div class="media-row"><b>Unit '+u.id+' · '+esc(u.title)+'</b><span>'+(p[u.id+'-sb']?'✓ SB':'○ SB')+' &nbsp; '+(p[u.id+'-wb']?'✓ WB':'○ WB')+'</span></div>').join('')+'<button class="secondary-btn" data-reset-progress>Reset progress</button><button class="secondary-btn" data-export-progress>Export progress</button></article>';
}
function route(){
 if(!course)return;
 const hash=location.hash||'#home';
 const unitMatch=hash.match(/^#unit-(\d+)(?:\/([a-z-]+))?$/i);
 if(unitMatch)renderUnit(Number(unitMatch[1]),unitMatch[2]||'overview');
 else if(hash==='#library')renderLibrary();
 else if(hash==='#progress')renderProgress();
 else{main.innerHTML=HOME_HTML;renderHome()}
 $$('.nav-link').forEach(a=>a.classList.toggle('active',a.dataset.route===(hash==='#library'?'library':hash==='#progress'?'progress':'home')));
 $$('.unit-nav-link').forEach(a=>a.classList.toggle('active',a.getAttribute('href')===hash));
 $('#sidebar')?.classList.remove('open');
}
async function init(){
 try{
  const [courseResponse,mediaResponse]=await Promise.all([fetch('./data/units.json'),fetch('./data/media.json')]);
  if(!courseResponse.ok||!mediaResponse.ok)throw new Error('Course data could not be loaded');
  [course,media]=await Promise.all([courseResponse.json(),mediaResponse.json()]);
  if(!Array.isArray(course.units)||course.units.length!==12)throw new Error('Unexpected course structure');
  renderNav();renderHome();route();
 }catch(error){console.error(error);main.innerHTML='<article class="panel empty-state"><h2>Não foi possível carregar o curso.</h2><p>Verifique a publicação dos arquivos data/units.json e data/media.json no GitHub Pages.</p></article>'}
}
document.addEventListener('click',event=>{
 const target=event.target instanceof Element?event.target:null;if(!target)return;
 const tab=target.closest('[data-tab]');if(tab){event.preventDefault();location.hash='#unit-'+activeUnitId+'/'+tab.dataset.tab;return}
 const complete=target.closest('[data-complete]');if(complete){const p=progress(),key=activeUnitId+'-'+complete.dataset.complete;p[key]=!p[key];save(STORE,p);route();updateProgress();toast('Progresso atualizado');return}
 const grade=target.closest('[data-grade]');if(grade){gradeQuiz(grade.dataset.grade);return}
 const copy=target.closest('[data-copy-prompt]');if(copy){const u=course.units.find(x=>x.id===activeUnitId),prompt=u?.conversation?.[Number(copy.dataset.copyPrompt)]?.prompt;if(prompt)navigator.clipboard?.writeText(prompt).then(()=>toast('Prompt copied')).catch(()=>toast(prompt));return}
 if(target.closest('[data-save-notes]')){const n=read(NOTE,{});n[activeUnitId]=$('#unitNotes')?.value||'';save(NOTE,n);toast('Anotações salvas');return}
 if(target.closest('[data-print]')){window.print();return}
 if(target.closest('[data-reset-progress]')){if(confirm('Reset all course progress on this device?')){save(STORE,{});renderProgress();updateProgress()}return}
 if(target.closest('[data-export-progress]')){const blob=new Blob([JSON.stringify({progress:progress(),notes:read(NOTE,{})},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='aef1-progress.json';a.click();URL.revokeObjectURL(url);return}
});
$('#themeToggle')?.addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
$('#menuToggle')?.addEventListener('click',()=>$('#sidebar')?.classList.toggle('open'));
window.addEventListener('hashchange',route);
setTheme(localStorage.getItem(THEME)||'light');
init();
})();