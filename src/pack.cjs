/* Original minimal ZIP32 writer for local editorial handoff. Stored entries,
   UTF-8 names, fixed 1980-01-01 timestamp. No runtime library or compression. */
'use strict';
const GWP = (() => {
 const G=typeof GW!=='undefined'?GW:require('./engine.cjs'),utf=new TextEncoder();
 const table=Uint32Array.from({length:256},(_,v)=>{for(let k=0;k<8;k++)v=(v>>>1)^((v&1)?0xedb88320:0);return v>>>0;});
 function crc(bytes){let c=0xffffffff;for(const v of bytes)c=(c>>>8)^table[(c^v)&255];return(c^0xffffffff)>>>0;}
 function zip(items){
   const local=[],central=[];let off=0,csize=0;
   const head=n=>{const a=new Uint8Array(n),d=new DataView(a.buffer);return {a,u16:(o,v)=>d.setUint16(o,v,true),u32:(o,v)=>d.setUint32(o,v,true)};};
   for(const [filename,text] of items){const n=utf.encode(filename),v=utf.encode(text),sum=crc(v),h=head(30);h.u32(0,0x04034b50);h.u16(4,20);h.u16(6,0x0800);h.u16(12,33);h.u32(14,sum);h.u32(18,v.length);h.u32(22,v.length);h.u16(26,n.length);local.push(h.a,n,v);
     const c=head(46);c.u32(0,0x02014b50);c.u16(4,20);c.u16(6,20);c.u16(8,0x0800);c.u16(14,33);c.u32(16,sum);c.u32(20,v.length);c.u32(24,v.length);c.u16(28,n.length);c.u32(42,off);central.push(c.a,n);csize+=46+n.length;off+=30+n.length+v.length;
   }
   const end=head(22);end.u32(0,0x06054b50);end.u16(8,items.length);end.u16(10,items.length);end.u32(12,csize);end.u32(16,off);
   const out=new Uint8Array(off+csize+22);let at=0;for(const a of [...local,...central,end.a]){out.set(a,at);at+=a.length;}return out;
 }
 function entries(w){const a=G.analyze(w),m={format:'glossward-pack/1',defaultLocale:a.b.def,baseFile:'base.json',mapping:a.rows.map(r=>({locale:r.tag,localFile:r.loaded?'locales/'+G.filename(r.tag):null,uriPreview:r.uri}))};
   return [['README.txt','GLOSSWARD / TRANSLATION HANDOFF\n\nbase.json is the original base. locales/ contains only supplied or edited overlays.\nMap these local file names to their intended URI paths using mapping.json. The paths are previews; {id} remains literal. Nothing was fetched or published.\nreview.json records exact text states. A distinct string is not proof of translation quality.\nTo reopen all files and review decisions in Glossward, use the separate Save workspace export.\n'],['base.json',w.base],...a.rows.filter(r=>r.loaded).map(r=>['locales/'+G.filename(r.tag),w.overlays[r.tag]]),['mapping.json',JSON.stringify(m,null,2)+'\n'],['review.json',G.report(w)]];
 }
 return {crc,entries,pack:w=>zip(entries(w))};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GWP;
