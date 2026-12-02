(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
var root=document.documentElement;

var lang=store.get('masar-lang')==='en'?'en':'ar';
var t=function(k){return I18N[lang][k]||k};
var L=function(o){return o[lang]};
var loc=function(){return lang==='ar'?'ar-EG-u-nu-latn':'en-GB'};
var subj=function(id){return DATA.subjects.filter(function(s){return s.id===id})[0]};
var fmtDate=function(iso){return new Date(iso+'T00:00:00').toLocaleDateString(loc(),{day:'numeric',month:'short',year:'numeric'})};
var num=function(n){return n.toLocaleString(loc())};

/* ============ TRAIN ============ */
function trainSVG(){
  var cars='',i,x,w;
  for(i=0;i<3;i++){
    x=4+i*92;
    cars+='<rect class="t-car" x="'+x+'" y="20" width="84" height="36" rx="6"/>';
    for(w=0;w<4;w++){cars+='<rect class="t-win" x="'+(x+9+w*18)+'" y="28" width="12" height="12" rx="2"/>';}
    cars+='<rect class="t-dark" x="'+(x+84)+'" y="50" width="8" height="4"/>';
    [16,68].forEach(function(o){cars+=wheel(x+o,63,6.5)});
  }
  var loco='<rect class="t-loco" x="280" y="16" width="46" height="40" rx="5"/>'+
    '<rect class="t-win" x="289" y="23" width="20" height="14" rx="2"/>'+
    '<rect class="t-loco" x="324" y="28" width="92" height="28" rx="12"/>'+
    '<rect class="t-loco" x="388" y="13" width="12" height="16" rx="2"/>'+
    '<rect class="t-dark" x="383" y="10" width="22" height="5" rx="2"/>'+
    '<circle class="t-light" cx="414" cy="41" r="4.5"/>'+
    '<path class="t-dark" d="M414 56 L436 66 L414 66 Z"/>';
  [300,330,362,394].forEach(function(cx){loco+=wheel(cx,63,8)});
  var smoke='<g class="smoke"><circle cx="394" cy="8" r="5"/><circle cx="394" cy="8" r="5"/><circle cx="394" cy="8" r="5"/></g>';
  return '<svg class="train" viewBox="0 0 440 74" aria-hidden="true">'+smoke+cars+loco+'</svg>';
}
function wheel(cx,cy,r){
  return '<g class="wheel" transform="translate('+cx+' '+cy+')"><g class="spin"><circle r="'+r+'"/><line x1="'+(-r+2)+'" y1="0" x2="'+(r-2)+'" y2="0"/></g></g>';
}

/* ============ LOADER ============ */
var loader=$('#loader'),ldTrain=$('#ldTrain'),ldBar=$('#ldBar'),ldPct=$('#ldPct');
ldTrain.innerHTML=trainSVG();
$('#wTrain').innerHTML=trainSVG();
function isRtl(){return lang==='ar'}
function runLoader(){
  if(reduce){loader.remove();return}
  var track=ldTrain.parentNode,t0=performance.now(),p=0,loaded=document.readyState==='complete',done=false;
  window.addEventListener('load',function(){loaded=true});
  setTimeout(function(){loaded=true},6000);
  function place(){
    var W=track.clientWidth,w=ldTrain.offsetWidth,pos=Math.max(0,W-w)*(p/100);
    var x=isRtl()?(Math.max(0,W-w)-pos):pos;
    ldTrain.style.transform='translateX('+x+'px) scaleX('+(isRtl()?-1:1)+')';
    ldBar.style.width=p+'%';ldPct.textContent=Math.round(p)+'%';
  }
  function tick(now){
    var el=now-t0,target=(loaded&&el>1500)?100:Math.min(90,el/18);
    p+=(target-p)*0.09;
    if(p>99.4)p=100;
    place();
    if(p>=100&&!done){
      done=true;
      setTimeout(function(){
        var a=loader.animate([{opacity:1},{opacity:0}],{duration:450,easing:'ease'});
        a.onfinish=function(){loader.remove()};
      },250);
      return;
    }
    requestAnimationFrame(tick);
  }
  place();requestAnimationFrame(tick);
}

/* ============ PAGE WIPE ============ */
var wipeEl=$('#wipe'),wTrain=$('#wTrain'),veil=$('.veil',wipeEl);
function wipe(swap){
  return new Promise(function(resolve){
    if(reduce){swap();resolve();return}
    wipeEl.style.visibility='visible';
    var W=window.innerWidth,w=wTrain.offsetWidth,rtl=isRtl();
    var from=rtl?W:-w,to=rtl?-w:W,flip=rtl?-1:1,dur=1050;
    veil.animate([{opacity:0},{opacity:.95,offset:.32},{opacity:.95,offset:.62},{opacity:0}],{duration:dur,easing:'ease-in-out'});
    var a=wTrain.animate([
      {transform:'translateX('+from+'px) scaleX('+flip+')'},
      {transform:'translateX('+to+'px) scaleX('+flip+')'}
    ],{duration:dur,easing:'cubic-bezier(.5,.05,.5,.95)'});
    setTimeout(swap,dur*0.46);
    a.onfinish=function(){wipeEl.style.visibility='hidden';resolve()};
  });
}

/* ============ ROUTER ============ */
var PAGES=['home','materials','videos'];
var current=null,busy=false,pending=null;
function pageFromHash(){var h=location.hash.slice(1);return PAGES.indexOf(h)>-1?h:'home'}
function show(p){
  PAGES.forEach(function(x){$('#p-'+x).hidden=(x!==p)});
  $$('#nav a').forEach(function(a){if(a.dataset.page===p)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  current=p;window.scrollTo(0,0);
}
function go(p){
  if(p===current)return;
  if(busy){pending=p;return}
  busy=true;
  wipe(function(){show(p)}).then(function(){
    busy=false;
    if(pending&&pending!==current){var n=pending;pending=null;go(n)}else pending=null;
  });
}
window.addEventListener('hashchange',function(){go(pageFromHash())});

/* ============ RENDER ============ */
var state={q:'',mSubj:'all',mType:'all',vSubj:'all'};

function chipsHTML(key){
  var h='<button class="chip" type="button" data-v="all" aria-pressed="'+(state[key]==='all')+'">'+t('all')+'</button>';
  DATA.subjects.forEach(function(s){h+='<button class="chip" type="button" data-v="'+s.id+'" aria-pressed="'+(state[key]===s.id)+'">'+esc(L(s))+'</button>'});
  return h;
}
function matRow(m){
  var s=subj(m.subj);
  var act=m.url?'<a class="btn solid sm" href="'+esc(m.url)+'" target="_blank" rel="noopener">'+t('download')+'</a>':'<span class="tag">'+t('sample')+'</span>';
  return '<li class="row"><span class="ftype">'+m.type.toUpperCase()+'</span><div class="rmain"><h3>'+esc(L(m.title))+'</h3><p class="meta">'+esc(L(s))+' · '+t('week')+' '+m.week+' · '+esc(m.size)+' · '+fmtDate(m.date)+'</p></div>'+act+'</li>';
}
function renderHome(){
  $('#stats').innerHTML=
    '<div class="stat"><b>'+num(DATA.materials.length)+'</b><span>'+t('st_files')+'</span></div>'+
    '<div class="stat"><b>'+num(DATA.videos.length)+'</b><span>'+t('st_videos')+'</span></div>'+
    '<div class="stat"><b>'+num(DATA.subjects.length)+'</b><span>'+t('st_courses')+'</span></div>';
  $('#stations').innerHTML=DATA.subjects.map(function(s){
    var c=DATA.materials.filter(function(m){return m.subj===s.id}).length+DATA.videos.filter(function(v){return v.subj===s.id}).length;
    return '<li><button class="station" style="width:100%" type="button" data-subj="'+s.id+'"><b>'+esc(L(s))+'</b><span>'+num(c)+' '+t('items')+'</span></button></li>';
  }).join('');
  var latest=DATA.materials.slice().sort(function(a,b){return a.date<b.date?1:-1}).slice(0,3);
  $('#latestRows').innerHTML=latest.map(matRow).join('');
}
function renderMaterials(){
  $('#matChips').innerHTML=chipsHTML('mSubj');
  var sel=$('#typeSel'),types=[];
  DATA.materials.forEach(function(m){if(types.indexOf(m.type)<0)types.push(m.type)});
  if(state.mType!=='all'&&types.indexOf(state.mType)<0)state.mType='all';
  sel.innerHTML='<option value="all">'+t('all_types')+'</option>'+types.map(function(x){return '<option value="'+x+'">'+x.toUpperCase()+'</option>'}).join('');
  sel.value=state.mType;
  var q=state.q.trim().toLowerCase();
  var list=DATA.materials.filter(function(m){
    if(state.mSubj!=='all'&&m.subj!==state.mSubj)return false;
    if(state.mType!=='all'&&m.type!==state.mType)return false;
    if(q){var hay=(m.title.ar+' '+m.title.en+' '+subj(m.subj).ar+' '+subj(m.subj).en).toLowerCase();if(hay.indexOf(q)<0)return false}
    return true;
  });
  $('#matCount').textContent=num(list.length)+' '+t('results');
  $('#matRows').innerHTML=list.length?list.map(matRow).join(''):'<li class="empty">'+t('empty')+'</li>';
}
function renderVideos(){
  $('#vidChips').innerHTML=chipsHTML('vSubj');
  var list=DATA.videos.filter(function(v){return state.vSubj==='all'||v.subj===state.vSubj});
  $('#vidCount').textContent=num(list.length)+' '+t('results');
  $('#vidGrid').innerHTML=list.length?list.map(function(v){
    var s=subj(v.subj),h=s.hue;
    var act=v.url?'<a class="btn solid sm" href="'+esc(v.url)+'" target="_blank" rel="noopener">'+t('watch')+'</a>':'<span class="tag">'+t('sample')+'</span>';
    return '<li class="vcard"><div class="thumb" style="background:linear-gradient(135deg,hsl('+h+' 62% 30%),hsl('+(h+45)+' 70% 16%))"><span class="play"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span><span class="dur">'+esc(v.dur)+'</span></div><div class="vbody"><h3>'+esc(L(v.title))+'</h3><div class="vfoot"><span class="meta">'+esc(L(s))+'</span>'+act+'</div></div></li>';
  }).join(''):'<li class="empty">'+t('empty')+'</li>';
}
function renderAll(){renderHome();renderMaterials();renderVideos()}

/* ============ LANGUAGE + THEME ============ */
function applyLang(){
  root.lang=lang;root.dir=lang==='ar'?'rtl':'ltr';
  $$('[data-i18n]').forEach(function(el){el.textContent=t(el.dataset.i18n)});
  $$('[data-i18n-ph]').forEach(function(el){el.placeholder=t(el.dataset.i18nPh)});
  $$('[data-i18n-aria]').forEach(function(el){el.setAttribute('aria-label',t(el.dataset.i18nAria))});
  var b=$('#langBtn');b.textContent=t('lang_btn');b.title=t('lang_title');b.setAttribute('aria-label',t('lang_title'));
  renderAll();
}
$('#langBtn').addEventListener('click',function(){
  lang=lang==='ar'?'en':'ar';store.set('masar-lang',lang);applyLang();
});
function isDark(){
  var th=root.getAttribute('data-theme');
  if(th)return th==='dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}
var savedTheme=store.get('masar-theme');
if(savedTheme==='light'||savedTheme==='dark')root.setAttribute('data-theme',savedTheme);
$('#themeBtn').addEventListener('click',function(){
  var n=isDark()?'light':'dark';root.setAttribute('data-theme',n);store.set('masar-theme',n);readCols();
});
if(window.matchMedia)window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',function(){readCols()});

/* ============ EVENTS ============ */
$('#q').addEventListener('input',function(e){state.q=e.target.value;renderMaterials()});
$('#typeSel').addEventListener('change',function(e){state.mType=e.target.value;renderMaterials()});
$('#matChips').addEventListener('click',function(e){var b=e.target.closest('.chip');if(!b)return;state.mSubj=b.dataset.v;renderMaterials()});
$('#vidChips').addEventListener('click',function(e){var b=e.target.closest('.chip');if(!b)return;state.vSubj=b.dataset.v;renderVideos()});
$('#stations').addEventListener('click',function(e){
  var b=e.target.closest('.station');if(!b)return;
  state.mSubj=b.dataset.subj;renderMaterials();
  if(location.hash!=='#materials')location.hash='materials';
});

/* ============ NETWORK BACKGROUND ============ */
var cv=$('#bg'),cx=cv.getContext('2d'),W=0,H=0,nodes=[],col={a:[53,224,196],b:[108,146,255]},ptr={x:-999,y:-999},running=true;
function hex2rgb(h){
  h=(h||'').trim();
  if(h.charAt(0)==='#'){
    if(h.length===4)h='#'+h.slice(1).split('').map(function(c){return c+c}).join('');
    var n=parseInt(h.slice(1),16);return [(n>>16)&255,(n>>8)&255,n&255];
  }
  var m=h.match(/\d+/g);return m?m.slice(0,3).map(Number):[53,224,196];
}
function readCols(){
  var cs=getComputedStyle(root);
  col.a=hex2rgb(cs.getPropertyValue('--accent'));col.b=hex2rgb(cs.getPropertyValue('--blue'));
  if(reduce)draw(0);
}
function sizeCanvas(){
  var d=Math.min(window.devicePixelRatio||1,2);
  W=window.innerWidth;H=window.innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);
  var n=Math.min(95,Math.round(W*H/14000));
  nodes=[];
  for(var i=0;i<n;i++)nodes.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.34,vy:(Math.random()-.5)*.34,r:Math.random()*1.3+.8,c:Math.random()<.3?1:0,ph:Math.random()*6.28});
  if(reduce)draw(0);
}
function rgba(c,a){return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')'}
function draw(ts){
  cx.clearRect(0,0,W,H);
  var i,j,a,b,dx,dy,d,D=135;
  for(i=0;i<nodes.length;i++){
    a=nodes[i];
    if(!reduce){a.x+=a.vx;a.y+=a.vy;if(a.x<0||a.x>W)a.vx*=-1;if(a.y<0||a.y>H)a.vy*=-1}
    for(j=i+1;j<nodes.length;j++){
      b=nodes[j];dx=a.x-b.x;dy=a.y-b.y;d=Math.sqrt(dx*dx+dy*dy);
      if(d<D){cx.strokeStyle=rgba(col.a,(1-d/D)*.32);cx.lineWidth=1;cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}
    }
    dx=a.x-ptr.x;dy=a.y-ptr.y;d=Math.sqrt(dx*dx+dy*dy);
    if(d<170){cx.strokeStyle=rgba(col.b,(1-d/170)*.55);cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(ptr.x,ptr.y);cx.stroke()}
    var pulse=1+Math.sin(ts/700+a.ph)*.35;
    cx.fillStyle=rgba(a.c?col.b:col.a,.85);cx.beginPath();cx.arc(a.x,a.y,a.r*pulse,0,6.283);cx.fill();
  }
}
function loop(ts){if(running)draw(ts);requestAnimationFrame(loop)}
window.addEventListener('resize',sizeCanvas);
window.addEventListener('pointermove',function(e){ptr.x=e.clientX;ptr.y=e.clientY});
window.addEventListener('pointerleave',function(){ptr.x=ptr.y=-999});
document.addEventListener('visibilitychange',function(){running=!document.hidden});

/* ============ START ============ */
applyLang();
show(pageFromHash());
sizeCanvas();readCols();
if(!reduce)requestAnimationFrame(loop);
runLoader();
})();
