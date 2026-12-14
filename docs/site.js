const $=id=>document.getElementById(id);
let toastTimer;
function notify(message) {
  const toast=$('toast');
  (document.querySelector('dialog[open]') || document.body).append(toast);
  toast.textContent=message;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.textContent='',2500);
}
function dots(palette) {
  return palette.colors.map(c=>'<i style="background:'+c.hex+'" title="'+c.hex+'"></i>').join('');
}
function button(label, action) {
  const el=document.createElement('button');
  el.textContent=label;
  el.onclick=action;
  return el;
}
async function build() {
  const db=await StillHours.catalog();
  const palettes=new Map(db.palettes.map(p=>[p.id,p]));
  const backgrounds=db.palettes.flatMap(p=>db.scenes.map(scene=>({
    ...scene,id:p.id,file:'images/'+p.id+'-'+scene.id+'.webp'
  })));
  const items=[...backgrounds,...db.studies];
  const files=new Map(items.map(w=>[w.file,w]));
  const compared=new Set();
  function syncComparison() {
    for (const link of document.querySelectorAll('[data-comparison]')) link.href=Comparison.link(compared);
    for (const badge of document.querySelectorAll('[data-count]')) badge.textContent=compared.size || '';
    for (const control of document.querySelectorAll('[data-compare-file]')) {
      const checked=compared.has(control.dataset.compareFile);
      control.setAttribute('aria-pressed',checked);
      control.textContent=checked?'✓ Selected':'Compare';
    }
    $('tray').hidden=!compared.size;
  }
  function restoreComparison() {
    compared.clear();
    for(const path of Comparison.read()) if(files.has(path)) compared.add(path);
    syncComparison();
  }
  function compareFile(file) {
    if (compared.has(file)) compared.delete(file);
    else compared.add(file);
    Comparison.save(compared);
    syncComparison();
  }
  window.addEventListener('pageshow',restoreComparison);
  window.addEventListener('storage',restoreComparison);
  restoreComparison();
  const featured=[6,2,4,11,8,13].map(i=>db.studies[i]);
  let active=featured[0],preview,selected,group='All',visible=24;
  const settings={files:[],interval:8000,veil:15};
  try{Object.assign(settings,JSON.parse(localStorage.getItem('still-hours-v1')||'{}'))}catch{}
  const queue=new Set(settings.files.filter(file=>files.has(file)));
  function save() {
    settings.files=[...queue];
    try{localStorage.setItem('still-hours-v1',JSON.stringify(settings))}catch{}
    $('num').textContent=queue.size;
    document.querySelectorAll('[data-queue]').forEach(el=>{
      const present=queue.has(el.dataset.queue);
      el.setAttribute('aria-pressed',present);
      el.textContent=present?'✓':'+';
      el.setAttribute('aria-label',(present?'Remove from':'Add to')+' rotation · '+files.get(el.dataset.queue).title);
    });
    if (selected) $('toggle').textContent=queue.has(selected.file)?'Remove from rotation':'Add to rotation';
  }
  function toggle(file) {
    if (queue.has(file)) queue.delete(file);
    else queue.add(file);
    save();
  }
  const hero=StillHours.mount($('hero'),{
    files:featured.map(w=>w.file),interval:16000,fade:2100,position:'50% 79%',veil:.42,
    onChange(i){
      active=featured[i];
      $('heroTitle').textContent=active.title+'  ·  '+active.id;
      $('heroColors').innerHTML=dots(palettes.get(active.id));
    }
  });
  $('prev').onclick=hero.previous;
  $('next').onclick=hero.next;
  let paused=false;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function syncMotion(){$('pause').hidden=motion.matches}
  syncMotion();motion.addEventListener('change',syncMotion);
  $('pause').onclick=()=>{
    paused=!paused;
    if(paused)hero.pause();else hero.resume();
    $('pause').textContent=paused?'▷':'Ⅱ';
    $('pause').setAttribute('aria-label',paused?'Play backgrounds':'Pause backgrounds');
  };
  $('inspectHero').onclick=()=>detail(active);
  function detail(w) {
    selected=w;
    $('large').src=StillHours.asset(w.file);
    $('large').alt=w.title+' in palette '+w.id;
    $('title').textContent=w.title;
    $('info').textContent=w.collection+' · '+w.id+(w.file.startsWith('studies/')?' · Study':' · '+db.width+' × '+db.height);
    $('download').href=$('large').src;
    $('download').download=w.file.split('/').pop();
    $('chips').replaceChildren();
    for(const c of palettes.get(w.id).colors) {
      const chip=button(c.hex+(c.estimate?'*':''),async()=>{
        try{await navigator.clipboard.writeText(c.hex);notify('Copied '+c.hex)}
        catch{prompt('Copy this color',c.hex)}
      });
      const swatch=document.createElement('i');swatch.style.background=c.hex;
      chip.prepend(swatch);chip.title=c.name;
      $('chips').append(chip);
    }
    $('pickCompare').dataset.compareFile=w.file;
    $('pickCompare').onclick=()=>compareFile(w.file);
    syncComparison();
    $('toggle').onclick=()=>toggle(w.file);
    $('kitOne').onclick=()=>download([w.file],$('kitOne'));
    save();
    $('detail').showModal();
  }
  const curated=['D105-sky','S025-long-shadow','C331-high-water','C005-land','D090-low-water','D135-form','S067-half-tide','D105-land','C214-blue-hour','C180-form','D135-sky','D090-first-light'];
  const featuredRank=new Map(curated.map((name,i)=>['images/'+name+'.webp',i]));
  const score=w=>featuredRank.get(w.file)??(parseInt(w.id.slice(1))*37+db.scenes.findIndex(s=>s.title===w.title)*173)%583+15;
  const colorsText=new Map(db.palettes.map(p=>[p.id,[p.id,p.theme,p.collection,p.month,...p.colors.map(c=>c.name)].join(' ').toLowerCase()]));
  let matches=[];
  function render() {
    const query=$('search').value.trim().toLowerCase();
    const hex=/^#?[0-9a-f]{6}$/i.test(query);
    const sorted=hex?StillHours.nearest(db.palettes,query):db.palettes;
    const ranks=new Map(sorted.map((p,i)=>[p.id,i]));
    const brightness=new Map(sorted.map(p=>[p.id,p.colors.reduce((sum,c)=>{
      const [r,g,b]=c.hex.slice(1).match(/../g).map(v=>parseInt(v,16));
      return sum+(.2126*r+.7152*g+.0722*b)/p.colors.length;
    },0)]));
    const order=$('sort').value;
    matches=(group==='Studies'?db.studies:backgrounds).filter(w=>
      (group==='All'||group==='Studies'||w.collection===group) &&
      (hex||[colorsText.get(w.id),w.title,w.collection].join(' ').toLowerCase().includes(query)));
    if(hex||order==='number') matches.sort((a,b)=>ranks.get(a.id)-ranks.get(b.id));
    else if(order==='dark'||order==='light')matches.sort((a,b)=>(brightness.get(a.id)-brightness.get(b.id))*(order==='light'?-1:1));
    else if(group!=='Studies') matches.sort((a,b)=>score(a)-score(b));
    $('status').textContent=matches.length?matches.length.toLocaleString('en-US')+(group==='Studies'?' studies':' backgrounds')+(hex?' · Closest colors to #'+query.replace('#','').toUpperCase()+' first':''):'No matches. Try a palette ID like D105 or another color.';
    $('sort').disabled=hex;
    if(hex)$('hex').value='#'+query.replace('#','');
    $('grid').replaceChildren();
    visible=0;more();
  }
  function more() {
    for(const w of matches.slice(visible,visible+24)){
      const article=document.createElement('article');
      const open=button('',()=>detail(w));
      open.className='art';
      const img=document.createElement('img');img.loading='lazy';img.alt='';img.src=StillHours.asset(w.file);
      const line=document.createElement('span');line.className='line';
      const name=document.createElement('span');name.textContent=w.title;
      const swatches=document.createElement('span');swatches.className='dots';swatches.innerHTML=dots(palettes.get(w.id));
      line.append(name,swatches);
      const caption=document.createElement('small');caption.textContent=w.collection+'  ·  '+w.id;
      open.append(img,line,caption);
      const add=button('+',()=>toggle(w.file));add.className='add';add.dataset.queue=w.file;
      const compare=button('Compare',()=>compareFile(w.file));
      compare.dataset.compareFile=w.file;
      compare.className='compare-tile';
      compare.setAttribute('aria-label','Compare '+w.title+' '+w.id);
      article.append(open,add,compare);$('grid').append(article);
    }
    syncComparison();
    visible+=24;
    $('more').hidden=visible>=matches.length;
    save();
  }
  $('more').onclick=more;
  for(const name of ['All',...new Set(db.scenes.map(s=>s.collection)),'Studies']){
    const tab=button(name,()=>{
      group=name;
      for(const child of $('filters').children)child.setAttribute('aria-pressed',child===tab);
      render();
    });
    tab.setAttribute('aria-pressed',name===group);
    $('filters').append(tab);
  }
  $('search').oninput=render;
  $('hex').oninput=()=>{$('search').value=$('hex').value;render()};
  $('sort').onchange=render;
  $('veil').value=settings.veil;
  $('delay').value=settings.interval;
  function stage() {
    preview?.destroy();
    const chosen=[...queue];
    $('strip').replaceChildren();
    $('percent').textContent=settings.veil+'%';
    $('kit').disabled=!chosen.length;
    $('back').disabled=$('forward').disabled=chosen.length<2;
    $('now').textContent=chosen.length?'Loading…':'Use + on any image, or try the featured set.';
    $('stageText').hidden=!$('sample').checked||!chosen.length;
    if(!chosen.length)return;
    preview=StillHours.mount($('stage'),{
      files:chosen,veil:settings.veil/100,interval:settings.interval,
      onChange(i,file){$('now').textContent=files.get(file).title+' · '+(i+1)+' / '+chosen.length}
    });
    $('back').onclick=preview.previous;$('forward').onclick=preview.next;
    for(const file of chosen) {
      const remove=button('',()=>{toggle(file);stage()});
      remove.setAttribute('aria-label','Remove '+files.get(file).title+' '+files.get(file).id);
      const img=document.createElement('img');img.src=StillHours.asset(file);img.alt='';img.loading='lazy';
      const x=document.createElement('span');x.textContent='×';
      remove.append(img,x);$('strip').append(remove);
    }
  }
  $('suggest').onclick=()=>{
    for(const w of featured)queue.add(w.file);
    save();stage();
  };
  $('rotation').onclick=()=>{$('playlist').showModal();stage()};
  $('playlist').onclose=()=>preview?.destroy();
  $('sample').onchange=()=>{$('stageText').hidden=!$('sample').checked||!queue.size};
  $('veil').oninput=()=>{
    settings.veil=Number($('veil').value);
    $('percent').textContent=settings.veil+'%';
    const image=$('stage').querySelector('img');
    if(image)image.style.filter='brightness('+(1-settings.veil/100)+')';
  };
  $('veil').onchange=()=>{save();stage()};
  $('delay').onchange=()=>{settings.interval=Number($('delay').value);save();stage()};
  async function download(paths,el){
    const label=el.textContent;
    el.disabled=true;el.textContent='Packing…';
    try{await StillHoursKit(paths,settings)}
    catch(error){notify('Download failed. Check your connection and try again.');console.error(error)}
    finally{el.disabled=false;el.textContent=label}
  }
  $('kit').onclick=()=>download([...queue],$('kit'));
  render();
}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>$(b.dataset.open).showModal());
build().catch(error=>{console.error(error);$('status').textContent='Unable to load the catalogue. Open the hosted site or serve the docs folder over HTTP.'});
