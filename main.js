/* Enable only after both assets load. An unavailable portrait leaves the mark intact. */
(() => {
  const button = document.querySelector('[data-profile]');
  if (!button) return;
  const [mark, portrait] = button.querySelectorAll('.profile-face');
  const status = button.parentElement.querySelector('[data-profile-status]');
  const images = [...button.querySelectorAll('img')];
  const enable = () => {
    const missingMark = images[0].complete && !images[0].naturalWidth;
    images[0].hidden = missingMark;
    mark.classList.toggle('is-missing', missingMark);
    button.disabled = !images.every(img => img.complete && img.naturalWidth > 0);
    if (button.disabled) {
      button.classList.add('instant');
      button.classList.remove('show-photo');
      mark.removeAttribute('aria-hidden');
      portrait.setAttribute('aria-hidden','true');
      button.setAttribute('aria-label', missingMark ? 'WhiteNoise K' : images[0].alt);
      button.removeAttribute('aria-describedby');
      status.textContent = '';
    } else {
      const back = button.classList.contains('show-photo');
      button.setAttribute('aria-label',(back ? portrait : mark).querySelector('.flip-action').textContent.trim());
      button.setAttribute('aria-describedby',back ? 'profile-back-desc' : 'profile-front-desc');
    }
  };
  for (const img of images) {
    img.addEventListener('load', enable);
    img.addEventListener('error', enable);
  }
  enable();
  button.addEventListener('click', event => {
    button.classList.toggle('instant', event.detail === 0);
    const back = button.classList.toggle('show-photo');
    const visible = back ? portrait : mark;
    const hidden = back ? mark : portrait;
    hidden.setAttribute('aria-hidden','true');
    visible.removeAttribute('aria-hidden');
    button.setAttribute('aria-label',visible.querySelector('.flip-action').textContent.trim());
    button.setAttribute('aria-describedby',back ? 'profile-back-desc' : 'profile-front-desc');
    status.textContent = back ? status.dataset.back : status.dataset.front;
  });
})();


(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const STR = {
    en: { open: 'Open menu', close: 'Close menu' },
    ja: { open: 'メニューを開く', close: 'メニューを閉じる' },
    ko: { open: '메뉴 열기', close: '메뉴 닫기' }
  };
  const T = STR[root.lang.slice(0, 2)] || STR.ko;

  /* navigation */
  const nav = document.querySelector('[data-nav]');
  const onScroll = () => nav.classList.toggle('is-solid', scrollY > 24);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  const btn = document.querySelector('.menu-btn');
  const menu = document.getElementById('mmenu');
  const isOpen = () => menu.classList.contains('is-open');
  const setMenu = (open, { restoreFocus = true } = {}) => {
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('.menu-label').textContent = open ? T.close : T.open;
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) menu.querySelector('.mmenu-close').focus({ preventScroll: true });
    else if (restoreFocus) btn.focus({ preventScroll: true });
  };
  btn.addEventListener('click', () => setMenu(!isOpen()));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) setMenu(false);
    else if (e.target.closest('a')) setMenu(false, { restoreFocus: false });
  });
  addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { setMenu(false); return; }
    if (e.key === 'Tab') {
      const f = [...menu.querySelectorAll('.mmenu-panel a, .mmenu-panel button')];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  matchMedia('(min-width: 1041px)').addEventListener('change', (e) => { if (e.matches && isOpen()) setMenu(false, { restoreFocus: false }); });

  /* ---------- path progress (scroll moment inside its own section) ---------- */
  const path = document.querySelector('[data-path]');
  const fill = path && path.querySelector('.track-fill');
  if (fill) {
    if (reduce) fill.style.setProperty('--p', 1);
    else {
      const upd = () => {
        const r = path.getBoundingClientRect();
        const vh = innerHeight;
        const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height * 0.75)));
        fill.style.setProperty('--p', p.toFixed(3));
      };
      upd();
      addEventListener('scroll', upd, { passive: true });
      addEventListener('resize', upd);
    }
  }

  /* ---------- rows at the reading line: rules underline, pipe bar (scroll), or under the pointer ---------- */
  const readingLine = (rows, keep = false) => {
    if (!rows.length) return;
    let current = null, ticking = false;
    const setOn = (li) => {
      if (li === current) return;
      if (current) current.classList.remove('is-on');
      current = li;
      if (li) li.classList.add('is-on');
    };
    const pick = () => {
      ticking = false;
      const vh = innerHeight, line = vh * 0.55;
      let best = null, bestD = Infinity;
      for (const li of rows) {
        if (li.hidden) continue;
        const r = li.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) continue;
        const d = Math.abs(r.top + r.height / 2 - line);
        if (d < bestD) { bestD = d; best = li; }
      }
      const hit = best && bestD < vh * 0.3 ? best : null;
      if (hit || !keep) setOn(hit);
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(pick); } }, { passive: true });
    addEventListener('resize', pick);
    rows.forEach((li) => li.addEventListener('pointerenter', () => setOn(li)));
    if (keep) setOn(rows[0]);
    pick();
  };
  readingLine([...document.querySelectorAll('.rules li, .aitl li')]);
  readingLine([...document.querySelectorAll('.pipe-list li')], true); // always one bar: starts on 01, stays on the last row it reached

  /* ---------- scroll stand-in for hover: mail and links light up near the middle ---------- */
  const bandEls = [...document.querySelectorAll('main .mail, main .link')];
  if (bandEls.length) {
    let bandTick = false;
    const band = () => {
      bandTick = false;
      const vh = innerHeight;
      for (const el of bandEls) {
        const r = el.getBoundingClientRect();
        const c = r.top + r.height / 2;
        el.classList.toggle('is-on', c > vh * 0.3 && c < vh * 0.7);
      }
    };
    addEventListener('scroll', () => { if (!bandTick) { bandTick = true; requestAnimationFrame(band); } }, { passive: true });
    addEventListener('resize', () => { if (scrollY > 0) band(); });
  }

})();


/* Current section, year selector and email copy */

(() => {
 const d=document, lang=d.documentElement.lang;
 const size=d.querySelectorAll('.aitl li').length;
 const dict={ko:['전체 '+size+'건','연도별 연구','건','주소를 복사했어요','선택된 주소를 복사해 주세요','메뉴'],en:['All '+size,'Research by year',' projects','Address copied','Copy the selected email address','Menu'],ja:['全'+size+'件','年別の研究','件','コピーしました','選択したアドレスをコピーしてください','メニュー']}[lang];

 const nav=[...d.querySelectorAll('.nav-links a,.mmenu-nav a,.nav-cta,.mmenu-foot a[href="#contact"]')], sections=[...d.querySelectorAll('main > section[id]')];
 const locales=[...d.querySelectorAll('.lang a[hreflang]')].map(a=>[a,a.getAttribute('href').split('#')[0]]);
 function syncLocales(id){for(const [a,url] of locales)a.setAttribute('href',url+id)}
 function reveal(){const target=d.getElementById(location.hash.slice(1));if(target?.matches('details')){target.open=true;requestAnimationFrame(()=>target.scrollIntoView({block:'start',behavior:'instant'}))}}
 addEventListener('hashchange',reveal);d.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash)reveal()});
 let at=null,awaiting=false;
 function point(){awaiting=false;let now='';for(const s of sections){if(s.getBoundingClientRect().top<=innerHeight*.32)now='#'+s.id}if(scrollY+innerHeight>=d.documentElement.scrollHeight-3)now='#contact'; const openPanel=[...d.querySelectorAll('details[open]')].find(el=>{const r=el.getBoundingClientRect();return r.top<innerHeight*.6&&r.bottom>innerHeight*.3});const year=d.getElementById('studies');syncLocales(openPanel?'#'+openPanel.id:now==='#ai'&&year.getBoundingClientRect().top<innerHeight*.4?'#studies':now);if(now===at)return;at=now;for(const el of nav){if(el.getAttribute('href')===now)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')}}
 function align(){if(!awaiting){awaiting=true;requestAnimationFrame(point)}}addEventListener('scroll',align,{passive:true});addEventListener('resize',align);point();
 const box=d.querySelector('.aitl'),entries=[...box.querySelectorAll('li')],yearOf=el=>el.querySelector('.y').textContent.trim(),years=[...new Set(entries.map(yearOf))];
 const strip=d.createElement('div');strip.className='axis';strip.setAttribute('role','radiogroup');strip.setAttribute('aria-label',dict[1]);
 const ticker=d.createElement('div');ticker.className='year-focus';ticker.setAttribute('aria-hidden','true');
 const notice=d.createElement('span');notice.className='screen-only';notice.setAttribute('aria-live','polite');notice.setAttribute('aria-atomic','true');
 const ticks=years.concat('*').map((year,i)=>{const b=d.createElement('button');b.type='button';b.textContent=year==='*'?dict[0]:year;b.setAttribute('role','radio');b.dataset.y=year;b.setAttribute('aria-controls','filtered-studies');b.addEventListener('click',()=>choose(i,false));strip.append(b);return b});
 box.id='filtered-studies';box.before(strip,notice);box.prepend(ticker);
 function choose(i,focus){const key=ticks[i].dataset.y,all=key==='*';let count=0;for(const item of entries){item.hidden=!(all||yearOf(item)===key);if(!item.hidden)count++}
   ticks.forEach((e,z)=>{e.setAttribute('aria-checked',String(i===z));e.tabIndex=i===z?0:-1});box.classList.toggle('focused',!all);ticker.textContent=all?'':key;notice.textContent=(all?dict[0]:key+', '+count+(lang==='en'&&count===1?' project':dict[2]));if(focus)ticks[i].focus({preventScroll:true});align()}
 strip.addEventListener('keydown',e=>{const i=ticks.indexOf(e.target);if(i===-1)return;let j=({ArrowLeft:i-1,ArrowRight:i+1,ArrowUp:i-1,ArrowDown:i+1,Home:0,End:ticks.length-1})[e.key];if(j===undefined)return;e.preventDefault();choose((j+ticks.length)%ticks.length,true)});
 if (years.length) choose(years.length-1,false);d.addEventListener('toggle',align,true);reveal();
 const copy=d.querySelector('[data-copy]'),mail=d.querySelector('.mail');const result=d.createElement('p');result.className='copy-result';result.setAttribute('role','status');copy.after(result);let timer;
 copy.addEventListener('click',async()=>{clearTimeout(timer);try{await navigator.clipboard.writeText(copy.dataset.copy);result.textContent=dict[3]}catch{let range=d.createRange();range.selectNodeContents(mail);let selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);result.textContent=dict[4]}timer=setTimeout(()=>{result.textContent=''},4400)});
})();

/* Light passing through the two particle fields of the WhiteNoise K mark */

(() => {
 const canvas=document.querySelector('[data-lidar]'); if(!canvas) return;
 const ctx=canvas.getContext('2d',{alpha:true}); if(!ctx || !document.querySelector('.motion'))return;
 const zone=canvas.closest('.hero'),button=zone.querySelector('.motion');
 button.hidden=false;
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const labels={ko:['빛 움직임 멈추기','빛 움직임 재생'],ja:['光の動きを停止','光の動きを再生'],en:['Pause light animation','Play light animation']}[document.documentElement.lang];
 const sheets=[document.createElement('canvas'),document.createElement('canvas')];
 let w,h,d,r,px,py,side,compact,view=true,playing=!reduced.matches,frame=0,last=0,t=0,cx=0,cy=0,tx=0,ty=0,seed=319,particles=[];
 const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 const normal=()=>rnd()+rnd()+rnd()-1.5;
 const exp=Math.exp,sin=Math.sin,cos=Math.cos;
 const dot=(g,x,y,k)=>g.fillRect(x-k*.5,y-k*.5,k,k);
 const glow=(g,x,y,rgb,rad,alpha)=>{const m=g.createRadialGradient(x,y,0,x,y,rad);for(const [at,a] of [[0,1],[.14,.68],[.45,.24],[1,0]])m.addColorStop(at,'rgba('+rgb+','+a*alpha+')');g.fillStyle=m;g.fillRect(x-rad,y-rad,rad*2,rad*2)};
 function prepare(layer){
   const image=sheets[layer],g=image.getContext('2d');image.width=Math.ceil(w*d); image.height=Math.ceil(h*d);g.setTransform(d,0,0,d,0,0);
   g.globalCompositeOperation='lighter';g.translate(px,py);g.scale(r,r);
   const fine=layer===0;
   if(fine){glow(g,34,13,'140,152,174',275,.075); glow(g,0,0,'255,84,30',176,.16);}
   const count=fine? (compact?21200:46500):(compact?5400:12700);
   for(let j=0;j<count;j++){
     let u=-450+rnd()*960, v=normal()*1.22;
     if(!fine) v*=1.36;
     let x=u+v*28;
     const depth=sin(u*.008-1.18+v*.76), f=exp(-(((u-136)/190)**2));
     let y= -49*sin(u*.011+v*1.65) + 24*sin(u*.021-v*.6)-u*.039 + v*(55+47*sin(u*.011+.32)) - (84+35*v)*f + 45 + 32*sin(u*.007+v*2.4);
     if(!fine) y=-y*.75+39*sin(u*.012+v*.18)+3+v*35;
     const width=fine?2.2+6*Math.abs(v):7+22*rnd();
     x+=normal()*width; y+=normal()*width;
     const edge=Math.min(1,Math.max(0,(x+452)/285)),fade=Math.min(1,edge*edge)*Math.min(1,(510-x)/110);
     const distance=Math.abs(y+.804*x), warmth=exp(-distance/56)*exp(-Math.abs(x)/150);
     const intensity=(.06+Math.pow(rnd(),2.4)*.71)*fade*(fine?.95:.59)*(.74+.26*depth);
     const size=(fine?.58:.72)+Math.pow(rnd(),4)*(fine?1.18:1.45);
     if(intensity<.01)continue;
     g.globalAlpha=Math.min(1,intensity*(1+warmth*.8));
     g.fillStyle=warmth>rnd()*.8?(rnd()>.4?'#ff7945':'#ffb286'):(rnd()>.66?'#fffefa':'#b8c7d9');dot(g,x,y,size);
   }
   if(fine){
    for(let a=0;a<43;a++){
      const u=(a-21)/21;
      for(let x=-385;x<485;x+=1.85+1.5*rnd()){
        const y=-86*sin(x*.0108+.16+u*1.2) +39*sin(x*.015+.3*u) +u*68 + u*47*sin(x*.014)-x*.05+10+normal()*(1+Math.abs(u)*4);
        let amp=Math.max(0,Math.min(1,(x+385)/220))*(1-Math.abs(u)*.7);
        g.fillStyle=Math.abs(y+x*.804)<48?'#ff9064':'#e0e6ec';g.globalAlpha=amp*(.1+.48*rnd());dot(g,x,y,.6+rnd()*.66);
      }
    }
   }
 }
 function fit(){
  const b=canvas.getBoundingClientRect();w=b.width;h=b.height;if(!w||!h)return;compact=innerWidth<=840;d=Math.min(2,window.devicePixelRatio||1);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);
  side=Math.min(1560,w); r=compact?Math.min(w/548,h/340):Math.min(side/1270,h/670);px=compact?w*.57:w*.5+side*.265;py=compact?h*.54:h*.493;
  seed=83;prepare(0);prepare(1);
  particles=Array.from({length:compact?210:520},()=>({x:normal()*370,y:normal()*227,z:rnd(),s:rnd(),p:rnd()*6.28}));
  paint();
 }
 function paint(){
   if(!w||!h||!sheets.every(s=>s.width&&s.height))return;const g=ctx;g.globalAlpha=1;g.clearRect(0,0,w,h);g.globalCompositeOperation='lighter';
   const drift=sin(t*.37)*9+cx*10,rise=cos(t*.43)*7+cy*14;
   g.drawImage(sheets[0],drift*r,rise*r,w,h);g.drawImage(sheets[1],-1.3*drift*r,-rise*.9*r,w,h);
   g.save();g.translate(px,py);g.scale(r,r);
   const x0=sin(t*.27)*12+cx*72,y0=-.804*x0+cy*28+sin(t*.43)*8;
   for (const p of particles){const x=p.x+19*sin(t*.26+p.p)+cx*p.z*18,y=p.y+12*cos(t*.31+p.p)+cy*p.z*13;
     const dist=Math.abs(y-y0+(x-x0)*.804),q=exp(-dist*.05);g.fillStyle=q>.25?'#ff995e':'#e8ebe9';g.globalAlpha=(.2+.55*p.s)*Math.min(1,Math.max(0,(x+405)/240))*(.72+.28*sin(t+p.p));dot(g,x,y,.9+p.z*p.z*2.0+q*2.2);}
   g.globalAlpha=1;g.translate(x0,y0);g.rotate(-.677+sin(t*.28)*.018+cy*.022);const pulse=1+.08*sin(t*1.9);
   for(const [width,alpha,col] of [[92,.034,'255,83,28'],[27,.095,'255,88,42'],[8,.23,'255,73,23'],[3,.69,'255,65,19'],[1.2,1,'255,168,110']]){
    const a=g.createLinearGradient(-375,0,440,0);for(const [at,k] of [[0,0],[.15,.28],[.35,.94],[.46,1],[.6,.98],[.78,.57],[1,0]])a.addColorStop(at,'rgba('+col+','+alpha*k+')');
    g.fillStyle=a;g.fillRect(-375,-width/2,815,width);
   }
   const out=((t*.22+.17)%1)*650-320;
   const trace=g.createLinearGradient(out-68,0,out+3,0);trace.addColorStop(0,'rgba(255,160,110,0)');trace.addColorStop(.98,'rgba(255,225,202,.85)');trace.addColorStop(1,'rgba(255,200,140,0)');g.fillStyle=trace;g.fillRect(out-68,-.85,71,1.7);
   glow(g,0,0,'255,63,15',102*pulse,.31);glow(g,0,0,'255,104,36',49*pulse,.75);glow(g,0,0,'255,150,96',20*pulse,.95);glow(g,0,0,'255,240,222',9,1);
   g.fillStyle='#fff';g.beginPath();g.arc(0,0,4.3*pulse,0,6.29);g.fill();g.restore();g.globalCompositeOperation='source-over';
 }
 function loop(now){frame=0;if(!playing||document.hidden||!view)return; if(!last||now-last>31){t+=Math.min(.065,(now-last)*.001);last=now;cx+=(tx-cx)*.085;cy+=(ty-cy)*.085;paint()} frame=requestAnimationFrame(loop)}
 function sync(){cancelAnimationFrame(frame);last=0;button.setAttribute('aria-label',labels[playing?0:1]);button.title=labels[playing?0:1];button.classList.toggle('stopped',!playing);if(playing&&view&&!document.hidden)frame=requestAnimationFrame(loop)}
 button.addEventListener('click',()=>{playing=!playing;sync()});reduced.addEventListener('change',()=>{playing=!reduced.matches;sync()});
 if(matchMedia('(hover:hover) and (pointer:fine)').matches){zone.addEventListener('pointermove',e=>{if(!playing)return;tx=Math.max(-1,Math.min(1,(e.clientX-px)/(w*.33)));ty=Math.max(-1,Math.min(1,(e.clientY-py)/(.5*h)))});zone.addEventListener('pointerleave',()=>{tx=0;ty=0})}
 addEventListener('scroll',()=>{if(!playing||!view)return;const p=Math.min(1,window.scrollY/Math.max(1,h*.85));tx=p*1.2;ty=-p*1.3},{passive:true});document.addEventListener('visibilitychange',sync);new IntersectionObserver(([e])=>{view=e.isIntersecting;sync()}).observe(canvas);
 let wait;const ro=new ResizeObserver(()=>{const b=canvas.getBoundingClientRect();if(!w||!h||Math.abs(w-b.width)>.1||Math.abs(h-b.height)>.1){clearTimeout(wait);wait=setTimeout(fit,85)}});fit();ro.observe(canvas);canvas.classList.add('is-on');sync();
})();