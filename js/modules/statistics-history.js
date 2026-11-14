/** V7 — module métier : statistics-history. Méthodes conservées et regroupées par domaine. */
import { AbsenceApp } from '../core/AbsenceApp.js';
import { db } from '../core/database.js';

const methods = {
  async renderStats() {
      await this.initAttendanceReportControls();
      const classes = await db.getAll('classes');
      const classFilterSelect = document.getElementById('stats-class-filter');
      
      if (classFilterSelect.options.length <= 1) {
        classes.forEach(c => {
          const opt = document.createElement('option');
          opt.value = c.id;
          opt.innerText = c.name;
          classFilterSelect.appendChild(opt);
        });
      }
  
      const selectedClass = classFilterSelect.value;
      const selectedPeriod = document.getElementById('stats-period-filter').value;
  
      let allAttendance = await db.getAll('attendance');
  
      if (selectedClass !== 'ALL') {
        allAttendance = allAttendance.filter(a => a.classId === selectedClass);
      }
  
      // Filtre Période
      const [sy] = this.activeSchoolYear.split('/').map(Number);
      const startYear = `${sy}-09-01`;
      const s1End = `${sy+1}-01-31`;
      const s2Start = `${sy+1}-02-01`;
      const endYear = `${sy+1}-06-30`;
      if (selectedPeriod === 'S1') allAttendance = allAttendance.filter(a => a.date >= startYear && a.date <= s1End);
      if (selectedPeriod === 'S2') allAttendance = allAttendance.filter(a => a.date >= s2Start && a.date <= endYear);
  
      const totalA = allAttendance.filter(a => a.status === 'A').length;
      const totalR = allAttendance.filter(a => a.status === 'R').length;
  
      const summaryCards = document.getElementById('stats-summary-cards');
      summaryCards.innerHTML = `
        <div class="stat-card"><div class="stat-number" style="color:var(--accent-a);">${totalA}</div><div>Total Absences</div></div>
        <div class="stat-card"><div class="stat-number" style="color:var(--accent-r);">${totalR}</div><div>Total Retards</div></div>
        <div class="stat-card"><div class="stat-number">${totalA + totalR}</div><div>Total Incidents</div></div>
      `;
  
      // Top élèves absents
      const studentCounts = {};
      allAttendance.forEach(a => {
        if (!studentCounts[a.studentId]) studentCounts[a.studentId] = { a: 0, r: 0 };
        if (a.status === 'A') studentCounts[a.studentId].a++;
        if (a.status === 'R') studentCounts[a.studentId].r++;
      });
  
      const allStudents = await db.getAll('students');
      const leaderboard = Object.keys(studentCounts).map(id => {
        const st = allStudents.find(s => s.id === id);
        return {
          name: st ? `${st.nom} ${st.prenom}` : 'Inconnu',
          classId: st ? st.classId : '',
          a: studentCounts[id].a,
          r: studentCounts[id].r,
          total: studentCounts[id].a + studentCounts[id].r
        };
      }).sort((a,b) => b.total - a.total).slice(0, 10);
  
      const topList = document.getElementById('stats-top-list');
      if (leaderboard.length === 0) {
        topList.innerHTML = `<p>Aucune donnée statistique disponible pour cette sélection.</p>`;
      } else {
        topList.innerHTML = leaderboard.map((item, i) => `
          <div class="manage-item" style="margin-bottom:6px;">
            <div><strong>${i + 1}. ${item.name}</strong> <small>(${item.classId})</small></div>
            <div>
              <span style="color:var(--accent-a); font-weight:bold;">${item.a} A</span> | 
              <span style="color:var(--accent-r); font-weight:bold;">${item.r} R</span>
            </div>
          </div>
        `).join('');
      }
      const alertList=document.getElementById('stats-alert-list');
      if(alertList){
        const students=await db.getAll('students'), events=await db.getAll('activityEvents'); const alerts=[];
        for(const st of students.filter(s=>!s.archived && (selectedClass==='ALL'||s.classId===selectedClass))){
          const rec=allAttendance.filter(a=>a.studentId===st.id); const ac=rec.filter(a=>a.status==='A').length, rc=rec.filter(a=>a.status==='R').length; const score=Math.max(0,20-events.filter(e=>e.studentId===st.id&&!e.archivedAt).reduce((z,e)=>z+Number(e.penalty||0),0));
          if(ac>=3||rc>=3||score<15) alerts.push({st,ac,rc,score});
        }
        alerts.sort((x,y)=>(y.ac+y.rc)- (x.ac+x.rc)); alertList.innerHTML=alerts.length?alerts.map(x=>`<div class="manage-item"><div><b>${this.escapeHtml(x.st.nom)} ${this.escapeHtml(x.st.prenom)}</b><small> (${x.st.classId})</small></div><div>${x.ac} A · ${x.rc} R · ${x.score.toFixed(1)}/20</div></div>`).join(''):'<p class="help-text">Aucun élève à surveiller selon les seuils actuels.</p>';
      }
    },

  async initAttendanceReportControls() {
      const classSelect=document.getElementById('attendance-report-class');
      if(!classSelect) return;
      const current=classSelect.value||'ALL';
      const classes=await db.getAll('classes');
      classSelect.innerHTML='<option value="ALL">Toutes les classes</option>'+classes.map(c=>`<option value="${this.escapeHtml(c.id)}">${this.escapeHtml(c.name)}</option>`).join('');
      classSelect.value=[...classSelect.options].some(o=>o.value===current)?current:'ALL';
      await this.updateAttendanceReportStudents();
      this.updateAttendanceReportControls();
    },

  updateAttendanceReportControls() {
      const type=document.getElementById('attendance-report-type')?.value||'collective';
      const wrap=document.getElementById('attendance-report-student-wrap');
      if(wrap) wrap.style.display=type==='individual'?'block':'none';
    },

  async updateAttendanceReportStudents() {
      const select=document.getElementById('attendance-report-student');
      const classId=document.getElementById('attendance-report-class')?.value||'ALL';
      if(!select) return;
      const previous=select.value;
      const students=(await db.getAll('students')).filter(s=>!s.archived&&(classId==='ALL'||s.classId===classId)).sort((a,b)=>`${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`,'fr'));
      select.innerHTML='<option value="">Choisir un élève</option>'+students.map(s=>`<option value="${this.escapeHtml(s.id)}">${this.escapeHtml(s.nom)} ${this.escapeHtml(s.prenom)} — ${this.escapeHtml(s.classId||'')}</option>`).join('');
      if(students.some(s=>s.id===previous)) select.value=previous;
    },

  async printAttendanceThresholdReport() {
      const type=document.getElementById('attendance-report-type')?.value||'collective';
      const classId=document.getElementById('attendance-report-class')?.value||'ALL';
      const studentId=document.getElementById('attendance-report-student')?.value||'';
      if(type==='individual'&&!studentId){this.showToast('Veuillez choisir un élève.','error');return;}
      const [attendance,students,timetable,sessions]=await Promise.all([db.getAll('attendance'),db.getAll('students'),db.getAll('timetable'),db.getAll('sessions')]);
      const [startYear]=String(this.activeSchoolYear||'').split('/').map(Number);
      const start=startYear?`${startYear}-09-01`:'';
      const end=startYear?`${startYear+1}-06-30`:'';
      const activeStudents=students.filter(s=>!s.archived&&(classId==='ALL'||s.classId===classId)&&(type!=='individual'||s.id===studentId));
      const eligible=activeStudents.map(st=>{
        const records=attendance.filter(a=>a.studentId===st.id&&(!start||(a.date>=start&&a.date<=end))&&(a.status==='A'||a.status==='R')).sort((a,b)=>a.date.localeCompare(b.date)||String(a.courseId).localeCompare(String(b.courseId)));
        const absences=records.filter(a=>a.status==='A');
        const retards=records.filter(a=>a.status==='R');
        return {student:st,records,absences,retards};
      }).filter(x=>x.absences.length>3||x.retards.length>3);
      if(type==='individual'&&!eligible.length){this.showToast('Cet élève n’a pas dépassé le seuil de 3 absences ou de 3 retards.','info');return;}
      if(type==='collective'&&!eligible.length){this.showToast('Aucun élève n’a dépassé le seuil dans cette sélection.','info');return;}
      const byClass=new Map();
      for(const item of eligible){const key=item.student.classId||'Classe non renseignée';if(!byClass.has(key))byClass.set(key,[]);byClass.get(key).push(item);}
      const eventRows=(records)=>records.map(r=>{
        const session=sessions.find(x=>x.date===r.date&&x.courseId===r.courseId);
        const course=timetable.find(c=>c.id===r.courseId);
        const startTime=session?.startTime||course?.startTime; const endTime=session?.endTime||course?.endTime;
        const hour=startTime&&endTime?`${startTime} – ${endTime}`:'Horaire non disponible';
        return `<tr><td>${this.escapeHtml(this.formatDateFR(r.date))}</td><td>${this.escapeHtml(hour)}</td><td>${r.status==='A'?'Absence':'Retard'}</td></tr>`;
      }).join('');
      const sections=[...byClass.entries()].map(([className,items])=>{
        const content=items.sort((a,b)=>`${a.student.nom} ${a.student.prenom}`.localeCompare(`${b.student.nom} ${b.student.prenom}`,'fr')).map(x=>{
          const name=this.escapeHtml(`${x.student.nom} ${x.student.prenom}`);
          return `<div class="student-report"><h3>${name}</h3><p><b>Absences :</b> ${x.absences.length} &nbsp; | &nbsp; <b>Retards :</b> ${x.retards.length}</p><table><thead><tr><th>Date</th><th>Heure du cours</th><th>Type</th></tr></thead><tbody>${eventRows(x.records)}</tbody></table></div>`;
        }).join('');
        return `<h2>${this.escapeHtml(className)}</h2>${content}`;
      }).join('');
      const title=type==='individual'?'Rapport individuel des absences et retards':'Rapport collectif des absences et retards';
      const html=`<h1>${title}</h1><p><b>Année scolaire :</b> ${this.escapeHtml(this.activeSchoolYear||'')}</p><p><b>Seuil appliqué :</b> plus de 3 absences ou plus de 3 retards, calculés séparément.</p><p><b>Élèves concernés :</b> ${eligible.length}</p>${sections}<style>.student-report{margin:18px 0 26px;page-break-inside:avoid}table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #999;padding:7px;text-align:left}th{background:#eee}h2{margin-top:24px}</style>`;
      this.openPrintReport(`${title} — ${this.activeSchoolYear}`,html);
    },

  async renderHistory() {
      const classes = await db.getAll('classes');
      const selectClass = document.getElementById('hist-class-filter');
      if (selectClass.options.length <= 1) {
        classes.forEach(c => {
          const opt = document.createElement('option');
          opt.value = c.id;
          opt.innerText = c.name;
          selectClass.appendChild(opt);
        });
      }
  
      const classVal = selectClass.value;
      const statusVal = document.getElementById('hist-status-filter').value;
  
      let records = await db.getAll('attendance');
      if (classVal !== 'ALL') records = records.filter(r => r.classId === classVal);
      if (statusVal !== 'ALL') records = records.filter(r => r.status === statusVal);
  
      records.sort((a,b) => b.date.localeCompare(a.date));
  
      const allStudents = await db.getAll('students');
      const container = document.getElementById('history-records-list');
  
      if (records.length === 0) {
        container.innerHTML = `<div class="card"><p style="text-align:center;">Aucun historique d'absence trouvé.</p></div>`;
        return;
      }
  
      container.innerHTML = records.slice(0, 100).map(r => {
        const st = allStudents.find(s => s.id === r.studentId);
        const name = st ? `${st.nom} ${st.prenom}` : 'Élève';
        return `
          <div class="manage-item">
            <div>
              <strong>${this.formatDateFR(r.date)}</strong> — ${name} <small>(${r.classId})</small>
            </div>
            <div>
              <span style="font-weight:bold; color:${r.status === 'A' ? 'var(--accent-a)' : 'var(--accent-r)'}">
                ${r.status === 'A' ? 'ABSENT' : 'RETARD'}
              </span>
            </div>
          </div>
        `;
      }).join('');
    }
};
Object.assign(AbsenceApp.prototype, methods);
