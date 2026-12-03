/** Gestion générique des évaluations V7. Données sources persistées dans IndexedDB. */
import { AbsenceApp } from '../core/AbsenceApp.js';
import { db } from '../core/database.js';

const id = prefix => `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;
const parseScore = value => { if (value == null || String(value).trim()==='') return null; const n=Number(String(value).trim().replace(',','.')); return Number.isFinite(n)?n:NaN; };
const methods = {
  async renderEvaluationsView() {
    const classes=(await db.getAll('classes')).filter(c=>!c.archived);
    const select=document.getElementById('eval-class'); if(!select)return;
    const current=select.value;
    select.innerHTML=classes.map(c=>`<option value="${this.escapeHtml(c.id)}">${this.escapeHtml(c.name||c.id)}</option>`).join('');
    if(classes.some(c=>c.id===current))select.value=current;
    const cfg=await db.get('settings',`evaluationSettings_${this.activeSchoolYear}`);
    document.getElementById('eval-calc-mode').value=cfg?.value?.mode||'coefficient';
    document.getElementById('eval-annual-mode').value=cfg?.value?.annualMode||'semesters';
    document.getElementById('eval-pass-threshold').value=cfg?.value?.passThreshold??10;
    await this.evaluationClassChanged();
  },
  async evaluationClassChanged() {
    const classId=document.getElementById('eval-class')?.value; if(!classId)return;
    const evaluations=(await db.getAll('evaluations')).filter(e=>e.classId===classId&&e.schoolYear===this.activeSchoolYear&&!e.archived).sort((a,b)=>(a.semester-b.semester)||(a.period-b.period)||a.title.localeCompare(b.title,'fr'));
    const sel=document.getElementById('eval-select'), previous=sel.value;
    sel.innerHTML=evaluations.map(e=>`<option value="${this.escapeHtml(e.id)}">S${e.semester} · P${e.period} · ${this.escapeHtml(e.title)}</option>`).join('');
    if(evaluations.some(e=>e.id===previous))sel.value=previous;
    this.renderEvaluationEntry(); await this.renderEvaluationResults();
  },
  async seedPeriodicEvaluations() {
    const classId=document.getElementById('eval-class').value; if(!classId)return;
    const existing=await db.getAll('evaluations');
    for(let i=1;i<=5;i++) if(!existing.some(e=>e.classId===classId&&e.schoolYear===this.activeSchoolYear&&e.periodicNumber===i)) {
      await db.put('evaluations',{id:id('eval'),classId,schoolYear:this.activeSchoolYear,category:'Contrôles périodiques',title:`Contrôle ${i}`,semester:i<=2?1:2,period:i,maxScore:20,coefficient:1,includedInAverage:true,periodicNumber:i,status:'open',createdAt:new Date().toISOString()});
    }
    await this.registerChange(); await this.evaluationClassChanged(); this.showToast('Les cinq contrôles sont prêts.');
  },
  async createEvaluation() {
    const classId=document.getElementById('eval-class').value,title=document.getElementById('eval-title').value.trim(),category=document.getElementById('eval-category').value.trim()||'Autres';
    const max=parseScore(document.getElementById('eval-max').value),coefficient=parseScore(document.getElementById('eval-coeff').value),period=Number(document.getElementById('eval-period').value),semester=Number(document.getElementById('eval-semester').value);
    if(!classId||!title||!Number.isFinite(max)||max<=0||!Number.isFinite(coefficient)||coefficient<=0){this.showToast('Vérifiez l’intitulé, le barème et le coefficient.','error');return;}
    await db.put('evaluations',{id:id('eval'),classId,schoolYear:this.activeSchoolYear,title,category,semester,period,maxScore:max,coefficient,includedInAverage:true,status:'open',createdAt:new Date().toISOString()});
    document.getElementById('eval-title').value=''; await this.registerChange(); await this.evaluationClassChanged();
  },
  async renderEvaluationEntry() {
    const evaluation=await db.get('evaluations',document.getElementById('eval-select')?.value); const body=document.getElementById('eval-entry-body'); if(!body)return;
    if(!evaluation){body.innerHTML='<tr><td colspan="4">Créez une évaluation ou préparez les cinq contrôles.</td></tr>';document.getElementById('eval-indicators').innerHTML='';return;}
    const students=(await db.getAll('students')).filter(s=>s.classId===evaluation.classId&&!s.archived).sort((a,b)=>(a.importOrder||0)-(b.importOrder||0)||`${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`,'fr'));
    const all=await db.getAll('evaluationResults'), rows=students.map(s=>({student:s,result:all.find(r=>r.evaluationId===evaluation.id&&r.studentId===s.id)}));
    document.getElementById('eval-entry-title').textContent=`${evaluation.title} · /${evaluation.maxScore}`;
    const scores=rows.map(x=>x.result?.score).filter(Number.isFinite),mean=scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null;
    document.getElementById('eval-indicators').innerHTML=[['Élèves',students.length],['Notes saisies',scores.length],['Manquantes',students.length-scores.length],['Moyenne provisoire',mean==null?'—':mean.toFixed(2)],['Minimum',scores.length?Math.min(...scores):'—'],['Maximum',scores.length?Math.max(...scores):'—']].map(([a,b])=>`<div class="card"><b>${this.escapeHtml(a)}</b><div class="big">${this.escapeHtml(b)}</div></div>`).join('');
    body.innerHTML=rows.map(({student:s,result:r},i)=>`<tr><td>${i+1}</td><td>${this.escapeHtml(`${s.nom||''} ${s.prenom||''}`)}</td><td><input aria-label="Note de ${this.escapeHtml(s.prenom||s.nom)}" class="form-control evaluation-score" data-student="${this.escapeHtml(s.id)}" type="text" inputmode="decimal" value="${r?.score??''}" placeholder="—"></td><td><select class="form-control evaluation-status" data-student="${this.escapeHtml(s.id)}"><option value="">Note / non renseigné</option><option value="ABSENT" ${r?.status==='ABSENT'?'selected':''}>Absent</option><option value="ABSENT_JUSTIFIED" ${r?.status==='ABSENT_JUSTIFIED'?'selected':''}>Absent justifié</option><option value="ABSENT_UNJUSTIFIED" ${r?.status==='ABSENT_UNJUSTIFIED'?'selected':''}>Absent non justifié</option><option value="EXEMPT" ${r?.status==='EXEMPT'?'selected':''}>Dispensé</option></select></td></tr>`).join('');
    body.querySelectorAll('.evaluation-score').forEach(input=>{input.addEventListener('change',()=>this.saveEvaluationScore(evaluation,input.dataset.student,input.value));input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const list=[...body.querySelectorAll('.evaluation-score')];list[list.indexOf(input)+1]?.focus();}});});
    body.querySelectorAll('.evaluation-status').forEach(sel=>sel.addEventListener('change',()=>this.saveEvaluationScore(evaluation,sel.dataset.student,body.querySelector(`.evaluation-score[data-student="${CSS.escape(sel.dataset.student)}"]`)?.value,sel.value)));
  },
  async saveEvaluationScore(evaluation,studentId,value,status) {
    const score=parseScore(value); if(Number.isNaN(score)||score<0||score>evaluation.maxScore){this.showToast(`La note doit être comprise entre 0 et ${evaluation.maxScore}.`,'error');await this.renderEvaluationEntry();return;}
    const all=await db.getAll('evaluationResults'),old=all.find(r=>r.evaluationId===evaluation.id&&r.studentId===studentId);
    if(score===null&&!status){if(old)await db.delete('evaluationResults',old.id);} else await db.put('evaluationResults',{...(old||{}),id:old?.id||id('result'),evaluationId:evaluation.id,studentId,classId:evaluation.classId,schoolYear:evaluation.schoolYear,score,status:status||'',updatedAt:new Date().toISOString()});
    const state=document.getElementById('eval-save-state');state.textContent='Enregistré automatiquement';await this.registerChange();this.showSaveIndicator();await this.renderEvaluationEntry();await this.renderEvaluationResults();
  },
  async saveEvaluationSettings() {
    const pass=parseScore(document.getElementById('eval-pass-threshold').value);if(!Number.isFinite(pass)||pass<0||pass>20){this.showToast('Le seuil doit être compris entre 0 et 20.','error');return;}
    await db.put('settings',{key:`evaluationSettings_${this.activeSchoolYear}`,value:{mode:document.getElementById('eval-calc-mode').value,annualMode:document.getElementById('eval-annual-mode').value,passThreshold:pass}});await this.registerChange();await this.renderEvaluationResults();
  },
  async renderEvaluationResults() {
    const host=document.getElementById('eval-results'),classId=document.getElementById('eval-class')?.value;if(!host||!classId)return;
    const evals=(await db.getAll('evaluations')).filter(e=>e.classId===classId&&e.schoolYear===this.activeSchoolYear&&!e.archived&&e.includedInAverage).sort((a,b)=>(a.semester-b.semester)||(a.period-b.period)||a.title.localeCompare(b.title,'fr'));
    const results=await db.getAll('evaluationResults'),students=(await db.getAll('students')).filter(s=>s.classId===classId&&!s.archived).sort((a,b)=>`${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`,'fr'));
    const average=(s,evs)=>{let n=0,d=0;for(const e of evs){const r=results.find(x=>x.evaluationId===e.id&&x.studentId===s.id);if(Number.isFinite(r?.score)){n+=(r.score/e.maxScore*20)*e.coefficient;d+=e.coefficient;}}return d?n/d:null;};
    const cfg=(await db.get('settings',`evaluationSettings_${this.activeSchoolYear}`))?.value||{},annualMode=cfg.annualMode||'semesters';
    const headings=evals.map(e=>`<th>${this.escapeHtml(e.title)}</th>`).join('')+'<th>Moy. S1</th><th>Moy. S2</th><th>Annuelle</th>';
    host.innerHTML=`<div class="table-scroll"><table class="data-table"><thead><tr><th>Élève</th>${headings}</tr></thead><tbody>${students.map(s=>{const vals=evals.map(e=>{const r=results.find(x=>x.evaluationId===e.id&&x.studentId===s.id);return r&&Number.isFinite(r.score)?(r.score/e.maxScore*20).toFixed(2):r?.status||'—';});const a=average(s,evals.filter(e=>e.semester===1)),b=average(s,evals.filter(e=>e.semester===2));const all=average(s,evals),annual=annualMode==='evaluations'?all:(a!==null&&b!==null?(a+b)/2:(a??b));const provisional=annualMode==='evaluations'?evals.some(e=>!results.some(r=>r.evaluationId===e.id&&r.studentId===s.id&&Number.isFinite(r.score))):a===null||b===null;return `<tr><td>${this.escapeHtml(`${s.nom||''} ${s.prenom||''}`)}</td>${vals.map(v=>`<td>${this.escapeHtml(v)}</td>`).join('')}<td>${a===null?'—':a.toFixed(2)}</td><td>${b===null?'—':b.toFixed(2)}</td><td>${annual===null?'—':`${annual.toFixed(2)}${provisional?' · provisoire':''}`}</td></tr>`;}).join('')}</tbody></table></div><p class="help-text">Notes normalisées sur 20 · moyenne annuelle ${annualMode==='evaluations'?'pondérée des évaluations sélectionnées':'calculée à partir des deux semestres'} · cellules vides et statuts d’absence/dispense exclus.</p>`;
  },
  csvCell(value){return `"${String(value??'').replace(/"/g,'""')}"`;},
  async downloadEvaluationTemplate(){const classId=document.getElementById('eval-class').value;const rows=(await db.getAll('students')).filter(s=>s.classId===classId&&!s.archived);this.downloadEvalCsv(`Identifiant;Nom;Prénom;Note;Statut\n${rows.map(s=>[s.id,s.nom,s.prenom,'',''].map(v=>this.csvCell(v)).join(';')).join('\n')}`,`modele_evaluations_${this.activeSchoolYear}.csv`);},
  downloadEvalCsv(text,name){const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},
  async previewEvaluationImport(input){const file=input.files?.[0],evaluation=await db.get('evaluations',document.getElementById('eval-select').value);if(!file||!evaluation){this.showToast('Choisissez d’abord une évaluation.','error');input.value='';return;}
    const lines=(await file.text()).replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim());const split=line=>{const sep=line.includes(';')?';':',';const out=[];let value='',quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'&&line[i+1]==='"'&&quoted){value+='"';i++;}else if(ch==='"')quoted=!quoted;else if(ch===sep&&!quoted){out.push(value.trim());value='';}else value+=ch;}out.push(value.trim());return out;};
    const headers=split(lines.shift()).map(x=>x.trim().toLocaleLowerCase()),ix={id:headers.findIndex(x=>/id|identifiant/.test(x)),nom:headers.findIndex(x=>/nom/.test(x)),prenom:headers.findIndex(x=>/prénom|prenom/.test(x)),note:headers.findIndex(x=>/note|score/.test(x)),status:headers.findIndex(x=>/statut|status/.test(x))};
    if(ix.note<0){this.showToast('Colonne Note/Score introuvable.','error');input.value='';return;}
    const students=(await db.getAll('students')).filter(s=>s.classId===evaluation.classId&&!s.archived),known=new Map(students.map(s=>[s.id,s])),parsed=[],seen=new Set();
    for(const line of lines){const c=split(line),sid=ix.id>=0?c[ix.id]?.trim():'',nom=ix.nom>=0?c[ix.nom]?.trim().toLocaleLowerCase():'',prenom=ix.prenom>=0?c[ix.prenom]?.trim().toLocaleLowerCase():'';let st=sid?known.get(sid):null;if(!st&&nom&&prenom){const matches=students.filter(s=>String(s.nom).toLocaleLowerCase()===nom&&String(s.prenom).toLocaleLowerCase()===prenom);if(matches.length===1)st=matches[0];}
      const score=parseScore(c[ix.note]);const error=!st?'Élève non reconnu':seen.has(st.id)?'Doublon dans le fichier':Number.isNaN(score)||score!==null&&(score<0||score>evaluation.maxScore)?'Note hors barème ou invalide':'';if(st)seen.add(st.id);parsed.push({student:st,score,status:ix.status>=0?c[ix.status]||'':'',error});}
    this.pendingEvaluationImport={evaluation,parsed};const valid=parsed.filter(x=>!x.error&&x.student);const host=document.getElementById('eval-import-preview');host.classList.remove('hidden');host.innerHTML=`<h3>Aperçu avant importation</h3><p>${parsed.length} lignes · ${valid.length} lignes prêtes · ${parsed.filter(x=>x.error).length} erreurs. Les données ne sont pas encore modifiées.</p><ul>${parsed.slice(0,12).map(x=>`<li>${this.escapeHtml(x.student?`${x.student.nom} ${x.student.prenom}`:'Élève inconnu')} : ${x.score??'vide'} ${x.error?`— ${this.escapeHtml(x.error)}`:''}</li>`).join('')}</ul><div class="action-buttons-row"><button class="btn btn-primary" onclick="app.commitEvaluationImport('missing')">Ajouter uniquement les notes manquantes</button><button class="btn btn-secondary" onclick="app.commitEvaluationImport('replace')">Mettre à jour après confirmation</button><button class="btn btn-secondary" onclick="app.cancelEvaluationImport()">Annuler</button></div>`;
  },
  cancelEvaluationImport(){this.pendingEvaluationImport=null;document.getElementById('eval-import-preview').classList.add('hidden');document.getElementById('eval-import-file').value='';},
  async commitEvaluationImport(mode){const batch=this.pendingEvaluationImport;if(!batch)return;const old=await db.getAll('evaluationResults'),eligible=batch.parsed.filter(x=>x.student&&!x.error&&x.score!==null),overwrites=eligible.filter(x=>old.some(r=>r.evaluationId===batch.evaluation.id&&r.studentId===x.student.id));if(mode==='replace'&&overwrites.length&&!confirm(`${overwrites.length} notes existantes seront remplacées. Continuer ?`))return;
    if(mode==='replace'&&overwrites.length)await this.createLocalSafetyBackup('avant remplacement de notes importées');let imported=0,skipped=0;for(const x of eligible){const prev=old.find(r=>r.evaluationId===batch.evaluation.id&&r.studentId===x.student.id);if(prev&&mode==='missing'){skipped++;continue;}await db.put('evaluationResults',{id:prev?.id||id('result'),evaluationId:batch.evaluation.id,studentId:x.student.id,classId:batch.evaluation.classId,schoolYear:batch.evaluation.schoolYear,score:x.score,status:x.status,updatedAt:new Date().toISOString()});imported++;}await this.registerChange();this.cancelEvaluationImport();await this.renderEvaluationEntry();await this.renderEvaluationResults();this.showToast(`${imported} notes importées, ${skipped} ignorées.`);},
  async exportEvaluationResults(){const text=document.querySelector('#eval-results table')?.innerText;if(!text){this.showToast('Aucun résultat à exporter.','warning');return;}const rows=[...document.querySelectorAll('#eval-results tr')].map(tr=>[...tr.cells].map(td=>this.csvCell(td.textContent.trim())).join(';')).join('\n');this.downloadEvalCsv(rows,`resultats_${this.activeSchoolYear}.csv`);},
  printEvaluationResults(){const content=document.getElementById('eval-results')?.innerHTML;if(!content)return;this.openPrintReport(`Résultats des évaluations — ${this.activeSchoolYear}`,`<h1>Résultats des évaluations</h1><p>Année scolaire : ${this.escapeHtml(this.activeSchoolYear)}</p>${content}`);}
};
Object.assign(AbsenceApp.prototype,methods);
