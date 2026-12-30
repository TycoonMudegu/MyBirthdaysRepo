import {cp, mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../', import.meta.url));
const files=['index.html','style.css','app.js','desk.js','data.js','pig.js','hero.jpg'];
for(const file of [...files.filter(x=>x.endsWith('.js')),'assets/vendor/splash.js']) {
  execFileSync(process.execPath,['--check',file],{cwd:root,stdio:'inherit'});
}
const out=path.join(root,'dist');
await mkdir(out,{recursive:true});
for(const file of files)await cp(path.join(root,file),path.join(out,file));
await cp(path.join(root,'assets'),path.join(out,'assets'),{
  recursive:true,
  // Keep font licenses while shipping only the compressed fonts the app uses.
  filter:source=>!source.endsWith('.ttf') && !source.endsWith('/pig.png') && !source.endsWith('/README.md')
});
for(const file of ['index.html','style.css']) {
  const text=await readFile(path.join(out,file),'utf8');
  for(const match of text.matchAll(/(?:src|href)="([^"#]+)"|url\(["']?([^"')]+)["']?\)/g)) {
    const ref=match[1]||match[2];
    if(/^(?:https?:|data:|#)/.test(ref))continue;
    await readFile(path.join(out,ref));
  }
}
const commit=process.env.RELEASE_SHA || 'local';
await writeFile(path.join(out,'release.json'),JSON.stringify({commit})+'\n');
async function size(dir) {
  let bytes=0,count=0;
  for(const item of await readdir(dir,{withFileTypes:true})) {
    const file=path.join(dir,item.name);
    if(item.isDirectory()){const n=await size(file);bytes+=n.bytes;count+=n.count;}
    else {bytes+=(await readFile(file)).length;count++;}
  }
  return {bytes,count};
}
const result=await size(out);
console.log(`Built ${result.count} files (${(result.bytes/1024/1024).toFixed(2)} MiB) in dist/`);
