/* Glossward • local ERC-1155 text overlay desk. Original code; no external runtime. */
'use strict';
const GW = (() => {
  const K = ['name', 'description'];
  const LIMIT = 100000, TOTAL = 2000000, MAX_LOCALES = 32;
  const labels = {distinct:'Distinct text',same:'Same as base',approved:'Kept as written',missing:'Base only',blank:'Blank text',invalid:'Not text',unloaded:'No local file'};
  const bytes = s => new TextEncoder().encode(s).length;
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const fail = s => { throw Error(s); };
  const json = (s,limit,where) => {
    if(typeof s !== 'string'||bytes(s)>limit) fail(where+' exceeds '+(limit/1000)+' KB or is not text.');
    s=s.replace(/^\uFEFF/,'');
    let x;try{x=JSON.parse(s);}catch{fail(where+' is not valid JSON.');}
    if(!obj(x))fail(where+' must be a JSON object.');return {s,x};
  };
  // JSON.parse checks syntax first. Index only top-level value slices so editing
  // one string never reserializes unknown numbers, escapes, keys, or nested data.
  function members(raw,where='Document'){
    const {s,x}=json(raw,LIMIT,where);let i=0;
    const space=()=>{while(i<s.length&&/[\t\n\r ]/.test(s[i]))i++;};
    const stringEnd=()=>{i++;while(i<s.length){const c=s[i++];if(c==='\\')i++;else if(c==='"')break;}};
    const valueEnd=()=>{
      if(s[i]==='"'){stringEnd();return;}
      if(s[i]==='{'||s[i]==='['){let level=0;do{const c=s[i];if(c==='"'){stringEnd();continue;}if(c==='{'||c==='[')level++;else if(c==='}'||c===']')level--;i++;}while(level>0);return;}
      while(i<s.length&&!/[,}\]\t\r\n ]/.test(s[i]))i++;
    };
    space();i++;space();const entries=new Map();
    while(s[i]!=='}'){const start=i;stringEnd();const key=JSON.parse(s.slice(start,i));if(entries.has(key))fail(where+' repeats top-level key "'+key+'".');
      space();i++;space();const vStart=i;valueEnd();entries.set(key,{pair:s.slice(start,i),val:s.slice(vStart,i)});space();if(s[i]===','){i++;space();}}
    return {s,x,entries};
  }
  function setField(raw,key,value){
    if(!K.includes(key))fail('Unsupported field.');
    if(value!==null&&(typeof value!=='string'||!value.trim()))fail('Enter non-blank text, or explicitly use the base.');
    const m=members(raw), pairs=[];let found=false;
    for(const [k,e] of m.entries){if(k!==key){pairs.push(e.pair);continue;}found=true;if(value!==null)pairs.push(JSON.stringify(k)+': '+JSON.stringify(value));}
    if(!found&&value!==null)pairs.push(JSON.stringify(key)+': '+JSON.stringify(value));
    const result=pairs.length?'{\n  '+pairs.join(',\n  ')+'\n}\n':'{}\n';members(result);return result;
  }
  function language(tag){
    if(typeof tag!=='string'||!tag||tag.length>85||!/^[a-zA-Z0-9]+(?:[-_][a-zA-Z0-9]+)*$/.test(tag))fail('Locale names must be short language tags (e.g. fr, pt-BR or zh_Hant).');
    try{return Intl.getCanonicalLocales(tag.replaceAll('_','-'))[0]}catch{fail('Unsupported locale tag: '+tag+'.');}
  }
  function base(raw){
    const m=members(raw,'Base file'),b=m.x;
    const keys=K.filter(k=>own(b,k));if(!keys.length)fail('The base needs a name or description.');
    for(const k of keys)if(typeof b[k]!=='string'||!b[k].trim())fail('Base '+k+' must be non-blank text.');
    if(!m.entries.has('localization')||!obj(b.localization))fail('Missing localization object.');
    members(m.entries.get('localization').val,'Localization descriptor');
    const d=b.localization,def=language(d.default);
    if(typeof d.uri!=='string'||!d.uri.trim())fail('localization.uri must be non-empty text.');
    if(!Array.isArray(d.locales)||d.locales.length>MAX_LOCALES+1)fail('Provide an array of at most '+MAX_LOCALES+' target locales plus the default.');
    const seen=new Set(),targets=[];
    for(const rawTag of d.locales){const id=language(rawTag);if(seen.has(id))fail('Duplicate locale: '+rawTag+'.');seen.add(id);if(id!==def)targets.push(rawTag);}
    if(targets.length>MAX_LOCALES)fail('Too many target locales (maximum '+MAX_LOCALES+').');
    return {raw:m.s,x:b,keys,def:d.default,uri:d.uri,targets};
  }
  const demoBase={name:'Cirrus No. 7',description:'A night kite sewn from seven indigo panels. Its silver tail marks the wind on the ridge.',properties:{collection:'Wind Archive',accession:'WA-007'},localization:{uri:'./folios/{locale}/cirrus-07.json',default:'en',locales:['en','fr','es','ja','de']}};
  const str=x=>JSON.stringify(x,null,2)+'\n';
  const fresh=raw=>({format:'glossward/1',base:base(raw).raw,overlays:Object.create(null),approvals:Object.create(null)});
  const demo=()=>{const w=fresh(str(demoBase));w.overlays.fr=str({name:'Cirrus nº 7',properties:{catalogue:'Cerfs-volants'}});w.overlays.es=str({name:'Cirrus No. 7',description:'Una cometa nocturna cosida con siete paños índigo. Su cola plateada señala el viento en la cresta.'});w.overlays.ja=str({name:'巻雲 第7号',description:'藍色の布七枚で仕立てた夜の凧。銀の尾が尾根を渡る風を示す。'});return w;};
  function validate(w){
    if(!obj(w)||w.format!=='glossward/1'||!obj(w.overlays)||!obj(w.approvals))fail('Not a Glossward v1 workspace.');
    const b=base(w.base),out=fresh(b.raw);
    for(const [tag,raw] of Object.entries(w.overlays)){if(!b.targets.includes(tag))fail('Undeclared overlay: '+tag+'.');out.overlays[tag]=members(raw,'Overlay '+tag).s;}
    for(const [tag,marks] of Object.entries(w.approvals)){if(!b.targets.includes(tag)||!obj(marks))fail('Invalid review marks.');const t=Object.create(null);
      for(const [k,v] of Object.entries(marks)){if(!b.keys.includes(k)||typeof v!=='string')fail('Invalid review mark.');if(own(out.overlays,tag)&&v===b.x[k]&&members(out.overlays[tag]).x[k]===v)t[k]=v;}
      if(Object.keys(t).length)out.approvals[tag]=t;
    }
    if(bytes(JSON.stringify(out))>TOTAL)fail('Workspace exceeds 2 MB.');return out;
  }
  function restore(raw){return validate(json(raw,TOTAL,'Workspace').x);}
  function analyze(w){
    const b=base(w.base),counts=Object.fromEntries(Object.keys(labels).map(x=>[x,0]));
    const rows=b.targets.map(tag=>{const loaded=own(w.overlays,tag),o=loaded?members(w.overlays[tag]).x:{};
      const fields=b.keys.map(k=>{const has=loaded&&own(o,k),v=has?o[k]:null;let state;
        if(!loaded)state='unloaded';else if(!has)state='missing';else if(typeof v!=='string')state='invalid';else if(!v.trim())state='blank';else if(v===b.x[k])state=w.approvals[tag]?.[k]===v?'approved':'same';else state='distinct';
        counts[state]++;return {key:k,state,base:b.x[k],local:v,visible:!loaded||!has?b.x[k]:(typeof v==='string'?v:null)};
      });return {tag,loaded,uri:b.uri.split('{locale}').join(tag),fields,attention:fields.some(f=>!['distinct','approved'].includes(f.state))};
    });return {b,rows,counts,total:rows.length*b.keys.length};
  }
  function mutate(w,tag,fn){
    if(!base(w.base).targets.includes(tag))fail('Choose a declared target locale.');
    const next={...w,overlays:{...w.overlays},approvals:{...w.approvals}};fn(next);return validate(next);
  }
  function overlay(w,tag,raw){return mutate(w,tag,n=>{n.overlays[tag]=members(raw,'Locale file').s;delete n.approvals[tag];});}
  function edit(w,tag,k,v){if(!base(w.base).keys.includes(k))fail('This field is not in the base.');return mutate(w,tag,n=>{
    n.overlays[tag]=setField(own(n.overlays,tag)?n.overlays[tag]:'{}',k,v);const marks={...n.approvals[tag]};delete marks[k];n.approvals[tag]=marks;
  });}
  function approve(w,tag,k,yes){const f=analyze(w).rows.find(x=>x.tag===tag)?.fields.find(x=>x.key===k);if(!f||!['same','approved'].includes(f.state))fail('Only exact matches can be marked as intentionally unchanged.');
    return mutate(w,tag,n=>{const marks={...n.approvals[tag]};if(yes)marks[k]=f.base;else delete marks[k];n.approvals[tag]=marks;});}
  function report(w){const a=analyze(w);return str({format:'glossward-review/1',item:a.b.x.name??null,defaultLocale:a.b.def,scope:'Local files; top-level name and description present in the base. Distinct text is not proof of translation quality.',fields:a.b.keys,counts:a.counts,locales:a.rows.map(r=>({locale:r.tag,fileProvided:r.loaded,uriPreview:r.uri,fields:r.fields.map(f=>({key:f.key,status:f.state,base:f.base,local:f.local}))}))});}
  function filename(tag){if(!/^[A-Za-z0-9_-]+$/.test(tag))fail('Unsupported filename.');return tag+'.json';}
  return {K,LIMIT,TOTAL,labels,bytes,members,setField,language,base,demo,fresh,validate,restore,analyze,overlay,edit,approve,report,filename};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GW;
