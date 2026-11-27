import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

// One release entry point: generate content, apply images, then validate output.
execFileSync(process.execPath,['build-content.mjs'],{stdio:'inherit'});

const root=process.cwd(),dist=path.join(root,'dist');
fs.rmSync(dist,{recursive:true,force:true});
fs.mkdirSync(dist);
for(const entry of fs.readdirSync(root,{withFileTypes:true})){
  if(entry.isFile()&&['index.html','robots.txt','sitemap.xml','og-image.png','manifest.json'].includes(entry.name))fs.copyFileSync(path.join(root,entry.name),path.join(dist,entry.name));
  if(entry.isDirectory()&&fs.existsSync(path.join(root,entry.name,'index.html'))){fs.mkdirSync(path.join(dist,entry.name));fs.copyFileSync(path.join(root,entry.name,'index.html'),path.join(dist,entry.name,'index.html'))}
}
fs.cpSync(path.join(root,'images'),path.join(dist,'images'),{recursive:true});
execFileSync(process.execPath,['test-images.mjs'],{stdio:'inherit'});
console.log('Built and image-validated dist');
