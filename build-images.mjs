import fs from 'node:fs';
export const manifest=JSON.parse(fs.readFileSync(new URL('./image-manifest.json',import.meta.url),'utf8'));
export const domain='https://endlessweep.com';
const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function enhancePage(input,slug){
 // Remove only this builder's output, including output inherited by mode templates.
 let html=input.replace(/\n?<!-- editorial-image:start -->[\s\S]*?<!-- editorial-image:end -->\n?/g,'').replace(/<style id="editorial-image-css">[\s\S]*?<\/style>/g,'');
 const plan=manifest.pages[slug],asset=manifest.assets[plan?.asset||manifest.fallback],url=domain+asset.src;
 if(plan){
  const heading=[...html.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/g)].find(m=>m[1]===plan.heading);
  if(!heading)throw Error(`${slug}: image placement heading missing: ${plan.heading}`);
  const start=heading.index+heading[0].length, rest=html.slice(start), next=rest.search(/<h[23]\b|<\/article>/);
  const section=next<0?rest:rest.slice(0,next);
  const ends=[...section.matchAll(/<\/(?:p|ul|ol|table)>/g)];
  if(!ends.length)throw Error(`${slug}: image must follow the section's answer`);
  const end=start+ends[0].index+ends[0][0].length;
  const figure=`\n<!-- editorial-image:start --><figure class="editorial-image"><img src="${asset.src}" width="${asset.width}" height="${asset.height}" alt="${escape(asset.alt)}" loading="lazy" decoding="async"><figcaption>${escape(asset.caption)}</figcaption></figure><!-- editorial-image:end -->\n`;
  html=html.slice(0,end)+figure+html.slice(end);

 }
 // Do not add index/follow or replace existing restrictions, including preview limits.
 const robotTags=[...html.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]).filter(t=>/name=["'](?:robots|googlebot(?:-image)?)["']/i.test(t));
 const restricted=robotTags.some(t=>/(?:noindex|\bnone\b|noimageindex|max-image-preview\s*:)/i.test(t));
 if(!restricted){
  const robot=robotTags.find(t=>/name=["']robots["']/i.test(t));
  if(robot)html=html.replace(robot,robot.replace(/(content=["'])([^"']*)/i,'$1$2, max-image-preview:large'));
  else html=html.replace('</head>','<meta name="robots" content="max-image-preview:large"></head>');
 }
 const hasImageSchema=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].some(m=>{const d=JSON.parse(m[1]);return (d['@graph']||[d]).some(n=>['Article','BlogPosting','WebPage'].includes(n['@type']))});
 html=html.replace(/<meta\b[^>]*(?:property=["']og:image(?::(?:width|height|alt|type))?["']|name=["']twitter:image(?::alt)?["'])[^>]*>\s*/g,'');
 const meta=`<meta property="og:image" content="${url}"><meta property="og:image:width" content="${asset.width}"><meta property="og:image:height" content="${asset.height}"><meta property="og:image:type" content="image/${asset.src.endsWith('.jpg')?'jpeg':'png'}"><meta property="og:image:alt" content="${escape(asset.alt)}"><meta name="twitter:image" content="${url}"><meta name="twitter:image:alt" content="${escape(asset.alt)}">`;
 html=html.replace('</head>',meta+'</head>');
 html=html.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,(tag,raw)=>{
  if(!plan)return tag;
  const data=JSON.parse(raw),nodes=data['@graph']||[data];
  for(const node of nodes){
   if(plan&&['Article','BlogPosting','WebPage'].includes(node['@type'])){
    node.image={'@type':'ImageObject',url,width:asset.width,height:asset.height};
    if(node['@type']==='WebPage')node.primaryImageOfPage=node.image;
    else node.mainEntityOfPage=domain+'/'+slug+'/';
   }
  }
  return '<script type="application/ld+json">'+JSON.stringify(data)+'</script>';
 });
 if(plan&&!hasImageSchema)html=html.replace('</head>',`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'WebPage',url:domain+'/'+slug+'/',image:{'@type':'ImageObject',url,width:asset.width,height:asset.height},primaryImageOfPage:{'@type':'ImageObject',url,width:asset.width,height:asset.height}})}</script></head>`);
 if(plan){
  html=html.replace('</head>','<style id="editorial-image-css">.editorial-image{margin:24px auto;max-width:720px;text-align:left}.editorial-image img{display:block;width:100%;height:auto;max-width:100%;border-radius:8px}.editorial-image figcaption{margin-top:10px;font-size:14px;line-height:1.55;color:#526174;overflow-wrap:anywhere}@media print{.editorial-image{break-inside:avoid}}</style></head>');
 }
 return html;
}
export function buildImages(){
 const pages=['index.html',...fs.readdirSync('.',{withFileTypes:true}).filter(e=>e.isDirectory()&&e.name!=='dist'&&fs.existsSync(`${e.name}/index.html`)).map(e=>`${e.name}/index.html`)];
 for(const file of pages)fs.writeFileSync(file,enhancePage(fs.readFileSync(file,'utf8'),file==='index.html'?'':file.split('/')[0]));
 console.log(`Applied reviewed image plans to ${Object.keys(manifest.pages).length} pages; checked ${pages.length} page templates.`);
}
