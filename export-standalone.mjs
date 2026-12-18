import {readFile, writeFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {extname, resolve} from 'node:path';

const source = name => readFile(new URL(name, import.meta.url), 'utf8');
const registry = await source('transit-data.js');
const assets = runInNewContext(registry + '\ntransitAssets');
const paths = new Set(['assets/geography/coastlines.json']);
for (const library of [assets.images, assets.videos, assets.audioLibrary]) {
  for (const {path} of Object.values(library)) if (path) paths.add(path);
}
const types = {
  '.png':'image/png', '.webp':'image/webp', '.jpg':'image/jpeg', '.jpeg':'image/jpeg',
  '.mp4':'video/mp4', '.webm':'video/webm', '.mp3':'audio/mpeg', '.wav':'audio/wav',
  '.aac':'audio/aac', '.m4a':'audio/mp4', '.flac':'audio/flac', '.ogg':'audio/ogg',
  '.opus':'audio/ogg', '.json':'application/json'
};
const embedded = {};
for (const path of paths) {
  const type = types[extname(path).toLowerCase()];
  if (!path.startsWith('assets/') || !type) throw Error('Unsupported standalone asset: ' + path);
  embedded[path] = [type, (await readFile(new URL(path.split('/').map(encodeURIComponent).join('/'), import.meta.url))).toString('base64')];
}

const three = await source('vendor/three.module.js');
const exportList = three.match(/\nexport \{ ([^\n]+) \};\s*$/);
if (!exportList) throw Error('Could not locate the vendored Three.js export list.');
const namespace = exportList[1].split(', ').map(item => {
  const [local, alias] = item.split(' as ');
  return alias ? alias + ': ' + local : local;
}).join(', ');
const classic = ['transit-engine.js', 'sonic-corridor.js', 'hybrid-music.js'];
const moduleBody = code => code.replace(/^import [\s\S]*? from '[^']+';\n/gm, '').replace(/^export (?=class )/gm, '');
const controls = await source('vendor/OrbitControls.js');
const controlImports = controls.match(/^import \{([\s\S]+?)\} from /)[1];
const javascript = [
  registry,
  ...await Promise.all(classic.map(source)),
  `const T = (() => { ${three.slice(0, exportList.index)}\nreturn {${namespace}}; })();`,
  `const OrbitControls = (() => { const {${controlImports}} = T;\n${moduleBody(controls).replace(/^export \{ OrbitControls \};\s*$/m, '')}\nreturn OrbitControls; })();`,
  await moduleBody(await source('transit-map.js')),
  await moduleBody(await source('sonic-ocean.js')),
  await moduleBody(await source('transit.js'))
].join('\n');
const license = await source('vendor/three-LICENSE.txt');
const inline = `<!--
${license}
-->
<script type="application/json" id="sonic-assets">${JSON.stringify(embedded)}</script>
<script>
'use strict';
{
  const payload = document.getElementById('sonic-assets');
  const media = JSON.parse(payload.textContent);
  payload.remove();
  const urls = new Map();
  globalThis.sonicEmbeddedAsset = path => {
    if (!Object.hasOwn(media, path)) return undefined;
    if (!urls.has(path)) {
      const [type, base64] = media[path];
      const chunks = [];
      for (let start = 0; start < base64.length; start += 1048576) {
        const binary = atob(base64.slice(start, start + 1048576));
        chunks.push(Uint8Array.from(binary, character => character.charCodeAt(0)));
      }
      urls.set(path, URL.createObjectURL(new Blob(chunks, {type})));
      media[path] = null;
    }
    return urls.get(path);
  };
}
${javascript.replace(/<\/script/gi, '<\\/script')}
</script>`;
const root = await source('index.html');
const html = root.replace(/<script\s+[^>]*\bsrc="[^"]+"[^>]*><\/script>\s*/g, '')
  .replace('</body>', () => inline + '\n</body>');
await writeFile(resolve(process.argv[2] ?? 'Sonic_Transit_Final.html'), html);
console.log('Embedded ' + paths.size + ' assets.');
