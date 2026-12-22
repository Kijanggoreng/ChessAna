// SPDX-License-Identifier: Apache-2.0
// Checks the game accuracy maths. Usage: node tests/accuracy.js
const fs=require('fs'),vm=require('vm'),path=require('path');
const ctx={document:{body:{dataset:{cpu:'1'}}},S:{}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/js/analysis.js'),'utf8')+';this.acc=gameAccuracy;this.mv=moveAccuracy;this.win=accWin;Object.assign(ACC,{k:.04354,sharp:.5,low:.25})',ctx);
let failed=0;const check=(n,v)=>{if(!v)failed++;console.log((v?'ok    ':'FAIL  ')+n)};
check('no loss is 100',ctx.mv(50,50)===100&&ctx.mv(40,60)===100);
check('losing 10% is about 64',Math.abs(ctx.mv(60,50)-64.6)<1);
check('mate is capped like 10 pawns',ctx.win({mate:3,cp:99700})===ctx.win({mate:null,cp:1000}));
const flat=Array(41).fill(50),one=flat.slice();one.fill(20,11);
const[w,b]=ctx.acc(one,true),[w0]=ctx.acc(flat,true);
check('quiet game is 100',Math.round(w0)===100);
check('one blunder in 20 moves weighs more than its share',w<90&&Math.round(b)===100);
vm.runInContext('ACC.sharp=0',ctx);
check('a blunder costs a weak player more',ctx.acc(one,true,[900,900])[0]<ctx.acc(one,true,[2900,2900])[0]);
check('black to move first',Math.round(ctx.acc(one,false)[0])===100);
process.exit(failed);
