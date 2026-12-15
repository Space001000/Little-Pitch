// Plays the same seeded matches as baseline.txt and reports any that come out differently.
// node tools/sim/check.mjs            compare with the baseline
// node tools/sim/check.mjs --update   accept the current engine as the new baseline (after an intended change)
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createSim,playMatch,fingerprint} from './headless.mjs';
// PREF groups must have unique names: a second group with the same name silently replaces the first
{const src=readFileSync(new URL('../../src/js/33w-prefs.js',import.meta.url),'utf8'),seen=new Set();
 for(const [,k] of src.matchAll(/^  ([A-Za-z]+): \{/gm)){if(seen.has(k)){console.log(`PREF has two groups called ${k}`);process.exit(1)}seen.add(k)}}
const N=30,file=new URL('./baseline.txt',import.meta.url),L=createSim(),lines=[];
for(let s=1;s<=N;s++)lines.push(fingerprint(s,playMatch(L,1000+s,s*7919),L));
const now=lines.join('\n')+'\n';
if(process.argv.includes('--update')||!existsSync(file)){writeFileSync(file,now);console.log(`baseline written (${N} matches)`);process.exit(0)}
const old=readFileSync(file,'utf8').trim().split('\n'),diff=lines.filter((l,i)=>l!==old[i]);
if(!diff.length){console.log(`same: all ${N} seeded matches play out exactly as in the baseline`);process.exit(0)}
console.log(`${diff.length}/${N} seeded matches changed (expected after an engine change; run with --update to accept):`);
for(const l of diff.slice(0,5)){const i=+l.split(' ')[0]-1;console.log(' was',old[i],'\n now',l)}
process.exit(1);
