// Builds the single-file game (index.html) from src/.
// The JS files are plain scripts that share one scope; they are concatenated in file-name order.
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
const dir=new URL('./src/',import.meta.url);
const js=readdirSync(new URL('js/',dir)).filter(f=>f.endsWith('.js')).sort()
 .map(f=>`/* ===== ${f} ===== */\n`+readFileSync(new URL('js/'+f,dir),'utf8')).join('\n');
const html=readFileSync(new URL('index.template.html',dir),'utf8')
 .replace('/*@@CSS@@*/\n',()=>readFileSync(new URL('style.css',dir),'utf8'))
 .replace('/*@@JS@@*/\n',()=>js);
writeFileSync(new URL('./index.html',import.meta.url),html);
console.log('built index.html',html.length,'bytes');
