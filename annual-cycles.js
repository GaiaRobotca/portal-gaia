/* Read-only annual projection over the legacy balance, attendance and ledger. */
const GaiaCycles = (() => {
  const attendance = typeof module === 'object' ? require('./attendance.js') : GaiaAttendance;
  const yearOf = date => attendance.validDate(date) ? Number(date.slice(0, 4)) : null;
  const currentYear = now => yearOf(attendance.today(now));
  const key = (event, member) => JSON.stringify([event, member]);
  const number = value => (typeof value === 'number' ||
    typeof value === 'string' && value.trim() !== '') && Number.isFinite(Number(value));
  function report({ members = [], attendance: sessions = [], hoursLog = [], annualCycles = {}, submissions = [] }, year) {
    const people = new Map(), issues = [], detail = [], ledger = [], activity = new Set();
    const monthly = Array(12).fill(0);
    const cycle = annualCycles[year] || {};
    const goal = number(cycle.goal) && Number(cycle.goal) > 0 ? Number(cycle.goal) : null;
    const person = (id, snapshot = {}) => {
      if (!people.has(id)) people.set(id, {
        id, name: snapshot.name || id, team: snapshot.team || '', role: snapshot.role || '',
        balance: number(snapshot.hours) ? Number(snapshot.hours) : null, hours: 0, known: 0,
        presences: 0, participated: false, entries: []
      });
      return people.get(id);
    };
    for (const m of members.filter(m => m?.id)) person(m.id, m);
    const issue = (reason, id, date) => issues.push([reason, String(id || ''), String(date || '')]);
    const credits = new Map(), linked = new Set(), legacy = new Map();
    for (const a of sessions.filter(Boolean)) {
      const dateYear = yearOf(a.date);
      if (!dateYear || !a.id || !number(a.hours) || Number(a.hours) <= 0 || !Array.isArray(a.members)) {
        issue('Presença sem identificação, data ou duração válida', a.id, a.date);
        continue;
      }
      if (activity.has(a.id)) {
        issue('ID de presença repetido', a.id, a.date);
        continue;
      }
      activity.add(a.id);
      for (const id of new Set(a.members.filter(Boolean))) {
        const snapshot = a.participants?.find(m => m?.id === id) || { name: a.memberNames?.[a.members.indexOf(id)] };
        const p = person(id, snapshot);
        const item = { id, date: a.date, amount: Number(a.hours), event: a.id, description: a.desc || '' };
        credits.set(key(a.id, id), item);
        const signature = key(key(id, a.date), item.amount);
        if (!legacy.has(signature)) legacy.set(signature, []);
        legacy.get(signature).push(item);
        if (dateYear === year) {
          p.presences++;
          p.participated = true;
          detail.push([a.date, a.desc || '', p.name, id, item.amount, a.id]);
        }
      }
    }
    function add(p, date, amount, reason, source) {
      p.known += amount;
      if (yearOf(date) !== year) return;
      p.participated = true;
      p.hours += amount;
      monthly[Number(date.slice(5, 7)) - 1] += amount;
      const entry = [date, p.name, p.id, amount, reason, source];
      p.entries.push(entry);
      ledger.push(entry);
    }
    const logIds = new Set();
    for (const log of hoursLog.filter(Boolean)) {
      if (!yearOf(log.date) || !log.memberId || !number(log.delta)) {
        issue('Lançamento sem data, membro ou valor válido', log.memberId, log.date);
        continue;
      }
      if (log.id && logIds.has(log.id)) {
        issue('ID de lançamento repetido', log.id, log.date);
        continue;
      }
      if (log.id) logIds.add(log.id);
      const delta = Number(log.delta), p = person(log.memberId, { name: log.memberName });
      if (log.attendanceId) {
        const id = key(log.attendanceId, log.memberId);
        if (linked.has(id)) {
          issue('Crédito de presença repetido', log.attendanceId, log.date);
          continue;
        }
        linked.add(id);
        const session = credits.get(id);
        if (!session || session.amount !== delta || session.date !== log.date)
          issue('Crédito vinculado sem presença correspondente ou divergente', log.attendanceId, log.date);
      } else if (/^presen[cç]a\b/i.test(log.reason || '')) {
        const candidates = legacy.get(key(key(log.memberId, log.date), delta)) || [];
        for (const item of candidates) linked.add(key(item.event, item.id));
        issue('Crédito legado de presença sem vínculo inequívoco', log.memberId, log.date);
      }
      add(p, log.date, delta, log.reason || '', log.attendanceId ? 'Presença vinculada' : 'Histórico');
    }
    for (const [id, item] of credits) if (!linked.has(id)) {
      issue('Presença sem crédito vinculado; horas excluídas do total', item.event, item.date);
    }
    for (const p of people.values()) {
      if (p.balance !== null && Math.abs(p.balance - p.known) > 0.000001)
        issue('Saldo acumulado difere dos lançamentos datados', p.id, '');
      p.percent = goal === null ? null : p.hours / goal * 100;
    }
    const rows = [...people.values()], participants = rows.filter(p => p.participated);
    const sectors = new Map();
    for (const p of participants) sectors.set(p.team, (sectors.get(p.team) || 0) + p.hours);
    const total = monthly.reduce((sum, value) => sum + value, 0);
    return { year, cycle, goal, rows, issues, detail, ledger, monthly, sectors: [...sectors],
      total, participants: participants.length, average: participants.length ? total / participants.length : null,
      activities: new Set(detail.map(row => row[5])).size,
      approvedTasks: new Set(submissions.filter(s => s?.status === 'approved' && s.taskId &&
        yearOf(s.reviewDate) === year).map(s => s.taskId)).size,
      reached: goal === null ? null : participants.filter(p => p.hours >= goal).length };
  }
  function workbook(ExcelJS, report, label) {
    const book = new ExcelJS.Workbook();
    function tab(name, columns, rows) {
      const sheet = book.addWorksheet(name, { views: [{ state: 'frozen', ySplit: 1 }] });
      sheet.columns = columns.map(header => ({ header, width: 26 }));
      sheet.getRow(1).font = { bold: true };
      sheet.addRows(rows);
      sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: Math.max(1, sheet.rowCount), column: columns.length } };
    }
    tab('Resumo geral', ['Indicador', 'Valor'], [['Ano', report.year], ['Horas datadas', report.total],
      ['Participantes identificados', report.participants], ['Média', report.average], ['Meta', report.goal],
      ['Atingiram a meta', report.reached], ['Atividades com presença', report.activities],
      ['Tarefas com entrega aprovada', report.approvedTasks],
      ...report.monthly.map((hours, i) => ['Horas no mês ' + (i + 1), hours])]);
    tab('Resultados individuais', ['Nome', 'ID', 'Setor', 'Cargo', 'Horas anuais', 'Saldo acumulado',
      'Presenças', '% da meta'], report.rows.map(p =>
      [p.name, p.id, label(p.team), p.role, p.hours, p.balance, p.presences, p.percent]));
    tab('Resultados por setor', ['Setor principal atual', 'Horas'], report.sectors.map(([team, hours]) => [label(team), hours]));
    tab('Histórico de presenças', ['Data', 'Atividade', 'Nome', 'ID', 'Duração', 'ID da presença'], report.detail);
    tab('Histórico de horas e ajustes', ['Data', 'Nome', 'ID', 'Horas', 'Motivo', 'Origem'], report.ledger);
    tab('Pendências e inconsistências', ['Descrição', 'ID', 'Data'], report.issues);
    return book;
  }
  return { report, workbook, currentYear, yearOf };
})();
if (typeof module === 'object') module.exports = GaiaCycles;
