// Every string has all languages and matching {placeholders}.  Run: node tests/i18n.js
const fs=require('fs'),path=require('path'),vm=require('vm');
const dir=path.join(__dirname,'..','public','js');
const src=['strings.js','coaches.js'].map(f=>fs.readFileSync(path.join(dir,f),'utf8').replace("'use strict';",'')).join('\n');
const{LANGS,STRINGS,COACH_LINES}=vm.runInNewContext(src+';({LANGS,STRINGS,COACH_LINES})');
let bad=0;const fail=m=>{bad++;console.log(m)};
const marks=s=>(s.match(/\{\w+\}/g)||[]).sort().join();
const check=(name,row)=>{const p=row.split('|');if(p.length!==LANGS.length)return fail(`${name}: ${p.length} of ${LANGS.length} languages`);
  p.forEach((s,i)=>{if(!s.trim())fail(`${name}: empty ${LANGS[i][0]}`);if(marks(s)!==marks(p[0]))fail(`${name}: placeholders differ in ${LANGS[i][0]}`)})};
for(const[k,row]of Object.entries(STRINGS))check(k,row);
for(const[id,lines]of Object.entries(COACH_LINES)){if(lines.length!==9)fail(`${id}: ${lines.length} lines, expected 9`);lines.forEach((row,i)=>check(`${id}[${i}]`,row))}
// keys used in the code must exist
const code=fs.readdirSync(dir).filter(f=>f.endsWith('.js')&&!['strings.js','coaches.js'].includes(f)).map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
for(const m of code.matchAll(/\bt\('([\w.]+)'(?=[,)])/g))if(!STRINGS[m[1]])fail('missing key: '+m[1]);
console.log(bad?`${bad} problem(s)`:`i18n ok: ${Object.keys(STRINGS).length} strings, ${Object.keys(COACH_LINES).length} coaches, ${LANGS.length} languages`);
process.exit(bad?1:0);
