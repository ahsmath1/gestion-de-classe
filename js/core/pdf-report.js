/** Générateur PDF local minimal pour les rapports HTML de l'application.
 * Aucun service distant ni bibliothèque CDN : fonctionne hors connexion.
 */
const PAGE_W = 595.28, PAGE_H = 841.89, LEFT = 42, RIGHT = 42, TOP = 48, BOTTOM = 46;

function pdfHex(value) {
  const map = {'€':0x80,'‚':0x82,'ƒ':0x83,'„':0x84,'…':0x85,'†':0x86,'‡':0x87,'ˆ':0x88,'‰':0x89,'Š':0x8a,'‹':0x8b,'Œ':0x8c,'Ž':0x8e,'‘':0x91,'’':0x92,'“':0x93,'”':0x94,'•':0x95,'–':0x96,'—':0x97,'˜':0x98,'™':0x99,'š':0x9a,'›':0x9b,'œ':0x9c,'ž':0x9e,'Ÿ':0x9f};
  let out='';
  for (const ch of String(value)) {
    let n = map[ch] ?? ch.charCodeAt(0);
    if (n > 255 || (n >= 0xd800 && n <= 0xdfff)) n = 63;
    out += n.toString(16).padStart(2,'0');
  }
  return `<${out.toUpperCase()}>`;
}
function cleanText(node) {
  return (node.textContent || '').replace(/\s+/g,' ').trim();
}
function wrap(text, maxChars) {
  const words = String(text).split(/\s+/); const lines=[]; let line='';
  for (const word of words) {
    if (!word) continue;
    if (line && (line+' '+word).length > maxChars) { lines.push(line); line=word; }
    else line = line ? line+' '+word : word;
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

function containsArabic(value) {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/.test(String(value));
}

// Pour l'arabe, le navigateur assure lui-même la composition des lettres,
// les ligatures et l'ordre bidirectionnel. Les pages sont ensuite intégrées
// comme images JPEG dans le PDF afin d'éviter toute perte de glyphes.
function createArabicRasterPdf(root, title) {
  if (typeof document === 'undefined' || !document.createElement) {
    throw new Error('La génération PDF avec caractères arabes nécessite un navigateur.');
  }
  const scale = 2;
  const pages = [];
  let canvas, ctx, y;
  const startPage = () => {
    canvas = document.createElement('canvas');
    canvas.width = Math.round(PAGE_W * scale);
    canvas.height = Math.round(PAGE_H * scale);
    ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Impossible de préparer la page PDF.');
    ctx.scale(scale, scale);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, PAGE_W, PAGE_H);
    ctx.strokeStyle = '#777'; ctx.lineWidth = 0.65;
    ctx.fillStyle = '#111';
    // Coordonnées Canvas : origine en haut à gauche (même repère pour tout le document).
    y = TOP;
  };
  const savePage = () => { if (canvas) pages.push(canvas); };
  const newPage = () => { savePage(); startPage(); };
  const ensure = height => { if (y + height > PAGE_H - BOTTOM) newPage(); };
  const drawText = (value, size=10, bold=false, indent=0, xOverride=null, yOverride=null) => {
    const str = String(value);
    const max = Math.max(28, Math.floor((PAGE_W-LEFT-RIGHT-indent)/(size*.51)));
    const lines = wrap(str, max);
    ensure(lines.length*(size+4)+7);
    for (const line of lines) {
      const rtl = containsArabic(line);
      ctx.save();
      ctx.font = `${bold ? '700' : '400'} ${size}px Arial, sans-serif`;
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = rtl ? 'right' : 'left';
      ctx.fillStyle = '#111';
      const x = xOverride === null ? (rtl ? PAGE_W-RIGHT-indent : LEFT+indent) : xOverride;
      const yy = yOverride === null ? y + size : yOverride;
      ctx.fillText(line, x, yy);
      ctx.restore();
      if (yOverride === null) y += size+4;
    }
    if (yOverride === null) y += 3;
  };
  const drawTable = el => {
    const rows = [...el.querySelectorAll('tr')].map(tr => [...tr.children].map(cleanText)).filter(r => r.length);
    if (!rows.length) return;
    const cols = Math.max(...rows.map(r => r.length));
    const widths = cols===3 ? [145,205,161] : Array(cols).fill((PAGE_W-LEFT-RIGHT)/cols);
    const total = widths.reduce((a,b)=>a+b,0), x0=LEFT;
    rows.forEach((row,ri) => {
      const cellLines = row.map((cell,i)=>wrap(cell,Math.max(8,Math.floor((widths[i]-12)/5.1))));
      const lineCount = Math.max(...cellLines.map(a=>a.length));
      const rh = Math.max(24,lineCount*12+10);
      ensure(rh+2);
      if (y + rh > PAGE_H - BOTTOM) newPage();
      const top=y, bottom=y+rh;
      if (ri===0) { ctx.fillStyle='#ebebeb'; ctx.fillRect(x0,top,total,rh); }
      ctx.strokeStyle='#777'; ctx.lineWidth=.65;
      ctx.beginPath(); ctx.moveTo(x0,top); ctx.lineTo(x0+total,top); ctx.moveTo(x0,bottom); ctx.lineTo(x0+total,bottom); ctx.stroke();
      let x=x0;
      for(let c=0;c<cols;c++){
        ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();
        const lines=cellLines[c]||[''];
        lines.forEach((line,j)=>{
          const rtl=containsArabic(line);ctx.save();ctx.font=`${ri===0?'700':'400'} 9px Arial, sans-serif`;ctx.direction=rtl?'rtl':'ltr';ctx.textAlign=rtl?'right':'left';ctx.fillStyle='#111';
          ctx.fillText(line,rtl?x+widths[c]-6:x+6,top+14+j*12);ctx.restore();
        });
        x+=widths[c];
      }
      ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();
      y=bottom;
    });
    y+=10;
  };
  const visit = node => {
    if(node.nodeType!==1)return;
    const tag=node.tagName.toLowerCase();
    if(['style','script'].includes(tag))return;
    if(tag==='table'){drawTable(node);return;}
    if(tag==='h1'){y+=5;drawText(cleanText(node),17,true);y+=5;return;}
    if(tag==='h2'){ensure(28);y+=4;ctx.beginPath();ctx.moveTo(LEFT,y);ctx.lineTo(PAGE_W-RIGHT,y);ctx.stroke();drawText(cleanText(node),13,true);return;}
    if(tag==='h3'){drawText(cleanText(node),11,true);return;}
    if(tag==='p'){drawText(cleanText(node),10,false);return;}
    if(tag==='li'){drawText('• '+cleanText(node),10,false,10);return;}
    if(tag==='br'){y+=12;return;}
    if(tag==='div'&&node.classList.contains('student-report'))y+=5;
    [...node.children].forEach(visit);
  };
  startPage();
  if (!String(root.textContent || '').trim()) drawText(title,17,true);
  [...root.children].forEach(visit);
  if (pages.length===0 || pages[pages.length-1]!==canvas) savePage();
  if (!pages.length) { drawText(title,10); savePage(); }

  // Assembleur PDF avec une image par page. Les octets JPEG sont conservés tels quels.
  const objects=[];
  const add=(value)=>{objects.push(value);return objects.length;};
  const catalogId=add(''), pagesId=add('');
  const pageIds=[];
  for(const pageCanvas of pages){
    const dataUrl=pageCanvas.toDataURL('image/jpeg',0.94);
    const base64=dataUrl.split(',')[1]||'';
    const raw=atob(base64); let jpeg='';
    for(let i=0;i<raw.length;i++)jpeg+=raw.charAt(i);
    const imageId=add({binary:`<< /Type /XObject /Subtype /Image /Width ${pageCanvas.width} /Height ${pageCanvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n${jpeg}\nendstream`});
    const stream=`q ${PAGE_W} 0 0 ${PAGE_H} 0 0 cm /Im0 Do Q`;
    const contentId=add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
    const pageId=add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /XObject << /Im0 ${imageId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    pageIds.push(pageId);
  }
  objects[catalogId-1]=`<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId-1]=`<< /Type /Pages /Kids [${pageIds.map(id=>`${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
  let pdf='%PDF-1.4\n%PDF-ARABIC-RASTER\n';const offsets=[0];
  objects.forEach((obj,i)=>{
    offsets.push(pdf.length);
    pdf+=`${i+1} 0 obj\n${typeof obj==='string'?obj:obj.binary}\nendobj\n`;
  });
  const xref=pdf.length;pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
  for(let i=1;i<offsets.length;i++)pdf+=`${String(offsets[i]).padStart(10,'0')} 00000 n \n`;
  pdf+=`trailer\n<< /Size ${objects.length+1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const bytes=new Uint8Array(pdf.length);for(let i=0;i<pdf.length;i++)bytes[i]=pdf.charCodeAt(i)&255;
  return new Blob([bytes],{type:'application/pdf'});
}

export function createReportPdf(html, title='Rapport') {
  const doc = new DOMParser().parseFromString(`<section>${html}</section>`, 'text/html');
  const root = doc.body;
  if (containsArabic(root.textContent) || containsArabic(title)) return createArabicRasterPdf(root, title);
  const pages=[]; let ops=[]; let y=PAGE_H-TOP;
  const newPage=()=>{ if (ops.length) pages.push(ops.join('\n')); ops=[]; y=PAGE_H-TOP; };
  const ensure=(height)=>{ if (y-height < BOTTOM) newPage(); };
  const text=(value,size=10,bold=false,indent=0)=>{
    const max=Math.max(28,Math.floor((PAGE_W-LEFT-RIGHT-indent)/(size*.51)));
    const lines=wrap(value,max); ensure(lines.length*(size+4)+4);
    for(const line of lines){ops.push(`BT /${bold?'F2':'F1'} ${size} Tf ${LEFT+indent} ${y} Td ${pdfHex(line)} Tj ET`);y-=size+4;}
    y-=3;
  };
  const table=(el)=>{
    const rows=[...el.querySelectorAll('tr')].map(tr=>[...tr.children].map(cleanText)).filter(r=>r.length);
    if(!rows.length)return;
    const cols=Math.max(...rows.map(r=>r.length)); const widths=cols===3?[145,205,161]:Array(cols).fill((PAGE_W-LEFT-RIGHT)/cols);
    const total=widths.reduce((a,b)=>a+b,0); const x0=LEFT;
    rows.forEach((row,ri)=>{
      const cellLines=row.map((cell,i)=>wrap(cell,Math.max(8,Math.floor((widths[i]-12)/5.1))));
      const lineCount=Math.max(...cellLines.map(a=>a.length)); const rh=Math.max(24,lineCount*12+10);
      ensure(rh+2);
      if(y-rh<BOTTOM){newPage();}
      const top=y, bottom=y-rh;
      if(ri===0) ops.push(`q 0.92 g ${x0} ${bottom} ${total} ${rh} re f Q`);
      ops.push(`0.65 w ${x0} ${top} m ${x0+total} ${top} l S ${x0} ${bottom} m ${x0+total} ${bottom} l S`);
      let x=x0;
      for(let c=0;c<cols;c++){
        ops.push(`${x} ${top} m ${x} ${bottom} l S`);
        const lines=cellLines[c]||[''];
        lines.forEach((line,j)=>ops.push(`BT /${ri===0?'F2':'F1'} 9 Tf ${x+6} ${top-14-j*12} Td ${pdfHex(line)} Tj ET`));
        x+=widths[c];
      }
      ops.push(`${x} ${top} m ${x} ${bottom} l S`); y=bottom;
    });
    y+=10;
  };
  const visit=(node)=>{
    if(node.nodeType!==1)return;
    const tag=node.tagName.toLowerCase();
    if(['style','script'].includes(tag))return;
    if(tag==='table'){table(node);return;}
    if(/^h1$/.test(tag)){y-=5;text(cleanText(node),17,true);y-=5;return;}
    if(/^h2$/.test(tag)){ensure(28);y-=4;ops.push(`${LEFT} ${y+3} m ${PAGE_W-RIGHT} ${y+3} l S`);text(cleanText(node),13,true);return;}
    if(tag==='h3'){text(cleanText(node),11,true);return;}
    if(tag==='p'){text(cleanText(node),10,false);return;}
    if(tag==='li'){text('• '+cleanText(node),10,false,10);return;}
    if(['br'].includes(tag)){y-=12;return;}
    if(tag==='div' && node.classList.contains('student-report')){y-=5;}
    [...node.children].forEach(visit);
  };
  [...root.children].forEach(visit);
  if(ops.length)pages.push(ops.join('\n'));
  if(!pages.length)pages.push(`BT /F1 10 Tf ${LEFT} ${PAGE_H-TOP} Td ${pdfHex(title)} Tj ET`);

  const objects=[]; const add=(s)=>{objects.push(s);return objects.length;};
  const catalogId=add(''); const pagesId=add('');
  const font1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const font2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const pageIds=[];
  for(const content of pages){
    const stream=content+'\n';
    const contentId=add(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
    const pageId=add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${font1} 0 R /F2 ${font2} 0 R >> >> /Contents ${contentId} 0 R >>`);
    pageIds.push(pageId);
  }
  objects[catalogId-1]=`<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId-1]=`<< /Type /Pages /Kids [${pageIds.map(id=>`${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;
  let pdf='%PDF-1.4\n%PDFREPORT\n'; const offsets=[0];
  objects.forEach((obj,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`;});
  const xref=pdf.length;pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
  for(let i=1;i<offsets.length;i++)pdf+=`${String(offsets[i]).padStart(10,'0')} 00000 n \n`;
  pdf+=`trailer\n<< /Size ${objects.length+1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf],{type:'application/pdf'});
}
