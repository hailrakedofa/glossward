'use strict';
(() => {
  const $=x=>document.getElementById(x), E=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
  const G=GW,uk='glossward.desk.1',sample=G.demo();let w=sample,tag='fr',key='description',filter=false,canStore=true,loadNote='',undoState=null,pending=null,noticeTimer,fileSeq=0;
  const drafts=new Map(),sym={distinct:'✓',same:'=',approved:'✓',missing:'↩',blank:'!',invalid:'!',unloaded:'?'};
  let display;try{display=new Intl.DisplayNames(['en'],{type:'language'});}catch{}
  const langName=t=>{try{return display?.of(G.language(t))||t}catch{return t}};
  const stamp=(t,k)=>t+'|'+k;
  function say(m){clearTimeout(noticeTimer);$('notice').textContent=m;noticeTimer=setTimeout(()=>{$('notice').textContent='';},4600);}
  function readSession(){try{const raw=localStorage.getItem(uk);if(!raw)return;const x=JSON.parse(raw);w=G.validate(x.ws);tag=typeof x.tag==='string'?x.tag:'';key=x.key||'name';filter=!!x.filter;
    if(Array.isArray(x.drafts)){const a=G.analyze(w);const valid=new Set(a.rows.flatMap(r=>r.fields.map(f=>stamp(r.tag,f.key))));for(const e of x.drafts)if(Array.isArray(e)&&e.length===2&&valid.has(e[0])&&typeof e[1]==='string'&&e[1].length<=G.LIMIT)drafts.set(...e);}}
    catch{canStore=false;w=sample;drafts.clear();loadNote='The saved desk could not be read. The example is shown; your saved data was not overwritten.';}}
  function persist(){if(canStore)try{localStorage.setItem(uk,JSON.stringify({ws:w,tag,key,filter,drafts:[...drafts]}));}catch{canStore=false;}
    $('storage').textContent=canStore?'Draft saved in this browser.':'Session only. Save a workspace file.';}
  const mark=(n,change,clearDrafts,sel)=>{undoState={ws:w,tag,key,filter,drafts:[...drafts],change};w=n;if(clearDrafts==='all')drafts.clear();else if(clearDrafts){for(const k of drafts.keys())if(k.startsWith(clearDrafts+'|'))drafts.delete(k);}if(sel){tag=sel[0];key=sel[1];}persist();render();};
  let lastWs=null,lastResult;const analysis=()=>{if(w!==lastWs){lastResult=G.analyze(w);lastWs=w;}return lastResult;};
  function chosen(a){let row=a.rows.find(r=>r.tag===tag);if(!row){row=a.rows[0];tag=row?.tag||'';}let f=row?.fields.find(f=>f.key===key);if(!f){f=row?.fields[0];key=f?.key||'name';}return {row,f};}
  const rawLocal=f=>typeof f?.local==='string'?f.local:'';
  function toggleDraft(f){const k=stamp(tag,key),v=$('localText').value;if(v!==rawLocal(f))drafts.set(k,v);else drafts.delete(k);}
  function showDrafts(){const n=drafts.size;$('draftQueue').hidden=!n;$('draftCount').textContent=n+' unsaved '+(n===1?'field.':'fields.')+' Save or discard before exporting the desk.';}
  $('jumpDraft').onclick=()=>{const first=drafts.keys().next().value;if(!first)return;[tag,key]=first.split('|');render();persist();$('localText').focus();};
  function updateActions(f,row){showDrafts();const draft=drafts.has(stamp(tag,key));$('discard').hidden=!draft;$('save').disabled=!draft||!$('localText').value.trim();
    $('useBase').disabled=!row.loaded||f.state==='missing';$('keep').hidden=!['same','approved'].includes(f.state);$('keep').disabled=draft;
    $('keep').textContent=f.state==='approved'?'Unmark decision':'Keep as written';
    const pendingHere=[...drafts.keys()].some(k=>k.startsWith(tag+'|'));$('localeJson').disabled=!row.loaded||pendingHere;$('exportHint').textContent=row.loaded?'Downloads '+G.filename(tag)+'. The proof pack maps this name to the URI shown above.':'No locale file to export yet.';$('localeJson').title=!row.loaded?'No local file to export.':pendingHere?'Save or discard this locale’s edits before exporting.':'Download the local overlay, not the merged preview.';
    for(const id of ['proofPack','reviewTxt','reviewJson','saveWorkspace']){$(id).disabled=!!drafts.size;$(id).title=drafts.size?'Save or discard pending field edits before exporting.':'';}
    $('undo').hidden=!undoState;$('undo').disabled=!!drafts.size;
    $('explain').textContent=draft?'Uncommitted edit. Save this text or discard it before export.':({
      unloaded:'No file has been loaded for this locale. Saving text starts a local overlay.',
      missing:'This file has no value for this field. The preview falls back to the base text above.',
      blank:'The local value is blank. Write the intended text, or remove the key to use the base.',
      invalid:'This local value is not a string. Replace it with text, or remove the key to use the base.',
      same:'Exactly matches the original. If that is intentional, keep it as written.',
      approved:'Identical wording was marked intentional. The mark is not written to the locale JSON.',
      distinct:'Different wording is present. Check the meaning against the base before publishing.'
    }[f.state]);
  }
  function badge(state){const x=E('span',sym[state],'symbol');x.setAttribute('aria-hidden','true');return x;}
  function render(){
    showDrafts();const a=analysis(),c=a.counts,{row,f}=chosen(a),isSample=a.b.raw===sample.base;
    $('sampleTag').textContent=isSample?'Synthetic specimen':'Local document';document.querySelector('.specimen').classList.toggle('generic',!isSample);
    $('itemName').textContent=a.b.x.name||'Untitled item';$('itemName').lang=G.language(a.b.def);$('itemDesc').textContent=a.b.x.description||'No description declared.';$('itemDesc').lang=G.language(a.b.def);$('baseLocale').textContent=a.b.def;
    $('mLocales').textContent=a.rows.length;$('mDistinct').textContent=c.distinct;$('mReview').textContent=a.total-c.distinct-c.approved;$('mKept').textContent=c.approved;$('fileCount').textContent=a.rows.filter(r=>r.loaded).length+'/'+a.rows.length+' files loaded';
    $('allFilter').setAttribute('aria-pressed',String(!filter));$('inspectFilter').setAttribute('aria-pressed',String(filter));const matrix=$('matrix');matrix.replaceChildren();matrix.style.setProperty('--columns',a.b.keys.length);matrix.setAttribute('role','table');matrix.setAttribute('aria-label','Language and field review');
    const head=E('div',undefined,'matrixHead');head.setAttribute('role','row');for(const t of ['Locale',...a.b.keys]){const h=E('div',t);h.setAttribute('role','columnheader');head.append(h);}matrix.append(head);
    const rows=a.rows.filter(r=>!filter||r.attention);for(const r of rows){const m=E('div',undefined,'mrow');m.setAttribute('role','row');const l=E('div',undefined,'mlang');l.setAttribute('role','rowheader');l.append(E('b',langName(r.tag)),E('small',r.tag));m.append(l);for(const v of r.fields){const cell=E('div');cell.setAttribute('role','cell');const bt=E('button',undefined,'cell s-'+v.state);bt.dataset.tag=r.tag;bt.dataset.field=v.key;bt.setAttribute('aria-label',langName(r.tag)+', '+v.key+': '+G.labels[v.state]);bt.setAttribute('aria-pressed',String(r.tag===tag&&v.key===key));bt.append(badge(v.state),E('span',G.labels[v.state]));bt.onclick=()=>{tag=r.tag;key=v.key;render();persist();$('proofTitle').focus({preventScroll:innerWidth>710});};cell.append(bt);m.append(cell);}matrix.append(m);}
    let empty=$('emptyMatrix');if(empty)empty.remove();if(!rows.length){const z=E('p',a.rows.length?'No locales need inspection in this local proof.':'No target locales declared. Open a base with another language to compare.','empty');z.id='emptyMatrix';matrix.after(z);}
    $('activeTag').textContent=row?row.tag:'—';$('editBody').hidden=!row;$('noEdit').hidden=!!row;for(const id of ['proofPack','reviewTxt','reviewJson','saveWorkspace'])$(id).disabled=!!drafts.size;$('undo').hidden=!undoState;$('undo').disabled=!!drafts.size;
    if(!row)return;
    const tabs=$('fieldTabs');tabs.replaceChildren();for(const v of row.fields){const bt=E('button',v.key);bt.dataset.key=v.key;bt.setAttribute('aria-pressed',String(v.key===key));bt.onclick=()=>{key=v.key;render();persist();$('fieldTabs').querySelector('[aria-pressed="true"]').focus();};tabs.append(bt);}
    $('baseText').textContent=f.base;$('baseText').lang=G.language(a.b.def);$('baseCode2').textContent=a.b.def;
    $('localLabel').textContent=langName(tag)+' '+key;$('localText').lang=G.language(tag);$('localText').value=drafts.has(stamp(tag,key))?drafts.get(stamp(tag,key)):rawLocal(f);$('fieldState').textContent=G.labels[f.state];$('route').textContent=row.uri;$('routeWarn').hidden=a.b.uri.includes('{locale}');updateActions(f,row);
  }
  $('localText').oninput=()=>{const {row,f}=chosen(analysis());toggleDraft(f);updateActions(f,row);persist();};
  $('save').onclick=()=>{try{const n=G.edit(w,tag,key,$('localText').value),k=stamp(tag,key);mark(n,'save text',null);drafts.delete(k);persist();render();$('proofTitle').focus({preventScroll:true});say('Saved '+tag+' '+key+' in the local overlay.');}catch(e){say(e.message);}};
  $('discard').onclick=()=>{drafts.delete(stamp(tag,key));persist();render();$('localText').focus();say('Edit discarded.');};
  $('useBase').onclick=()=>{try{const n=G.edit(w,tag,key,null),k=stamp(tag,key);mark(n,'use base text',null);drafts.delete(k);persist();render();$('proofTitle').focus({preventScroll:true});say('Local field removed; base text is now used. Undo is available.');}catch(e){say(e.message);}};
  $('keep').onclick=()=>{const f=chosen(analysis()).f;mark(G.approve(w,tag,key,f.state!=='approved'),'review mark',null);say(f.state==='approved'?'Review mark removed.':'Identical text marked intentional.');};
  $('undo').onclick=()=>{const u=undoState;if(!u)return;w=u.ws;tag=u.tag;key=u.key;filter=u.filter;drafts.clear();for(const e of u.drafts)drafts.set(...e);undoState=null;persist();render();$('proofTitle').focus({preventScroll:true});say('Undid '+u.change+'.');};
  for(const [id,v] of [['allFilter',false],['inspectFilter',true]])$(id).onclick=()=>{filter=v;render();persist();};
  function download(name,data,type){const a=E('a'),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);say('Prepared '+name+'.');}
  $('localeJson').onclick=()=>download(G.filename(tag),w.overlays[tag],'application/json');
  $('proofPack').onclick=()=>download('glossward-proof.zip',GWP.pack(w),'application/zip');
  $('reviewJson').onclick=()=>download('glossward-review.json',G.report(w),'application/json');
  const notes=()=>{const a=analysis(),out=['GLOSSWARD · LOCALIZATION PROOF',a.b.x.name||'Untitled item','Base: '+a.b.def+' · '+a.rows.length+' target locales','','Local files only. Distinct text is not a translation-quality judgment.',''];for(const r of a.rows){out.push(langName(r.tag)+' ['+r.tag+']',r.uri,r.loaded?'Local file supplied':'No local file supplied');for(const f of r.fields){out.push('  '+f.key+': '+G.labels[f.state],'    Base: '+JSON.stringify(f.base));if(r.loaded&&f.state!=='missing')out.push('    Local: '+(f.state==='invalid'?'[non-text JSON value]':JSON.stringify(f.local)));}out.push('');}return out.join('\n');};
  $('reviewTxt').onclick=()=>download('glossward-review.txt',notes(),'text/plain;charset=utf-8');$('saveWorkspace').onclick=()=>download('review.glossward.json',JSON.stringify(w),'application/json');
  function dropPending(){pending=null;$('confirmPanel').hidden=true;$('importError').textContent='';}
  function forgetState(){const t=$('importTag').value;$('forget').hidden=$('kind').value!=='overlay'||!Object.prototype.hasOwnProperty.call(w.overlays,t);}
  function kindChanged(){fileSeq++;dropPending();const kind=$('kind').value;$('paste').value='';$('jsonFile').value='';$('tagWrap').hidden=kind!=='overlay';forgetState();
    $('importHelp').textContent=kind==='base'?'Start a new proof. The base needs name or description and localization.default, locales and uri. Up to 100 KB.':kind==='overlay'?'Choose the declared language for this local file. The file name does not determine the language. Up to 100 KB.':'Restore a Glossward v1 workspace, including review marks. Up to 2 MB.';
  }
  $('openFiles').onclick=()=>{const a=analysis();$('importTag').replaceChildren();for(const r of a.rows){const opt=E('option',langName(r.tag)+' · '+r.tag);opt.value=r.tag;$('importTag').append(opt);}$('importTag').value=tag;$('kind').querySelector('[value=overlay]').disabled=!a.rows.length;$('kind').value='base';kindChanged();$('files').showModal();$('kind').focus();};
  $('kind').onchange=kindChanged;$('importTag').onchange=()=>{dropPending();forgetState();};$('paste').oninput=()=>{fileSeq++;dropPending();};
  $('jsonFile').onchange=async()=>{dropPending();const f=$('jsonFile').files[0];if(!f)return;const seq=++fileSeq,limit=$('kind').value==='workspace'?G.TOTAL:G.LIMIT;
    try{if(f.size>limit)throw Error('File exceeds '+(limit/1000)+' KB.');const t=await f.text();if(seq!==fileSeq)return;$('paste').value=t;$('paste').focus();}catch(e){if(seq===fileSeq){$('paste').value='';$('importError').textContent=e.message;}}};
  function stage(next,change,clear,select,summary){pending={next,change,clear,select};$('confirmTitle').textContent=summary;$('confirmCopy').textContent=clear==='all'?'Replaces the current workspace and its edits. Save your workspace first if you need both. You can undo once during this session.':'Only this language’s local file, pending edits and review marks are replaced. Other languages are unchanged.';$('confirmPanel').hidden=false;$('cancelImport').focus();}
  $('apply').onclick=()=>{dropPending();try{const kind=$('kind').value,raw=$('paste').value;if(!raw.trim())throw Error('Choose a file or paste its JSON first.');
    if(kind==='overlay'){const t=$('importTag').value;stage(G.overlay(w,t,raw),'import locale',t,[t,key],'Use this '+langName(t)+' file?');}
    else{const n=kind==='base'?G.fresh(raw):G.restore(raw),a=G.analyze(n);stage(n,kind==='base'?'replace base':'restore workspace','all',[a.rows[0]?.tag||'',a.b.keys[0]],'Open '+(a.b.x.name||'untitled item')+' · '+a.rows.length+' target locales?');}
  }catch(e){$('importError').textContent=e.message;$('paste').focus();}};
  $('forget').onclick=()=>{dropPending();const t=$('importTag').value;try{const n=G.validate(w);delete n.overlays[t];delete n.approvals[t];stage(n,'remove locale file',t,[t,key],'Remove the local '+langName(t)+' file?');$('confirmCopy').textContent='Only this local copy, its pending edits and its marks leave this desk. The original file on your computer is not changed.';}catch(e){$('importError').textContent=e.message;}};
  $('resetDemo').onclick=()=>{dropPending();stage(G.demo(),'load example','all',['fr','description'],'Open the Cirrus No. 7 example?');};
  $('cancelImport').onclick=()=>{dropPending();$('apply').focus();};
  $('confirmImport').onclick=()=>{if(!pending)return;const p=pending;mark(p.next,p.change,p.clear,p.select);$('files').close();say('Local files applied.');};
  $('closeFiles').onclick=()=>$('files').close();$('files').addEventListener('close',()=>{fileSeq++;dropPending();$('openFiles').focus({preventScroll:true});});
  $('about').onclick=()=>{$('guide').showModal();$('closeGuide').focus();};$('closeGuide').onclick=()=>$('guide').close();
  readSession();render();persist();if(loadNote)say(loadNote);
})();
