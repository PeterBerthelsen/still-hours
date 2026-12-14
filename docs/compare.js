const $ = id => document.getElementById(id);
const create = (tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};
function button(text, label, action) {
  const node = create('button', text);
  node.setAttribute('aria-label', label);
  node.title = label;
  node.onclick = action;
  return node;
}
let noticeTimer;
function notice(text) {
  const toast = $('toast');
  (document.querySelector('dialog[open]') || document.body).append(toast);
  toast.textContent = text;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => toast.textContent = '', 2600);
}
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    notice('Copied to clipboard');
  } catch { prompt('Copy', value); }
}

const modes = ['sky','land','form','low-water','half-tide','high-water','first-light','long-shadow','blue-hour'];
let worker, request = 0;
const pending = new Map();
function renderPixels(options) {
  if (!worker) {
    worker = new Worker('color-worker.js');
    worker.onmessage = ({data}) => {
      const promise = pending.get(data.request);
      pending.delete(data.request);
      if (data.error) promise.reject(Error(data.error));
      else promise.resolve(data.rgba);
    };
    worker.onerror = () => {
      for (const promise of pending.values()) promise.reject(Error('Could not start renderer'));
      pending.clear();
      worker.terminate();
      worker = null;
    };
  }
  return new Promise((resolve,reject) => {
    pending.set(++request,{resolve,reject});
    worker.postMessage({...options,request});
  });
}

// Standalone studies have a single plate. Preserve its luminance detail while
// tinting the shadows, midtones and highlights in the chosen swatch order.
function tint(ctx, colors) {
  const pixels = ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height);
  const rgb = colors.map(n => [n>>16,(n>>8)&255,n&255]);
  const ramp = new Uint8ClampedArray(256*3);
  const inks = [rgb[1],rgb[0],...rgb.slice(2)];
  for (let i=0; i<256; ++i) {
    const t = i/255*(inks.length-1);
    const k = Math.min(inks.length-2,Math.floor(t));
    for (let c=0;c<3;c++) {
      const ink = inks[k][c]+(inks[k+1][c]-inks[k][c])*(t-k);
      ramp[3*i+c] = .64*ink+.36*i;
    }
  }
  const data = pixels.data;
  for(let i=0; i<data.length; i+=4) {
    const l = Math.round(.26*data[i]+.64*data[i+1]+.10*data[i+2]);
    for (let c=0;c<3;c++) data[i+c] = .9*ramp[3*l+c]+.1*data[i+c];
  }
  ctx.putImageData(pixels,0,0);
}

async function draw(item, state, full=false) {
  const canvas = create('canvas');
  const ctx = canvas.getContext('2d');
  const original = item.id===state.id && !state.turn;
  if (original || item.mode<0) {
    const img = new Image();
    img.src = StillHours.asset(item.file);
    await img.decode();
    canvas.width = full ? img.naturalWidth : 640;
    canvas.height = Math.round(canvas.width*img.naturalHeight/img.naturalWidth);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    if (!original) tint(ctx,state.colors);
  } else {
    canvas.width = full ? 2560 : 640;
    canvas.height = canvas.width*5/8;
    const rgba = await renderPixels({
      scene:item.mode,width:canvas.width,seed:item.seed,flags:item.flags,colors:state.colors
    });
    ctx.putImageData(new ImageData(rgba,canvas.width,canvas.height),0,0);
  }
  return canvas;
}

async function encode(item, state) {
  if (item.id===state.id && !state.turn) {
    const response = await fetch(StillHours.asset(item.file));
    if (!response.ok) throw Error('Wallpaper unavailable');
    return response.blob();
  }
  const canvas = await draw(item,state,true);
  return new Promise((resolve,reject) => canvas.toBlob(
    blob => blob ? resolve(blob) : reject(Error('Encoding failed')), 'image/webp', .82));
}
function filename(item,state,blob) {
  const source = item.file.split('/').pop().split('.')[0];
  return source+'-'+state.id+'-r'+state.turn+(blob.type==='image/webp'?'.webp':'.png');
}
async function download(item, state, control) {
  control.disabled = true;
  try {
    const blob = await encode(item,state);
    const a = create('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename(item,state,blob);
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  } catch { notice('Could not download this image. Please retry.'); }
  finally { control.disabled = false; }
}

async function build() {
  const db = await StillHours.catalog();
  const palettes = new Map(db.palettes.map(p=>[p.id,p]));
  const library = new Map();
  db.palettes.forEach((p,index)=>{
    const flags = Number(p.theme==='Nightfall') |
      (Number(index%3!==1 || p.theme==='Open water')<<1) | (Number(p.theme==='Rain garden')<<2);
    for (const scene of db.scenes) {
      const file = 'images/'+p.id+'-'+scene.id+'.webp';
      library.set(file,{file, id:p.id, seed:p.seed, flags, mode:modes.indexOf(scene.id), title:scene.title, collection:scene.collection});
    }
  });
  for (const study of db.studies) library.set(study.file,{...study,mode:-1});
  const query = new URLSearchParams(location.search);
  const initial = query.has('images') ? query.get('images').split(',') : Comparison.read();
  const selected = new Set(initial.filter(path=>library.has(path)));
  if (!selected.size && !query.has('images')) {
    for (const key of ['sky','land','form']) selected.add('images/C180-'+key+'.webp');
  }
  const resetID = library.get([...selected][0])?.id || 'C180';
  let palette = palettes.get(query.get('palette')) || palettes.get(resetID);
  let turn = Number(query.get('turn')) || 0;
  if (!Number.isInteger(turn) || turn<0 || turn>=palette.colors.length) turn=0;
  const featured = ['C180','D105','S025','C005','D090','C331','S067','D135','C214','C073'];
  const ordered = [...featured.map(id=>palettes.get(id)), ...db.palettes.filter(p=>!featured.includes(p.id))];
  let choices = ordered;
  let generation = 0;
  let packing = false;
  let activeSwatch;
  const state = () => {
    const colors = palette.colors.slice(turn).concat(palette.colors.slice(0,turn));
    return {id:palette.id,turn,inks:colors,colors:colors.map(c=>parseInt(c.hex.slice(1),16))};
  };
  function updateLink() {
    const params = new URLSearchParams({images:[...selected].join(','),palette:palette.id,turn});
    history.replaceState(null,'','?'+params);
  }
  function select(p) {
    palette=p;
    turn=0;
    paint();
  }
  function band(colors) {
    const node=create('span');
    node.className='band';
    for (const color of colors) {
      const swatch=create('i');
      swatch.style.background=color.hex;
      node.append(swatch);
    }
    return node;
  }
  function rail() {
    const buttons = choices.map(p=>{
      const control=button('',p.id+' · '+p.colors.map(c=>c.name).join(', '),()=>select(p));
      control.dataset.id=p.id;
      control.setAttribute('aria-pressed','false');
      control.append(band(p.colors),p.id+' · '+p.theme);
      return control;
    });
    $('swatches').replaceChildren(...buttons);
    if (!buttons.length) $('swatches').textContent='No matching palettes';
    $('previous').disabled=$('nextPalette').disabled=buttons.length<2;
  }
  function search() {
    const value=$('query').value.trim().toLowerCase();
    const hex=/^#?[\da-f]{6}$/i.test(value);
    choices=hex ? StillHours.nearest(db.palettes,value) :
      ordered.filter(p=>[p.id,p.theme,p.month,...p.colors.map(c=>c.name)].join(' ').toLowerCase().includes(value));
    if(hex) $('match').value='#'+value.replace('#','');
    rail();
    if(value && choices.length)select(choices[0]);
    else highlight();
  }
  function highlight() {
    if(activeSwatch) {
      activeSwatch.setAttribute('aria-pressed','false');
      activeSwatch.firstChild.replaceWith(band(palettes.get(activeSwatch.dataset.id).colors));
    }
    const strip=$('swatches');
    activeSwatch=strip.querySelector('[data-id="'+palette.id+'"]');
    if(!activeSwatch) return;
    activeSwatch.setAttribute('aria-pressed','true');
    activeSwatch.firstChild.replaceWith(band(state().inks));
    const left=activeSwatch.getBoundingClientRect().left-strip.getBoundingClientRect().left;
    if(left<1 || left+activeSwatch.offsetWidth>strip.clientWidth-1) {
      strip.scrollLeft+=left+(activeSwatch.offsetWidth-strip.clientWidth)/2;
    }
  }
  function move(direction) {
    if (!choices.length) return;
    const index=choices.indexOf(palette);
    select(choices[(index+direction+choices.length)%choices.length]);
  }
  $('query').oninput=search;
  $('query').onkeydown=event=>{
    if (event.key==='ArrowDown'||event.key==='ArrowUp') {
      event.preventDefault();
      move(event.key==='ArrowDown'?1:-1);
    }
  };
  let matchFrame;
  $('match').oninput=()=>{
    $('query').value=$('match').value;
    cancelAnimationFrame(matchFrame);
    matchFrame=requestAnimationFrame(search);
  };
  $('previous').onclick=()=>move(-1);
  $('nextPalette').onclick=()=>move(1);
  $('rotate').onclick=()=>{turn=(turn+1)%palette.colors.length;paint()};
  $('reset').onclick=()=>{
    $('query').value='';
    choices=ordered;
    rail();
    select(palettes.get(resetID));
  };
  $('share').onclick=()=>copy(location.href);

  async function zoom(item,snapshot) {
    $('name').textContent=item.title;
    $('caption').textContent=snapshot.id+' · '+(snapshot.turn+1)+' / '+snapshot.colors.length;
    $('enlarged').textContent='Rendering…';
    $('save').onclick=()=>download(item,snapshot,$('save'));
    $('zoom').showModal();
    const marker=$('enlarged').firstChild;
    try { marker.replaceWith(await draw(item,snapshot,true)); }
    catch { marker.textContent='Image unavailable. Please retry.'; }
  }
  function card(item,duplicate) {
    const article=create('article');
    const frame=button('','Enlarge '+item.title,()=>zoom(item,state()));
    frame.className='frame';
    const caption=create('div');
    caption.className='line';
    const label=button(item.title,'View '+item.title,()=>zoom(item,state()));
    label.className='label';
    label.append(create('small',item.collection+(duplicate?' · Source '+item.id:'')));
    article.title='Original composition · '+item.id;
    const save=button('↓','Download '+item.title,()=>download(item,state(),save));
    const remove=button('×','Remove '+item.title,()=>{
      selected.delete(item.file);
      Comparison.save(selected);
      refresh();
    });
    save.className=remove.className='icon';
    caption.append(label,save,remove);
    article.append(frame,caption);
    return article;
  }
  function refresh() {
    const items=[...selected].map(path=>library.get(path));
    const labels=new Map();
    for(const item of items) labels.set(item.title,(labels.get(item.title)||0)+1);
    $('scenes').replaceChildren(...items.map(item=>card(item,labels.get(item.title)>1)));
    $('empty').hidden=!!selected.size;
    $('export').disabled=packing||!selected.size;
    paint();
  }
  async function paint() {
    const version=++generation;
    const snapshot=state();
    updateLink();
    highlight();
    $('summary').textContent=palette.id+' · '+palette.theme+'   /   Color order '+(turn+1)+' of '+palette.colors.length;
    $('roles').replaceChildren(...snapshot.inks.map((c,i)=>{
      const chip=button(c.hex,(['Atmosphere','Shade','Light','Accent'][i]||'Tone '+(i+1))+' · '+c.name+' · Copy '+c.hex,()=>copy(c.hex));
      const swatch=create('i');
      swatch.style.background=c.hex;
      chip.prepend(swatch);
      return chip;
    }));
    const frames=[...$('scenes').querySelectorAll('.frame')];
    $('scenes').setAttribute('aria-busy','true');
    const items=[...selected].map(path=>library.get(path));
    const results=[];
    for (const item of items) {
      try {results.push(await draw(item,snapshot));}
      catch {results.push(create('span','Preview unavailable'));}
      if(version!==generation)return;
    }
    frames.forEach((frame,i)=>frame.replaceChildren(results[i]));
    $('scenes').setAttribute('aria-busy','false');
  }

  $('edit').onclick=()=>{
    const draft=new Set(selected);
    const options=$('options');
    options.replaceChildren();
    function sync() {
      for (const el of options.querySelectorAll('button')) el.setAttribute('aria-pressed',draft.has(el.dataset.path));
      $('done').textContent='Done · '+draft.size;
    }
    const base=db.scenes.map(scene=>'images/'+palette.id+'-'+scene.id+'.webp');
    const groups=[['Selected', [...selected]],['Scenes · '+palette.id,base],['Studies',db.studies.map(s=>s.file)]];
    const shown=new Set();
    for(const [name,paths] of groups){
      const available=paths.filter(path=>!shown.has(path));
      if(!available.length)continue;
      options.append(create('h3',name));
      for(const path of available){
        shown.add(path);
        const item=library.get(path);
        const tile=button(item.title+' · '+item.id,item.title+' '+item.id,()=>{
          if(draft.has(path))draft.delete(path);
          else draft.add(path);
          sync();
        });
        tile.dataset.path=path;
        const img=create('img');
        img.loading='lazy';img.alt='';img.src=StillHours.asset(path);
        tile.prepend(img);
        options.append(tile);
      }
    }
    sync();
    $('clear').onclick=()=>{draft.clear();sync()};
    $('done').onclick=()=>{
      selected.clear();
      draft.forEach(path=>selected.add(path));
      Comparison.save(selected);
      $('chooser').close();
      refresh();
    };
    $('chooser').showModal();
    $('chooser').scrollTop=0;
  };
  $('export').onclick=async()=>{
    packing=true;
    const control=$('export');
    const snapshot=state();
    const paths=[...selected];
    control.disabled=true;
    try {
      const assets=new Map();
      for (const file of paths) {
        control.textContent='Packing '+(assets.size+1)+' / '+paths.length;
        const item=library.get(file);
        const blob=await encode(item,snapshot);
        assets.set('images/'+filename(item,snapshot,blob),new Uint8Array(await blob.arrayBuffer()));
      }
      await StillHoursKit([...assets.keys()],{interval:8000,veil:0},assets);
    } catch { notice('Could not build this kit. Please retry.'); }
    finally {packing=false;control.disabled=!selected.size;control.textContent='Get web kit ↓';}
  };
  rail();
  refresh();
}
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
build().catch(error=>{console.error(error);$('summary').textContent='Catalogue unavailable. Please reload.'});
