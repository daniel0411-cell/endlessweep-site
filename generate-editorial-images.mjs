// Run manually with sharp installed (or NODE_PATH pointing to it).
// Normal builds use the committed SVG sources and lossless PNG exports.
import fs from 'node:fs';
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');
const colors={ink:'#182230',blue:'#2563eb',open:'#e8eef5',hidden:'#64748b',mine:'#b91c1c',safe:'#15803d'};
const text=(x,y,t,size=28,fill=colors.ink)=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial,sans-serif" font-size="${size}" fill="${fill}">${t}</text>`;
const cell=(x,y,t,kind='open',size=86)=>`<rect x="${x}" y="${y}" width="${size-6}" height="${size-6}" rx="8" fill="${colors[kind]}"/>${text(x+(size-6)/2,y+size*.65,t,38,kind==='open'?colors.blue:'#fff')}`;
const svg=(title,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480" viewBox="0 0 720 480"><title>${title}</title><rect width="720" height="480" rx="12" fill="#f1f5f9"/>${body}</svg>`;
const images={
 'eight-neighbors':svg('A clue counts all eight neighbors',text(360,46,'Count all eight neighbors')+Array.from({length:9},(_,i)=>cell(228+i%3*90,85+Math.floor(i/3)*90,i===4?'2':[0,8].includes(i)?'M':'·',[0,8].includes(i)?'mine':'open')).join('')+text(360,404,'Diagonals count too',28)+text(360,445,'Example: 2 mines touch the center',24)),
 'pattern-121':svg('A complete 1-2-1 boundary proves two mines',text(360,46,'A complete 1–2–1 boundary')+['M','✓','M','1','2','1'].map((t,i)=>cell(228+i%3*90,110+Math.floor(i/3)*90,t,i<3?(i===1?'safe':'mine'):'open')).join('')+text(360,348,'M = proven mine     ✓ = safe',26)+text(360,402,'Only these 3 covered neighbors remain.',24)+text(360,440,'Extra covered neighbors change the proof.',24)),
 'equal-choices':svg('Two mine arrangements satisfy the same clues',text(360,46,'One mine. Two remaining squares.')+text(192,98,'Arrangement A',26)+text(528,98,'Arrangement B',26)+[0,1].map(k=>['M','✓','1','1'].map((t,i)=>{if(k&&i<2)t=i?'M':'✓';return cell(106+k*336+i%2*90,126+Math.floor(i/2)*90,t,i<2?(t==='M'?'mine':'safe'):'open')}).join('')).join('')+text(360,365,'Both satisfy the two revealed 1s.',25)+text(360,411,'Neither square is proven safe.',25)+text(360,449,'Complete 2 × 2 endgame example',23)),
 'verified-chord':svg('Chording is safe only when the flags are correct',text(360,46,'Verify flags before chording')+Array.from({length:9},(_,i)=>cell(228+i%3*90,85+Math.floor(i/3)*90,i===4?'2':[0,2].includes(i)?'F':'✓',i===4?'open':[0,2].includes(i)?'mine':'safe')).join('')+text(360,403,'2 correct flags → 6 safe neighbors',26)+text(360,446,'Matching the count alone is not proof.',24)),
 'mine-density':svg('Mine density compares mines to all board squares',text(360,46,'Mine density = mines ÷ squares')+[['Beginner: 10 / 81',10/81],['Intermediate: 40 / 256',40/256],['Expert: 99 / 480',99/480]].map(([label,r],i)=>text(360,108+i*101,`${label} = ${(r*100).toFixed(1)}%`,26)+`<rect x="80" y="${126+i*101}" width="560" height="26" rx="6" fill="#d8e0ea"/><rect x="80" y="${126+i*101}" width="${560*r}" height="26" rx="6" fill="#2563eb"/>`).join('')+text(360,435,'Board average ≠ local square probability',24))
};
fs.mkdirSync('images',{recursive:true});
for(const [name,source] of Object.entries(images)){
 fs.writeFileSync(`images/${name}.svg`,source+'\n');
 await sharp(Buffer.from(source)).png({compressionLevel:9}).toFile(`images/${name}.png`);
}
console.log('Generated 5 original explanatory diagrams (720 × 480).');
