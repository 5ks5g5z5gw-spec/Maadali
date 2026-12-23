// Builds pdf/finals-<grade>-<subject>.pdf from finals.js. Run after editing finals.js:
//   npm i playwright @fontsource/ibm-plex-sans-arabic && node tools/make-booklets.js
// FONT_DIR may point at the folder holding the font's .woff2 files.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const root=path.join(__dirname,'..'),out=path.join(root,'pdf');
const FINALS=new Function(fs.readFileSync(path.join(root,'finals.js'),'utf8')+';return FINALS')();
const PRACTICE=require('./booklet-practice.js');
const SUB={arabic:'اللغة العربية',english:'اللغة الإنجليزية',math:'الرياضيات',science:'العلوم',social:'الاجتماعيات',islamic:'التربية الإسلامية'};
const GRADE={6:'السادس',7:'السابع',8:'الثامن',9:'التاسع'};
const fdir=process.env.FONT_DIR||path.join(root,'node_modules/@fontsource/ibm-plex-sans-arabic/files');
const face=['arabic','latin'].flatMap(s=>[400,700].map(w=>`@font-face{font-family:Plex;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(fdir,`ibm-plex-sans-arabic-${s}-${w}-normal.woff2`)).toString('base64')});${s==='arabic'?'unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFC':''}}`)).join('');
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const lines=(q,a,sub)=>/أربعة أبيات/.test(q)?4:/\(أ\)/.test(q)?(q.match(/\([أبجد]\)/g)||[]).length:/^(Write a|اكتب (في|فقرتين))/.test(q)?9:/passage/.test(q)?1:sub==='math'?4:a.length>110?4:a.length>45?3:2;
function html(g,sub){
  const src=FINALS[g+sub],pr=PRACTICE[g+sub]||{},used=new Set();
  const d={n:src.n,q:src.q.map(x=>{const y=(pr.q||[]).find(y=>x[0].startsWith(y[0]));if(!y)return x;used.add(y);return[y[1],y[2],x[2]]})};
  for(const y of pr.q||[])if(!used.has(y))throw Error('No question starts with: '+y[0]+' ('+g+sub+')');
  if(pr.p)d.q.sort((a,b)=>/passage/.test(b[0])-/passage/.test(a[0]));
  const dir=sub==='english'?'ltr':'rtl';
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>مذكرة ${SUB[sub]} - الصف ${GRADE[g]}</title><style>${face}
*{box-sizing:border-box}body{margin:0;font:400 12.5pt/1.65 Plex,sans-serif;color:#14213d}
header{background:#5b4bdb;color:#fff;border-radius:14px;padding:14px 20px;display:flex;justify-content:space-between;align-items:center}h1{font-size:19pt;margin:0;line-height:1.4}header p{margin:0;font-size:11pt}
.me{display:flex;gap:22px;margin:16px 0 8px}.me span{flex:1;border-bottom:1px solid #9aa8bf;padding-bottom:3px}.me span:last-child{flex:.7}
.tip{background:#eeecff;border-radius:10px;padding:8px 14px;font-size:10.5pt;margin-bottom:6px}
.pas{border:1px solid #cfd6e4;border-radius:10px;padding:10px 14px;margin:10px 0 4px}.q{break-inside:avoid;padding:11px 0 4px}.h{display:flex;gap:10px;align-items:flex-start}.n{flex:none;background:#5b4bdb;color:#fff;width:27px;height:27px;border-radius:50%;text-align:center;line-height:27px;font-weight:700;font-size:11pt}.t{flex:1;font-weight:700}.c{flex:none;font-size:9pt;color:#5b6780;padding-top:4px}
.l{border-bottom:1px dotted #8a97ad;height:29px}
.ans{break-before:page}.ans h2{font-size:17pt;margin:0 0 4px;color:#5b4bdb}.a{break-inside:avoid;display:flex;gap:10px;padding:9px 0;border-bottom:1px solid #e8ecf3}.a div{flex:1}.a small{display:block;color:#5b6780;font-size:10pt}
.note{font-size:9.5pt;color:#5b6780;margin-top:14px;break-inside:avoid}</style>
<header><div><h1>مذكرة الفاينل: ${SUB[sub]}</h1><p>الصف ${GRADE[g]} · الفصل الدراسي الأول</p></div><h1>هدفي</h1></header>
<div class="me"><span>الاسم:</span><span>التاريخ:</span><span>النتيجة: &emsp;&emsp; من ${d.q.length}</span></div>
<div class="tip">حل الأسئلة بدون ما تشوف الإجابات، وبعدها صحّح لنفسك من آخر المذكرة وحط درجة لكل سؤال صحيح.</div>
${pr.p?`<p class="pas" dir="ltr">${esc(pr.p)}</p>`:''}${d.q.map((x,i)=>`<div class="q"><div class="h"><span class="n">${i+1}</span><span class="t" dir="${dir}">${esc(x[0])}</span><span class="c">تكرر في ${x[2]} من ${d.n}</span></div>${'<div class="l"></div>'.repeat(lines(x[0],x[1],sub))}</div>`).join('')}
<section class="ans"><h2>الإجابات</h2>${d.q.map((x,i)=>`<div class="a"><span class="n">${i+1}</span><div dir="${dir}"><small>${esc(x[0])}</small>${esc(x[1])}</div></div>`).join('')}
<p class="note">التكرار محسوب من ${d.n} اختبارات رسمية على المنهج الجديد (2025 و2026)، ويشمل السؤال نفسه أو فكرته بصيغة أو أرقام ثانية، وبعض الجمل والقطع كُتبت للتدريب. هذه المذكرة للمراجعة وليست توقعًا للاختبار، ولا تغني عن الكتاب المدرسي.</p></section></html>`}
(async()=>{fs.mkdirSync(out,{recursive:true});const b=await chromium.launch(),p=await b.newPage();
  for(const g of [6,7,8,9])for(const sub in SUB){await p.setContent(html(g,sub));await p.evaluate(()=>document.fonts.ready);
    await p.pdf({path:path.join(out,`finals-${g}-${sub}.pdf`),format:'A4',printBackground:true,margin:{top:'14mm',bottom:'16mm',left:'14mm',right:'14mm'},displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="width:100%;text-align:center;font-size:9px;color:#5b6780"><span class="pageNumber"></span> / <span class="totalPages"></span></div>'})}
  await b.close()})();
