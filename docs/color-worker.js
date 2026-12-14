// One renderer per worker. The static buffers are shared across requests.
let runtime;
async function start() {
  const response = await fetch('assets/compare.wasm');
  if (!response.ok) throw Error('Renderer unavailable');
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {
    wasi_snapshot_preview1: {
      random_get(pointer, size) {
        crypto.getRandomValues(new Uint8Array(instance.exports.memory.buffer, pointer, size));
        return 0;
      }
    }
  });
  const api = instance.exports;
  api._initialize();
  const swatches = new Uint32Array(api.memory.buffer, api.prepare(), 9);
  return { api, swatches };
}

onmessage = async ({data}) => {
  const {scene, width, seed, flags, colors, request} = data;
  try {
    runtime ??= start();
    const {api, swatches} = await runtime;
    swatches.set(colors);
    const pointer = api.render(scene, width, seed, flags, colors.length);
    if (!pointer) throw Error('Unsupported render settings');
    const count = width * width * 5 / 8;
    const rgb = new Uint8Array(api.memory.buffer, pointer, count * 3);
    const rgba = new Uint8ClampedArray(count * 4);
    for (let i=0, j=0; i<rgb.length; i+=3, j+=4) {
      rgba[j]=rgb[i];
      rgba[j+1]=rgb[i+1];
      rgba[j+2]=rgb[i+2];
      rgba[j+3]=255;
    }
    postMessage({request,rgba},[rgba.buffer]);
  } catch (error) {
    runtime = undefined;
    postMessage({request,error:error.message});
  }
};
