import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createReportPdf } from '../js/core/pdf-report.js';

// DOM minimaliste pour tester le générateur PDF dans Node sans dépendance externe.
class TestNode {
  constructor(tag, attrs='') { this.nodeType=1; this.tagName=tag.toUpperCase(); this.children=[]; this.parent=null; this.attrs=attrs; }
  get textContent(){ return this.children.map(c=>c.nodeType===3?c.textContent:c.textContent).join(''); }
  get classList(){ return {contains:(name)=>new RegExp(`(?:^|\\s)${name}(?:\\s|$)`).test((this.attrs.match(/class=["']([^"']*)["']/i)||[])[1]||'')}; }
  querySelectorAll(tag){ const out=[]; const walk=n=>n.children.forEach(c=>{if(c.nodeType===1){if(c.tagName.toLowerCase()===tag)out.push(c);walk(c);}});walk(this);return out; }
}
globalThis.DOMParser = class { parseFromString(source){
  const root=new TestNode('section'), stack=[root];
  const tokens=source.match(/<[^>]+>|[^<]+/g)||[];
  for(const token of tokens){
    if(token.startsWith('</')){const tag=token.slice(2,-1).trim().toUpperCase();while(stack.length>1){const n=stack.pop();if(n.tagName===tag)break;}continue;}
    if(token.startsWith('<')){const m=token.match(/^<([a-zA-Z0-9]+)([\s\S]*?)\/?\s*>$/);if(!m)continue;const node=new TestNode(m[1],m[2]);stack.at(-1).children.push(node);node.parent=stack.at(-1);if(!['br','hr','img','meta','link','input'].includes(m[1].toLowerCase())&&!token.endsWith('/>'))stack.push(node);continue;}
    const value=token.replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
    stack.at(-1).children.push({nodeType:3,textContent:value});
  }
  return {body:{children:[root]}};
}};

const sample='<h1>Rapport individuel</h1><p>Année scolaire : 2026/2027</p><h2>2AC-12</h2><div class="student-report"><h3>Élève Démonstration</h3><p>Absences : 4 | Retards : 1</p><table><thead><tr><th>Date</th><th>Heure du cours</th><th>Type</th></tr></thead><tbody><tr><td>14/11/2026</td><td>08:00 – 09:00</td><td>Absence</td></tr></tbody></table></div>';
const blob=createReportPdf(sample,'Rapport test');
assert.equal(blob.type,'application/pdf','Le générateur doit produire un Blob PDF.');
const bytes=new Uint8Array(await blob.arrayBuffer());
const signature=new TextDecoder().decode(bytes.slice(0,8));
const ending=new TextDecoder().decode(bytes.slice(-5));
assert.equal(signature,'%PDF-1.4','Le fichier doit avoir une signature PDF valide.');
assert.equal(ending,'%%EOF','Le fichier doit avoir une fin PDF valide.');

const root = new URL('../', import.meta.url);
const followup = fs.readFileSync(new URL('js/modules/pedagogical-followup.js', root), 'utf8');
const stats = fs.readFileSync(new URL('js/modules/statistics-history.js', root), 'utf8');
const sw = fs.readFileSync(new URL('service-worker.js', root), 'utf8');
assert.match(followup, /new File\(\[pdfBlob\],fileName,\{type:'application\/pdf'/, 'Le partage doit utiliser un véritable File PDF.');
assert.match(followup, /navigator\.canShare\(\{files:\[file\]\}\)/, 'La prise en charge du partage de fichiers doit être vérifiée.');
assert.match(followup, /navigator\.share\(\{files:\[file\],title:/, 'Le partage natif doit envoyer le fichier.');
assert.match(followup, /Télécharger \/ Enregistrer le PDF/, 'Un bouton de secours doit rester disponible.');
assert.match(followup, /openPdfReport\(title,html\)/, 'Le flux PDF dédié doit être présent.');
assert.doesNotMatch(stats, /window\.open\(/, 'Le rapport des absences et retards ne doit pas ouvrir de fenêtre.');
assert.match(stats, /this\.openPdfReport\(/, 'Le rapport d’absences/retards doit utiliser le flux PDF natif.');
assert.match(sw, /js\/core\/pdf-report\.js/, 'Le générateur doit être précaché pour le mode hors ligne.');
assert.match(sw, /v7\.3\.1/, 'Le nom du cache doit être renouvelé.');
console.log('Tests PDF V7.3.1 réussis : Blob PDF valide, File, canShare, share, secours, absence de popup sur ce rapport et cache offline.');
