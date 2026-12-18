import {execFileSync} from 'node:child_process';
import {readFile, readdir, writeFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {runInNewContext} from 'node:vm';
import {fileURLToPath} from 'node:url';

const root = new URL('./', import.meta.url);
const folder = 'assets/audio/soundtracks/';
const registry = new URL('transit-data.js', root);
const source = await readFile(registry, 'utf8');
const region = /(?<=    \/\/ BEGIN SCANNED SOUNDTRACKS\n)[\s\S]*?(?=    \/\/ END SCANNED SOUNDTRACKS)/;
if (!region.test(source)) throw new Error('Soundtrack registry markers are missing.');

const curated = runInNewContext(source.replace(region, '') + '\ntransitAssets.audioLibrary');
const registeredPaths = new Set(Object.values(curated).map(asset => asset.path));
const extensions = new Set(['.mp3', '.wav', '.m4a', '.aac', '.flac', '.ogg', '.opus']);
const files = (await readdir(new URL(folder, root), {withFileTypes: true}))
  .filter(file => file.isFile() && !file.name.startsWith('.') && extensions.has(extname(file.name).toLowerCase()))
  .map(file => file.name).sort();
const entries = [];
for (const name of files) {
  const path = folder + name;
  if (registeredPaths.has(path)) continue;
  const extension = extname(name);
  const title = name.slice(0, -extension.length);
  const asset = {title, type: 'soundtrack', cities: [], path, measuredBpm: null, beatmap: null};
  try {
    const output = execFileSync('afinfo', [fileURLToPath(root) + path], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']});
    const sampleRate = output.match(/Data format:\s*\d+ ch,\s*([\d.]+) Hz/)?.[1];
    const frames = output.match(/audio (\d+) valid frames/)?.[1];
    const duration = sampleRate && frames ? Number(frames) / Number(sampleRate) :
      Number(output.match(/estimated duration:\s*([\d.]+)/)?.[1]);
    if (Number.isFinite(duration) && duration > 0) asset.duration = duration;
  } catch {
    // The browser will use the decoded duration even if the metadata tool is unavailable.
  }
  entries.push('    ' + JSON.stringify('soundtrack-file:' + name) + ': ' + JSON.stringify(asset) + ',\n');
}
const updated = source.replace(region, () => entries.join(''));
if (updated !== source) await writeFile(registry, updated);
console.log(`Scanned ${files.length} soundtrack files. ${entries.length} use automatic entries; curated entries were retained.`);
