// Convert a softened grayscale plate and optional region masks to a Wada scene.
import sharp from 'sharp';
import fs from 'node:fs/promises';
import {resolve, dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('../',import.meta.url));
const assets=join(root,'docs/still-hours');
const manifest=join(assets,'catalog.json');
const [spec,...args]=process.argv.slice(2);
assert(spec && args.every(a=>a==='--publish'||a==='--all'||/^[CSD]\d{3}$/.test(a)),
  'Usage: node tools/layers.mjs recipe.json [D105 C331 ... | --all | --publish]');
const recipe=JSON.parse(await fs.readFile(spec,'utf8'));
const {id,title,collection,layers=[],blur=8,contrast=.67}=recipe;
assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) && typeof id==='string','Choose a lowercase scene slug.');
for (const s of [title,collection]) assert(typeof s==='string' && s.trim() && s.length<=60);
assert(!['All','Studies'].includes(collection),'Reserved filter name.');
assert(Number.isFinite(blur)&&blur>=0&&blur<=100);
assert(Number.isFinite(contrast)&&contrast>0&&contrast<=1);
const publish=args.includes('--publish');
const directory=join(root,'build',id);
const raw=await fs.readFile(manifest,'utf8');
const db=JSON.parse(raw);
assert(!db.scenes.some(scene=>scene.id===id),'Scene already exists. Use a fresh slug.');
const ids=args.filter(a=>!a.startsWith('--'));
assert(!ids.length || !(publish||args.includes('--all')),'Preview IDs cannot be combined with a full run.');
const chosen=publish||args.includes('--all')?db.palettes:(ids.length?ids:['D105','C331','C005','S025','D135','C180']).map(key=>{
  const p=db.palettes.find(item=>item.id===key);
  assert(p,'Unknown palette '+key);return p;
});
const {width,height}=db;
async function plate(file, radius) {
  assert(typeof file==='string'&&file.length);
  assert(Number.isFinite(radius)&&radius>=0&&radius<=100);
  const input=sharp(resolve(dirname(spec),file)).autoOrient();
  const {data,info}=await input.flatten({background:'#000'}).greyscale().raw().toBuffer({resolveWithObject:true});
  assert(Math.abs(info.width/info.height-width/height)<.003,'Use matching 16:10 reference and mask files.');
  const image=sharp(data,{raw:info}).resize(width,height,{fit:'fill'}).greyscale();
  if(radius)image.blur(Math.max(.3,radius));
  const values=await image.raw().toBuffer();
  assert.equal(values.length,width*height);
  return values;
}
const light=await plate(recipe.source,blur);
const masks=[];
for (const {file,role,feather=5,opacity=1} of layers) {
  assert(['sky','base','light','accent'].includes(role),'Unknown region role');
  assert(Number.isFinite(opacity)&&opacity>=0&&opacity<=1);
  masks.push({pixels:await plate(file,feather),role,opacity});
}
function blend(a,b,f){return a.map((v,i)=>v+(b[i]-v)*f)}
function table(low,mid,high) {
  const lut=Buffer.alloc(768);
  for(let i=0;i<256;i++){
    const t=.5+contrast*(i/255-.5);
    const color=t<.5?blend(low,mid,2*t):blend(mid,high,2*t-1);
    color.forEach((v,j)=>lut[i*3+j]=Math.round(v));
  }
  return lut;
}
async function render(p) {
  const colors=p.colors.map(c=>[...Buffer.from(c.hex.slice(1),'hex')]);
  const [sky,base,lightColor=blend(sky,[255,250,239],.65),accent=lightColor]=colors;
  const roles={sky,base,light:lightColor,accent};
  const shadow=blend(base,[18,21,33],.30),glow=blend(lightColor,[254,250,238],.46);
  const lut=table(shadow,sky,glow);
  const pixels=Buffer.allocUnsafe(light.length*3);
  for(let i=0;i<light.length;i++){
    const k=light[i]*3;
    for(let c=0;c<3;c++)pixels[i*3+c]=lut[k+c];
  }
  for(const mask of masks){
    const ink=roles[mask.role];
    const regional=table(blend(ink,shadow,.66),ink,blend(ink,glow,.63));
    for(let i=0;i<light.length;i++){
      const alpha=mask.opacity*mask.pixels[i]/255;
      if(!alpha)continue;
      for(let c=0;c<3;c++){
        const k=i*3+c;
        pixels[k]=Math.round(pixels[k]*(1-alpha)+regional[light[i]*3+c]*alpha);
      }
    }
  }
  const name=p.id+'-'+id+'.webp';
  const tmp=join(directory,name+'.tmp');
  await sharp(pixels,{raw:{width,height,channels:3}}).webp({quality:86}).toFile(tmp);
  await fs.rename(tmp,join(directory,name));
  return name;
}
await fs.mkdir(directory,{recursive:true});
const lock=join(root,'build','.render-lock');
await fs.mkdir(lock);
try{
  const names=[];
  for(const palette of chosen)names.push(await render(palette));
  console.log('Rendered',names.length,'files in',directory);
  if(publish){
    assert.equal(await fs.readFile(manifest,'utf8'),raw,'Catalogue changed. Retry with current data.');
    const created=[];
    const tmp=join(directory,'catalog.tmp');
    try{
      for(const name of names){
        const output=join(assets,'images',name);
        await fs.copyFile(join(directory,name),output,fs.constants.COPYFILE_EXCL);
        created.push(output);
      }
      db.scenes.push({id,collection,title});
      await fs.writeFile(tmp,JSON.stringify(db,null,2)+'\n');
      await fs.rename(tmp,manifest);
    }catch(error){
      await Promise.all(created.map(path=>fs.unlink(path)));
      throw error;
    }
    console.log('Registered locally. Review the diff and run npm run check.');
  }
}finally{await fs.rmdir(lock)}
