// Keep palette browsing independent from scene selection and rendering.
function createPaletteBrowser({ordered, catalogue, query, select, current, updateLink}) {
  const families = {
    Red:'#bc4149', Orange:'#e08041', Yellow:'#edc548', Green:'#708b49',
    Teal:'#268a81', Blue:'#4879ab', Purple:'#815b97', Pink:'#e998af',
    Brown:'#886046', Neutral:'#aaa99f'
  };
  const inks = new Map();
  const info = new Map();
  const byId = new Map(catalogue.map(p=>[p.id,p]));
  for (const p of catalogue) {
    let brightness = 0;
    const included = new Set();
    for (const c of p.colors) {
      const [r,g,b] = c.hex.slice(1).match(/../g).map(n=>parseInt(n,16)/255);
      brightness += .2126*r + .7152*g + .0722*b;
      const family = familyOf(r,g,b);
      included.add(family);
      included.add(c.hex);
      if (!inks.has(c.hex)) inks.set(c.hex,{hex:c.hex, family, names:new Set()});
      inks.get(c.hex).names.add(c.name);
    }
    info.set(p.id, {included, brightness:brightness/p.colors.length});
  }

  // Group the actual swatch values so alternate names share the same filter.
  function familyOf(r,g,b) {
    const high=Math.max(r,g,b), low=Math.min(r,g,b), range=high-low;
    if (range<.085) return 'Neutral';
    const hue = 60 * ((high===r ? (g-b)/range+6 : high===g ? (b-r)/range+2 : (r-g)/range+4) % 6);
    if (hue>=330 || hue<12) return high+low>1.35 ? 'Pink' : 'Red';
    if (hue<48 && high<.72) return 'Brown';
    if (hue<41) return 'Orange';
    if (hue<70) return 'Yellow';
    if (hue<160) return 'Green';
    if (hue<194) return 'Teal';
    if (hue<252) return 'Blue';
    return hue<311 ? 'Purple' : 'Pink';
  }
  const counts = [...new Set(catalogue.map(p=>p.colors.length))].sort((a,b)=>a-b);
  const readList = (key,valid) => new Set((query.get(key)||'').split(',').filter(valid));
  const colors = readList('contains',key=>inks.has(key)||Object.hasOwn(families,key));
  const sizes = readList('sizes',key=>counts.includes(Number(key)));
  const strip = $('swatches');
  const picker = $('picker');
  const narrow = matchMedia('(max-width: 760px)');
  let choices=[], active, orderedInks=current().colors;
  let frame;
  const familyButtons = new Map();
  const sizeButtons = new Map();

  for (const key of ['collection','theme']) {
    const options = new Set(catalogue.map(p=>p[key]));
    for (const name of [...options].sort()) $(key).add(new Option(name,name));
    if (options.has(query.get(key))) $(key).value=query.get(key);
  }
  $('query').value=query.get('search')||'';
  if (query.get('rule')==='any') $('rule').value='any';
  if ([...$('order').options].some(o=>o.value===query.get('order'))) $('order').value=query.get('order');

  function writeFilters(params) {
    if (sizes.size) params.set('sizes',[...sizes].join(','));
    if (colors.size) params.set('contains',[...colors].join(','));
    if (colors.size && $('rule').value==='any') params.set('rule','any');
    if ($('query').value.trim()) params.set('search',$('query').value.trim());
    for (const key of ['theme','collection']) if ($(key).value) params.set(key,$(key).value);
    if ($('order').value!=='featured') params.set('order',$('order').value);
  }
  function toggle(set,key) {
    if (set.has(key)) set.delete(key);
    else set.add(key);
  }
  for (const [key,color] of Object.entries(families)) {
    const control=button('',key,()=>{toggle(colors,key);filter()});
    control.style.setProperty('--color',color);
    control.textContent=key;
    familyButtons.set(key,control);
    $('families').append(control);
  }
  for (const size of counts) {
    const key=String(size);
    const control=button(key,key+' colors',()=>{toggle(sizes,key);filter()});
    sizeButtons.set(key,control);
    $('sizes').append(control);
  }

  const inkList=[...inks.values()].sort((a,b)=>[...a.names][0].localeCompare([...b.names][0]));
  $('exact').onclick=()=>{
    const draft=new Set([...colors].filter(key=>inks.has(key)));
    const sync=()=>$('applyInks').textContent='Apply · '+draft.size;
    function list() {
      const text=$('inkSearch').value.trim().toLowerCase();
      const matches=inkList.filter(ink=>[ink.hex,...ink.names].some(s=>s.toLowerCase().includes(text)));
      const buttons=matches.map(ink=>{
        const control=button('',[...ink.names].join(' / ')+' '+ink.hex,()=>{
          toggle(draft,ink.hex);
          control.setAttribute('aria-pressed',draft.has(ink.hex));
          sync();
        });
        control.dataset.hex=ink.hex;
        control.setAttribute('aria-pressed',draft.has(ink.hex));
        const swatch=create('i');
        swatch.style.background=ink.hex;
        const label=create('span',[...ink.names][0]);
        label.append(create('small',ink.hex));
        control.append(swatch,label);
        return control;
      });
      $('inkList').replaceChildren(...buttons);
      if (!matches.length) $('inkList').textContent='No matching Wada colors.';
      $('inkList').scrollTop=0;
      sync();
    }
    $('inkSearch').value='';
    $('inkSearch').oninput=list;
    $('clearInks').onclick=()=>{draft.clear();list()};
    $('applyInks').onclick=()=>{
      for (const key of colors) if (inks.has(key)) colors.delete(key);
      for (const key of draft) colors.add(key);
      $('inks').close();
      filter();
    };
    list();
    $('inks').showModal();
  };

  function band(swatches) {
    const node=create('span');
    node.className='band';
    for (const c of swatches) {
      const ink=create('i');
      ink.style.background=c.hex;
      node.append(ink);
    }
    return node;
  }
  // Build once. Filtering moves existing buttons and preserves their handlers.
  const tiles=new Map(catalogue.map(p=>{
    const control=button('',p.id+' · '+p.colors.map(c=>c.name).join(', '),()=>select(p));
    control.dataset.id=p.id;
    control.tabIndex=-1;
    control.setAttribute('aria-pressed','false');
    control.append(band(p.colors),create('span',p.id),create('small',p.theme));
    return [p.id,control];
  }));
  function matches(p) {
    if (sizes.size && !sizes.has(String(p.colors.length))) return false;
    if ($('theme').value && p.theme!==$('theme').value) return false;
    if ($('collection').value && p.collection!==$('collection').value) return false;
    if (!colors.size) return true;
    const {included}=info.get(p.id);
    const keys=[...colors];
    return $('rule').value==='any'
      ? keys.some(key=>included.has(key))
      : keys.every(key=>included.has(key));
  }
  function syncControls() {
    for(const [key,control] of familyButtons) control.setAttribute('aria-pressed',colors.has(key));
    for(const [key,control] of sizeButtons) control.setAttribute('aria-pressed',sizes.has(key));
    const exact=[...colors].filter(key=>inks.has(key));
    $('pins').replaceChildren(...exact.map(key=>{
      const name=[...inks.get(key).names][0];
      const pin=button(name+' ×','Remove '+name+' '+key,()=>{colors.delete(key);filter()});
      pin.style.setProperty('--color',key);
      return pin;
    }));
    const count=colors.size+sizes.size+Number(!!$('theme').value)+Number(!!$('collection').value);
    $('filtersToggle').textContent=count?'Filters · '+count:'Filters';
    $('resultCount').textContent=choices.length+(choices.length===1?' palette':' palettes');
    $('clearFilters').hidden=!count && !$('query').value && $('order').value==='featured';
    $('previous').disabled=$('nextPalette').disabled=choices.length<2;
    $('browseLabel').textContent=expanded()?'Collapse':'Browse · '+choices.length;
  }
  function filter(reason='filters') {
    cancelAnimationFrame(frame);
    const text=$('query').value.trim().toLowerCase();
    const hex=/^#?[\da-f]{6}$/i.test(text);
    const order=$('order').value;
    choices=(order==='featured'?ordered:catalogue).filter(matches);
    $('order').disabled=hex;
    if (hex) {
      choices=StillHours.nearest(choices,text);
      $('match').value='#'+text.replace('#','');
    } else {
      if (text) choices=choices.filter(p=>[p.id,p.theme,p.month,p.collection,...p.colors.map(c=>c.name)].join(' ').toLowerCase().includes(text));
      if (order==='light'||order==='dark') choices.sort((a,b)=>
        (info.get(a.id).brightness-info.get(b.id).brightness)*(order==='light'?-1:1));
      if (order==='few'||order==='many') choices.sort((a,b)=>
        (a.colors.length-b.colors.length)*(order==='few'?1:-1));
    }
    syncControls();
    strip.replaceChildren(...choices.map(p=>tiles.get(p.id)));
    if (!choices.length) strip.append(create('p','No palettes match. Try fewer filters.'));
    strip.scrollTo(0,0);
    const jumpToFirst = (reason==='search' && text) || !choices.includes(current());
    if (reason!=='initial' && choices.length && jumpToFirst) {
      select(choices[0]);
    } else {
      highlight(orderedInks,reason==='initial'||!expanded());
      if(reason!=='initial')updateLink();
    }
  }
  function expanded(){return picker.classList.contains('expanded')}
  function reveal(tile) {
    if (!tile?.isConnected) return;
    const box=strip.getBoundingClientRect(), item=tile.getBoundingClientRect();
    if (expanded()) {
      if (item.top<box.top+2 || item.bottom>box.bottom-2) {
        const step=item.height+6;
        const rows=Math.floor(strip.clientHeight/step);
        strip.scrollTop+=item.top-box.top-3-Math.floor(rows/2)*step;
      }
    } else if (item.left<box.left+2 || item.right>box.right-2) {
      strip.scrollLeft+=item.left-box.left-(strip.clientWidth-item.width)/2;
    }
  }
  function highlight(swatches,scroll=true) {
    orderedInks=swatches;
    if (active) {
      active.tabIndex=-1;
      active.setAttribute('aria-pressed','false');
      active.firstChild.replaceWith(band(byId.get(active.dataset.id).colors));
    }
    active=tiles.get(current().id);
    active.firstChild.replaceWith(band(swatches));
    active.setAttribute('aria-pressed','true');
    if(active.isConnected)active.tabIndex=0;
    if(scroll)reveal(active);
    syncPages();
  }
  function syncPages() {
    $('pageBack').disabled=strip.scrollTop<=1;
    $('pageForward').disabled=strip.scrollTop+strip.clientHeight>=strip.scrollHeight-1;
  }
  function page(direction) {
    const step=(strip.firstElementChild?.offsetHeight||60)+6;
    const rows=Math.max(1,Math.floor(strip.clientHeight/step));
    strip.scrollBy({top:direction*rows*step,behavior:'instant'});
  }
  function move(delta,focus=false) {
    if(!choices.length)return;
    const index=Math.max(0,choices.indexOf(current()));
    const next=(index+delta)%choices.length;
    select(choices[next<0 ? next+choices.length : next]);
    if(focus)active.focus({preventScroll:true});
  }
  function clear() {
    colors.clear();
    sizes.clear();
    for (const key of ['theme','collection','query']) $(key).value='';
    $('order').value='featured';
    $('rule').value='all';
    $('match').value='#729493';
    filter();
  }
  $('previous').onclick=()=>move(-1);
  $('nextPalette').onclick=()=>move(1);
  $('pageBack').onclick=()=>page(-1);
  $('pageForward').onclick=()=>page(1);
  strip.onscroll=syncPages;
  new ResizeObserver(()=>{
    reveal(active);
    syncPages();
  }).observe(strip);
  strip.onkeydown=event=>{
    const columns=expanded()?getComputedStyle(strip).gridTemplateColumns.split(' ').length:1;
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[event.key];
    if(delta) {
      event.preventDefault();
      move(delta,true);
    }
  };
  $('browse').onclick=()=>{
    const open=picker.classList.toggle('expanded');
    $('browse').setAttribute('aria-expanded',open);
    syncControls();
    reveal(active);
    syncPages();
  };
  $('filtersToggle').onclick=()=>{
    const show=picker.classList.toggle('show-filters');
    $('filtersToggle').setAttribute('aria-expanded',show);
  };
  $('query').oninput=()=>filter('search');
  $('query').onkeydown=event=>{
    if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      event.preventDefault();
      move(event.key==='ArrowDown'?1:-1);
    }
  };
  $('match').oninput=()=>{
    $('query').value=$('match').value;
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>filter('search'));
  };
  for(const key of ['order','theme','collection','rule']) $(key).onchange=()=>filter();
  $('clearFilters').onclick=clear;
  if(narrow.matches && (colors.size || sizes.size || $('theme').value || $('collection').value)) $('filtersToggle').click();
  filter('initial');
  const initialPalette=choices.includes(current()) ? current() : choices[0];
  return {highlight,clear,writeFilters,initialPalette};
}
