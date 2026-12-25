/* Annual views share one selection across the portal. */
let selectedAnnualYear, annualCycles = {};
const annualYear = () => selectedAnnualYear ?? GaiaCycles.currentYear();
const annualReport = () => GaiaCycles.report(annualSnapshot, annualYear());
const annualEscape = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const annualNumber = value => value == null ? 'Indisponível' : new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value);

function annualPicker() {
  const years = new Set([2026, 2027, GaiaCycles.currentYear(), ...Object.keys(annualCycles).map(Number)]);
  for (const entry of [...ATT, ...HL]) {
    const year = GaiaCycles.yearOf(entry?.date);
    if (year) years.add(year);
  }
  return '<label class="fg"><span class="lbl">Ciclo anual</span><select onchange="selectedAnnualYear=Number(this.value);renderCurrentPage()">' +
    [...years].sort((a, b) => a - b).map(y => '<option ' + (y === annualYear() ? 'selected' : '') + '>' + y + '</option>').join('') +
    '</select></label>';
}

function renderAnnual(id, administrative = false) {
  const target = el(id);
  const r = annualReport(), mine = r.rows.find(p => p.id === CU?.id);
  const indicators = [
    ['Horas com lançamento datado', r.total], ['Participantes identificados', r.participants],
    ['Média de horas por participante', r.average], ['Atividades com presença', r.activities],
    ['Tarefas com entrega aprovada', r.approvedTasks], ['Participantes na meta', r.reached],
    ['Cumprimento da meta (%)', r.reached === null || !r.participants ? null : 100 * r.reached / r.participants]
  ];
  const peak = Math.max(1, ...r.monthly.map(Math.abs));
  target.innerHTML = `
    <section class="card" style="margin-bottom:18px">
      <h2 class="sec-title">${r.year === 2026 ? 'Retrospectiva GAIA 2026' : 'Ciclo GAIA ' + r.year}</h2>
      ${annualPicker()}
      <p>${r.cycle.closedAt ? 'Ciclo encerrado' : 'Ciclo aberto'} · Meta: ${r.goal === null ? 'a definir' : annualNumber(r.goal) + 'h'}</p>
      <div class="grid g4">${indicators.map(([label, value]) =>
        `<div class="card card-sm"><div class="cl">${label}</div><div class="cv cv-sm">${annualNumber(value)}</div></div>`).join('')}</div>
      <details style="margin-top:12px"><summary>Evolução mensal e setores</summary>
        ${r.monthly.map((h, i) => `<div>${String(i + 1).padStart(2, '0')} · <meter min="0" max="${peak}" value="${Math.abs(h)}" aria-label="Magnitude das horas do mês ${i + 1}"></meter> ${annualNumber(h)}h</div>`).join('')}
        <p>Setor principal registrado atualmente</p>
        ${r.sectors.map(([team, hours]) => `<div>${annualEscape(cargoLabel(team))} · ${annualNumber(hours)}h</div>`).join('') || 'Sem lançamentos.'}
      </details>
      <p style="color:var(--dim)">Frequência, faltas e tipos de atividade dependem de listas de convocação e classificação histórica que o portal não registra. A meta anual é uma referência de horas para certificação.</p>
      ${mine ? `<details><summary>Meu resultado anual · ${annualEscape(mine.name)}</summary>
      <p>${annualEscape(cargoLabel(mine.team))} · ${annualEscape(mine.role)} · ${annualNumber(mine.hours)}h no ciclo · ${annualNumber(mine.balance)}h de saldo acumulado · ${mine.presences} presença(s)</p>
      <p>${mine.percent == null ? 'Meta ainda não configurada' : annualNumber(mine.percent) + '% da meta'}</p>
      ${r.detail.filter(row => row[3] === mine.id).map(row => `<div>${row[0]} · ${annualEscape(row[1] || 'Atividade registrada')}</div>`).join('')}
      ${mine.entries.map(([date,,,hours, reason]) => `<div>${date} · ${annualNumber(hours)}h · ${annualEscape(reason)}</div>`).join('')}
      </details>` : ''}
      ${administrative && CU?.isAdmin ? `
        <details><summary>${r.issues.length} pendência(s) de conciliação</summary>
          ${r.issues.slice(0, 30).map(([description, id, date]) => `<div>${annualEscape(description)} · ${annualEscape(id)} ${annualEscape(date)}</div>`).join('')}
          ${r.issues.length > 30 ? '<p>O Excel inclui a lista completa.</p>' : ''}
        </details>
        <button class="btn btn-sm" onclick="exportAnnual()">Baixar Excel do ciclo</button>
        ${r.cycle.closedAt ? '' : '<button class="btn btn-sm" onclick="editAnnualCycle(false)">Definir meta anual</button> <button class="btn btn-sm" onclick="editAnnualCycle(true)">Encerrar ciclo</button>'}
        <label class="fg"><span class="lbl">Filtrar por nome, setor, cargo ou situação da meta</span><input id="annual-search" oninput="renderAnnualRows()"></label>
        <label class="fg"><span class="lbl">Ordenar por</span><select id="annual-sort" onchange="renderAnnualRows()">
          <option value="name">Nome</option><option value="team">Setor</option><option value="role">Cargo</option>
          <option value="hours">Horas</option><option value="presences">Presenças</option><option value="percent">Cumprimento da meta</option></select></label>
        <div id="annual-rows" style="overflow-x:auto"></div>
      ` : ''}
    </section>`;
  if (administrative && CU?.isAdmin) renderAnnualRows(r);
}

function renderAnnualRows(report = annualReport()) {
  if (!CU?.isAdmin || !el('annual-rows')) return;
  const query = el('annual-search').value.toLocaleLowerCase('pt-BR');
  const sort = el('annual-sort').value;
  const rows = report.rows.filter(p => [p.name, cargoLabel(p.team), p.role,
    p.percent == null ? 'meta indefinida' : p.percent >= 100 ? 'atingiu a meta' : 'abaixo da meta']
    .join(' ').toLocaleLowerCase('pt-BR').includes(query));
  rows.sort((a, b) => typeof a[sort] === 'number' || typeof b[sort] === 'number'
    ? (b[sort] ?? -Infinity) - (a[sort] ?? -Infinity)
    : String(a[sort] ?? '').localeCompare(String(b[sort] ?? ''), 'pt-BR'));
  el('annual-rows').innerHTML = '<table style="width:100%;text-align:left"><thead><tr><th>Nome</th><th>Setor</th><th>Cargo</th><th>Horas anuais</th><th>Saldo acumulado</th><th>Presenças</th><th>Meta (%)</th><th>Ajuste</th></tr></thead><tbody>' +
    rows.map(p => '<tr>' + [p.name, cargoLabel(p.team), p.role, annualNumber(p.hours), annualNumber(p.balance),
      p.presences, annualNumber(p.percent)].map(v => '<td>' + annualEscape(v) + '</td>').join('') +
      '<td>' + (M.some(m => m.id === p.id) ? '<button type="button" class="btn btn-sm" data-annual-member="' + annualEscape(p.id) + '">Ajustar</button>' : '') + '</td></tr>').join('') + '</tbody></table>';
  el('annual-rows').querySelectorAll('[data-annual-member]').forEach(button =>
    button.addEventListener('click', () => openHrsAdj(button.dataset.annualMember)));
}

async function exportAnnual() {
  const admin = CU;
  if (!admin?.isAdmin) return;
  const report = annualReport();
  try {
    const ExcelJS = await loadAttendanceExcel();
    if (CU !== admin || !CU.isAdmin) return;
    const bytes = await GaiaCycles.workbook(ExcelJS, report, cargoLabel).xlsx.writeBuffer();
    if (CU !== admin || !CU.isAdmin) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    link.download = 'GAIA_Ciclo_' + report.year + '.xlsx';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  } catch {
    toast('Não foi possível gerar o Excel do ciclo.', 'err');
  }
}

async function editAnnualCycle(close) {
  if (!CU?.isAdmin) return;
  const r = annualReport(), actor = CU.id, now = Date.now();
  let goal;
  if (close) {
    if (r.year >= GaiaCycles.currentYear()) return toast('O ciclo só pode ser encerrado após o fim do ano.', 'warn');
    if (!confirm(`Encerrar ${r.year}? ${annualNumber(r.total)}h datadas, ${r.participants} participantes e ${r.issues.length} pendências de conciliação.`)) return;
  } else {
    const input = prompt('Meta anual em horas', r.goal ?? '');
    if (input === null) return;
    goal = Number(input.replace(',', '.'));
    if (!Number.isFinite(goal) || goal <= 0) return toast('Informe uma meta positiva.', 'err');
  }
  try {
    const result = await DB.transaction(data => {
      const admin = data?.members?.find(m => m?.id === actor && m.isAdmin && m.active !== false);
      const cycle = data?.annualCycles?.[r.year] || {};
      if (!admin || cycle.closedAt) return;
      if (close) {
        const latest = GaiaCycles.report(data, r.year);
        if (JSON.stringify(latest) !== JSON.stringify(r)) return;
      }
      return { ...data, annualCycles: { ...data.annualCycles, [r.year]: close
        ? { ...cycle, closedAt: now, closedBy: actor }
        : { ...cycle, goal, goalChangedAt: now, goalChangedBy: actor } } };
    }, undefined, false);
    toast(result.committed ? 'Ciclo atualizado.' : 'Dados alterados ou ciclo bloqueado. Revise a prévia.', result.committed ? 'ok' : 'warn');
  } catch {
    toast('Não foi possível atualizar o ciclo.', 'err');
  }
}
