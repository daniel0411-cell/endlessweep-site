import assert from 'node:assert/strict';
import fs from 'node:fs';
import {enhancePage,manifest,domain} from './build-images.mjs';
const read=p=>fs.readFileSync(p,'utf8');
const attr=(tag,key)=>tag.match(new RegExp(`(?:^|\\s)${key}=["']([^"']*)["']`,'i'))?.[1];
export function dimensions(bytes){
 if(bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return [bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
 if(bytes[0]===255&&bytes[1]===216){for(let p=2;p<bytes.length;){assert.equal(bytes[p],255,'invalid JPEG marker');const marker=bytes[p+1];p+=2;if([0xd8,0xd9].includes(marker))continue;const size=bytes.readUInt16BE(p);if([0xc0,0xc1,0xc2].includes(marker))return [bytes.readUInt16BE(p+5),bytes.readUInt16BE(p+3)];p+=size;}}
 throw Error('Unsupported or invalid image; add a real decoder before publishing this format');
}
for(const [key,a] of Object.entries(manifest.assets)){
 assert(a.src.startsWith('/images/')&&!a.src.includes('..'));
 const bytes=fs.readFileSync('.'+a.src);
 assert.deepEqual(dimensions(bytes),[a.width,a.height],`${key}: actual dimensions`);
 assert.equal(bytes[0]===137?'png':'jpg',a.src.split('.').pop(),`${key}: file format and extension`);
 assert(bytes.length<200000,`${key}: review compression for images over 200 KB`);
 for(const field of ['alt','caption','source','rights','kind'])assert(a[field]?.trim(),`${key}: missing ${field}`);
 if(a.kind==='diagram')assert(fs.existsSync('.'+a.src.replace('.png','.svg')));
 assert(fs.readFileSync('dist'+a.src).equals(bytes),`${key}: missing or stale deployed bytes`);
}
const pages=['index.html',...fs.readdirSync('.',{withFileTypes:true}).filter(e=>e.isDirectory()&&e.name!=='dist'&&fs.existsSync(e.name+'/index.html')).map(e=>e.name+'/index.html')];
for(const slug of Object.keys(manifest.pages))assert(pages.includes(slug+'/index.html'),`${slug}: missing planned page`);
assert(!/^Disallow:\s*\/(?:images\/?)?\s*$/im.test(read('robots.txt')),'public images blocked by robots.txt');
for(const file of pages){
 const slug=file==='index.html'?'':file.split('/')[0],html=read(file),plan=manifest.pages[slug],a=manifest.assets[plan?.asset||manifest.fallback];
 assert(plan||Object.hasOwn(manifest.gaps,slug),`${slug}: image plan or explicit gap required`);
 assert.equal(enhancePage(html,slug),html,`${slug}: non-idempotent image build`);
 assert.equal(read('dist/'+file),html,`${slug}: stale dist`);
 const metas=[...html.matchAll(/<meta\b[^>]*>/g)].map(m=>m[0]);
 const meta=key=>metas.filter(t=>attr(t,'property')===key||attr(t,'name')===key).map(t=>attr(t,'content'));
 assert.deepEqual(meta('og:image'),[domain+a.src],`${slug}: OG URL`);
 assert.deepEqual(meta('twitter:image'),[domain+a.src],`${slug}: Twitter URL`);
 assert.deepEqual(meta('og:image:width'),[String(a.width)]);
 assert.deepEqual(meta('og:image:height'),[String(a.height)]);
 assert(meta('og:image:alt')[0]?.length>10);
 assert(meta('twitter:image:alt')[0]?.length>10);
 assert.deepEqual(meta('robots'),['max-image-preview:large']);
 const imgs=[...html.matchAll(/<img\b[^>]*>/g)].map(m=>m[0]);
 for(const tag of imgs){
  const image=Object.values(manifest.assets).find(a=>a.src===attr(tag,'src'));
  assert(image,`${slug}: unregistered body image`);
  assert.equal(attr(tag,'width'),String(image.width));assert.equal(attr(tag,'height'),String(image.height));
  assert(attr(tag,'alt')?.length>10);assert.equal(attr(tag,'loading'),'lazy');
 }
 if(plan){
  assert.equal(imgs.length,1,`${slug}: expected one reviewed representative image`);
  assert.equal(attr(imgs[0],'src'),a.src);
  assert(html.includes('<figcaption>'));
  assert(html.indexOf('editorial-image:start')>html.indexOf(plan.heading+'</h'),`${slug}: answer placement`);
  const nodes=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m=>{const d=JSON.parse(m[1]);return d['@graph']||[d]});
  const eligible=nodes.filter(n=>['Article','WebPage','BlogPosting'].includes(n['@type']));
  assert(eligible.length,`${slug}: missing appropriate schema`);
  for(const n of eligible){
   const image=n['@type']==='WebPage'?n.primaryImageOfPage:n.image;
   assert.equal(image.url,domain+a.src);assert.equal(image.width,a.width);assert.equal(image.height,a.height);
   if(n['@type']!=='WebPage')assert.equal(n.mainEntityOfPage,domain+'/'+slug+'/');
  }
 }
}
// Regression fixtures: preserve preview/noindex, 404-style restrictions and directive order.
for(const tag of ['<meta name="robots" content="noindex, nofollow">','<meta content="noimageindex" name="robots">','<meta name="googlebot" content="max-image-preview:none">','<meta name="robots" content="none">','<meta name="robots" content="max-image-preview:standard">']){
 const fixture=`<html><head>${tag}</head><body>Preview or error</body></html>`;
 const output=enhancePage(fixture,'privacy');assert(output.includes(tag));assert(!output.includes('max-image-preview:large'));
}
assert(enhancePage('<head><meta content="nofollow" name="robots"></head>','privacy').includes('nofollow, max-image-preview:large'));
// Independent enumeration of the mathematical claims in the diagrams.
const patterns=[];
for(let mask=0;mask<8;mask++){const a=mask&1,b=(mask>>1)&1,c=(mask>>2)&1;if(a+b===1&&a+b+c===2&&b+c===1)patterns.push([a,b,c]);}
assert.deepEqual(patterns,[[1,0,1]],'1-2-1 only when all covered neighbors match');
const equal=[];for(let mask=0;mask<4;mask++)if((mask&1)+((mask>>1)&1)===1)equal.push(mask);
assert.deepEqual(equal,[1,2],'complete 2x2 example has exactly two possible layouts');
assert.equal([[-1,-1],[1,1]].filter(([x,y])=>Math.abs(x)<=1&&Math.abs(y)<=1).length,2);
for(const [m,n,p] of [[10,81,'12.3'],[40,256,'15.6'],[99,480,'20.6']])assert(read('images/mine-density.svg').includes((m/n*100).toFixed(1)+'%')&&p===(m/n*100).toFixed(1));
assert.throws(()=>dimensions(Buffer.from('not an image')));
console.log(`Image publishing checks passed: ${pages.length} pages, ${Object.keys(manifest.pages).length} representative figures, ${Object.keys(manifest.assets).length} assets.`);
