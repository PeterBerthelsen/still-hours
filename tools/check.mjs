import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../docs/still-hours/',import.meta.url));
const db=JSON.parse(await fs.readFile(join(root,'catalog.json'),'utf8'));
assert.equal(db.palettes.length,581);
const validIDs=new Set(db.palettes.map(p=>p.id));
assert.equal(validIDs.size,581);
assert.equal(new Set(db.scenes.map(s=>s.id)).size,db.scenes.length);
const expected=new Set();
for(const p of db.palettes){
  assert(/^[CSD]\d{3}$/.test(p.id));
  assert(p.colors.length>=2 && p.colors.every(c=>/^#[0-9A-F]{6}$/i.test(c.hex)));
  for(const s of db.scenes){
    assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.id));
    expected.add('images/'+p.id+'-'+s.id+'.webp');
  }
}
const total=expected.size;
for(const s of db.studies){
  assert(validIDs.has(s.id) && /^studies\/[a-z0-9-]+\.webp$/.test(s.file) && !expected.has(s.file));
  expected.add(s.file);
}
for(const dir of ['images','studies']){
  for(const name of await fs.readdir(join(root,dir))){
    if(!name.startsWith('.'))assert(expected.has(dir+'/'+name),'Unregistered asset: '+name);
  }
}
for(const file of expected){
  const b=await fs.readFile(join(root,file));
  assert.equal(b.toString('ascii',0,4),'RIFF',file);
  assert.equal(b.toString('ascii',8,12),'WEBP',file);
  assert.equal(b.readUInt32LE(4)+8,b.length,file);
  if(file.startsWith('images/')){
    const kind=b.toString('ascii',12,16);
    assert(['VP8 ','VP8X'].includes(kind),file);
    const w=kind==='VP8 '?b.readUInt16LE(26)&16383:b.readUIntLE(24,3)+1;
    const h=kind==='VP8 '?b.readUInt16LE(28)&16383:b.readUIntLE(27,3)+1;
    assert(w===db.width&&h===db.height,file);
  }
}
console.log(total,'backgrounds and',db.studies.length,'studies verified.');
