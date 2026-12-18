'use strict';
// SPDX-License-Identifier: Apache-2.0 | Copyright 2026 Kijanggoreng
const langIndex=()=>Math.max(0,LANGS.findIndex(l=>l[0]===S.lang));
function t(key,params){
  const row=STRINGS[key];if(!row)return key;
  let s=row.split('|')[langIndex()];
  if(params)s=s.replace(/\{(\w+)\}/g,(m,k)=>params[k]??m);
  return s;
}
// server errors arrive as "CODE|arg|arg"
function errorText(raw){const[code,...args]=String(raw).split('|');return STRINGS['err.'+code]?t('err.'+code,args):raw}
const num=n=>n.toLocaleString(S.lang);
function applyLanguage(){document.documentElement.lang=S.lang}
