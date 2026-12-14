// Stored ZIP entries keep the original WebP files intact. Files come from the local catalogue.
(() => {
  const encode=text=>new TextEncoder().encode(text);
  const crcTable=Uint32Array.from({length:256},(_,n)=>{
    for(let bit=0;bit<8;bit++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;
    return n>>>0;
  });
  function zip(entries){
    const chunks=[],directory=[];
    let offset=0,dirSize=0;
    for(const [file,data] of entries){
      const name=encode(file);
      let crc=0xffffffff;
      for(const byte of data)crc=crcTable[(crc^byte)&255]^(crc>>>8);
      const headers=[new Uint8Array(30),new Uint8Array(46)];
      headers.forEach((header,i)=>{
        const view=new DataView(header.buffer);
        const word=(k,v)=>view.setUint16(k,v,true);
        const dword=(k,v)=>view.setUint32(k,v,true);
        dword(0,i?0x02014b50:0x04034b50);
        if(i){word(4,20);dword(42,offset)}
        const shift=i*2;
        word(4+shift,20);word(6+shift,0x800);word(12+shift,33);
        dword(14+shift,~crc);dword(18+shift,data.length);dword(22+shift,data.length);
        word(26+shift,name.length);
      });
      chunks.push(headers[0],name,data);
      directory.push(headers[1],name);
      offset+=30+name.length+data.length;
      dirSize+=46+name.length;
    }
    const end=new Uint8Array(22),view=new DataView(end.buffer);
    view.setUint32(0,0x06054b50,true);
    view.setUint16(8,entries.length,true);view.setUint16(10,entries.length,true);
    view.setUint32(12,dirSize,true);view.setUint32(16,offset,true);
    return new Blob([...chunks,...directory,end],{type:'application/zip'});
  }
  async function read(path){
    const res=await fetch(StillHours.asset(path));
    if(!res.ok)throw Error('Could not read '+path);
    return new Uint8Array(await res.arrayBuffer());
  }
  window.StillHoursKit=async(files,{interval,veil},assets=new Map())=>{
    const options=JSON.stringify({files,interval,veil:veil/100},null,2);
    const entries=[
      ['index.html',encode('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Still Hours</title><div id="backdrop" style="position:fixed;inset:0;pointer-events:none" aria-hidden="true"></div><script src="still-hours/engine.js"><\/script><script src="still-hours/start.js"><\/script></html>')],
      ['still-hours/start.js',encode('window.backgroundPlayer = StillHours.mount(document.getElementById("backdrop"), '+options+');\n')],
      ['still-hours/playlist.json',encode(options)],
    ];
    for(const path of ['engine.js','AGENTS.md','THIRD_PARTY_NOTICES.txt',...files]){
      entries.push(['still-hours/'+path,assets.get(path) ?? await read(path)]);
    }
    const url=URL.createObjectURL(zip(entries));
    const link=document.createElement('a');
    link.href=url;link.download='still-hours-kit.zip';
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  };
})();
