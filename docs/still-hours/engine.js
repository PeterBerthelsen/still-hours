// Still Hours — a decorative background with one active image and one incoming image.
(() => {
  'use strict';
  const base = new URL('.', document.currentScript.src);
  const asset = path => new URL(path, base).href;
  function matchColor(hex) {
    if (!/^#?[a-f0-9]{6}$/i.test(hex)) throw new Error('Use a six-digit HEX color.');
    const [r,g,b] = hex.match(/[a-f0-9]{2}/gi).map(part => {
      const c = parseInt(part,16)/255;
      return c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4;
    });
    const l = Math.cbrt(.41222147*r+.53633254*g+.05144599*b);
    const m = Math.cbrt(.2119035*r+.68069955*g+.10739696*b);
    const s = Math.cbrt(.08830246*r+.28171884*g+.6299787*b);
    return [.210454*l+.793618*m-.004072*s,1.977998*l-2.428592*m+.450594*s,.025904*l+.782772*m-.808676*s];
  }
  function nearest(palettes, hex) {
    const target = matchColor(hex);
    const distances = new Map();
    function distance(color) {
      if (!distances.has(color.hex)) {
        distances.set(color.hex,matchColor(color.hex).reduce((d,c,i)=>d+(target[i]-c)**2,0));
      }
      return distances.get(color.hex);
    }
    return palettes.map(p=>({p,d:Math.min(...p.colors.map(distance))}))
      .sort((a,b)=>a.d-b.d).map(row=>row.p);
  }
  function mount(host, options = {}) {
    if (!host) throw new Error('Missing background container.');
    const {files, interval=30000, fade=1400, veil=0, fit='cover', position='50% 50%',
           onChange=()=>{}, onError=()=>{}} = options;
    if (!Array.isArray(files) || !files.length) throw new Error('Choose at least one wallpaper.');
    const urls = files.map(asset);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const layer = document.createElement('div');
    layer.setAttribute('aria-hidden','true');
    layer.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none;background:#161e26';
    host.append(layer);
    let timer, serial=0, index=0, current, disposed=false, paused=false, failures=0;
    const delay = interval > 0 ? Math.max(interval,1000) : 0;
    function schedule() {
      clearTimeout(timer);
      if (!disposed && !paused && !reduced.matches && !document.hidden && delay && urls.length>1) {
        timer=setTimeout(()=>show(index+1),delay);
      }
    }
    async function show(next) {
      if (disposed) return;
      clearTimeout(timer);
      const id=++serial;
      index=((next%urls.length)+urls.length)%urls.length;
      const image=new Image();
      image.alt='';
      image.style.cssText='position:absolute;inset:0;width:100%;height:100%;max-width:none';
      image.style.objectFit=fit;
      image.style.objectPosition=position;
      image.style.filter='brightness('+(1-Math.min(1,Math.max(0,veil)))+')';
      image.src=urls[index];
      try { await image.decode(); }
      catch (error) {
        if (disposed || id!==serial) return;
        const failed=index;
        if (++failures < urls.length) timer=setTimeout(()=>show(failed+1),120);
        onError(files[failed],error);
        return;
      }
      if (disposed || id!==serial) return;
      failures=0;
      const previous=current;
      if (previous) {
        previous.getAnimations().forEach(animation=>animation.cancel());
        layer.replaceChildren(previous);
      }
      current=image;
      layer.append(image);
      if (previous && fade>0 && !reduced.matches && image.animate) {
        const animation=image.animate([{opacity:0},{opacity:1}],{duration:Math.min(fade,delay||fade),easing:'ease-in-out'});
        animation.onfinish=()=>previous.remove();
      } else previous?.remove();
      schedule();
      onChange(index,files[index]);
    }
    reduced.addEventListener('change',schedule);
    document.addEventListener('visibilitychange',schedule);
    show(0);
    return {
      next:()=>show(index+1), previous:()=>show(index-1), show,
      pause(){paused=true;clearTimeout(timer)},
      resume(){paused=false;schedule()},
      destroy(){
        disposed=true;serial++;clearTimeout(timer);
        reduced.removeEventListener('change',schedule);
        document.removeEventListener('visibilitychange',schedule);
        layer.remove();
      }
    };
  }
  window.StillHours={mount,nearest,asset,catalog:async()=>{
    const response=await fetch(asset('catalog.json'));
    if (!response.ok) throw new Error('Could not load the Still Hours catalogue.');
    return response.json();
  }};
})();
