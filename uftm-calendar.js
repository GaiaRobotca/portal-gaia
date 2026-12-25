/* Published UFTM calendar. Stable IDs are independent of dates to allow corrections. */
const GaiaUftm = (() => {
  const source = 'https://sistemas.uftm.edu.br/integrado/?secret=uftm&to=magic%3A2bf02fb3e3aa9ce05dc5ce95';
  const students = 'Graduação presencial · sede Uberaba';
  const veterans = 'Veteranos · Engenharia/ICTE';
  const rows = [
    ['1-carnaval','02-08','02-10','Recesso de Carnaval'],
    ['1-mat-inicio','02-11',null,'Matrícula por disciplinas · 1ª etapa (ICTE)',veterans,true],
    ['1-mat-restante','02-13','02-15','Matrícula por disciplinas · 1ª etapa (ICTE)',veterans,true,true],
    ['1-mat-resultado','02-16',null,'Resultado da matrícula · 2ª etapa',veterans,true],
    ['1-repescagem','02-17','02-18','Repescagem on-line · 3ª etapa',veterans,true,true],
    ['1-repescagem-resultado','02-19',null,'Resultado da repescagem · 4ª etapa',veterans,true],
    ['1-validacao','02-19','02-26','Validação de matrícula pela coordenação',veterans],
    ['1-uberaba','03-01','03-02','Aniversário de Uberaba · feriado e recesso'],
    ['1-aulas','03-03',null,'Início das aulas · 2027/1',students,true],
    ['1-calouros','03-03',null,'Recepção de calouros','Calouros · sede Uberaba'],
    ['1-especiais','03-03',null,'Matrícula de alunos especiais no DRCA','Alunos especiais · sede Uberaba',false,false,'09:00–17:00'],
    ['1-paixao','03-25','03-27','Paixão de Cristo · feriado e recesso'],
    ['1-cancelamento','04-05',null,'Prazo para cancelar matrícula em componente',students,true,true],
    ['1-tiradentes','04-21',null,'Tiradentes · feriado'],
    ['1-trabalhador','05-01',null,'Dia do Trabalhador · feriado'],
    ['1-trancamento','05-03',null,'Prazo para solicitar trancamento ao DRCA',students,true,true],
    ['1-extensao','05-17','05-18','Dias letivos reservados à extensão'],
    ['1-corpus','05-27','05-29','Corpus Christi · feriado e recesso'],
    ['1-aacc','06-28','07-09','Entrega de comprovantes de AACCS e AEXT',students,true,true],
    ['1-fim','07-10',null,'Encerramento do semestre · 2027/1'],
    ['1-exames','07-12','07-16','Exames finais · 2027/1'],
    ['2-mat-inicio','07-26',null,'Matrícula por disciplinas · 1ª etapa (ICTE)',veterans,true],
    ['2-mat-restante','07-28','07-29','Matrícula por disciplinas · 1ª etapa (ICTE)',veterans,true,true],
    ['2-mat-resultado','07-30',null,'Resultado da matrícula · 2ª etapa',veterans,true],
    ['2-repescagem','07-31','08-01','Repescagem on-line · 3ª etapa',veterans,true,true],
    ['2-repescagem-resultado','08-02',null,'Resultado da repescagem · 4ª etapa',veterans,true],
    ['2-validacao','08-02','08-06','Validação de matrícula pela coordenação',veterans],
    ['2-aulas','08-02',null,'Início das aulas · 2027/2',students,true],
    ['2-calouros','08-02',null,'Recepção de calouros','Calouros · sede Uberaba'],
    ['2-especiais','08-02',null,'Matrícula de alunos especiais no DRCA','Alunos especiais · sede Uberaba',false,false,'09:00–17:00'],
    ['2-abadia','08-15',null,'Nossa Senhora D’Abadia · feriado municipal'],
    ['2-cancelamento','08-31',null,'Prazo para cancelar matrícula em componente',students,true,true],
    ['2-independencia','09-06','09-07','Independência do Brasil · feriado e recesso'],
    ['2-extensao','09-23','09-25','Dias letivos reservados à extensão'],
    ['2-trancamento','09-30',null,'Prazo para solicitar trancamento ao DRCA',students,true,true],
    ['2-aparecida','10-11','10-12','Nossa Senhora Aparecida · feriado e recesso'],
    ['2-servidor','10-28',null,'Dia do Servidor Público · feriado'],
    ['2-finados','11-01','11-02','Finados · feriado e recesso'],
    ['2-republica','11-15',null,'Proclamação da República · feriado'],
    ['2-consciencia','11-20',null,'Dia da Consciência Negra · feriado'],
    ['2-aacc','11-22','12-03','Entrega de comprovantes de AACCS e AEXT',students,true,true],
    ['2-fim','12-13',null,'Encerramento do semestre · 2027/2'],
    ['2-exames','12-14','12-20','Exames finais · 2027/2'],
    ['2-natal','12-25',null,'Natal · feriado']
  ];
  const events = rows.map(([id,date,end,title,audience=students,reminder=false,deadline=false,time='']) => ({
    id:'uftm-2027-'+id, date:'2027-'+date, endDate:end ? '2027-'+end : '2027-'+date,
    title, type:'academico', category:'Acadêmico UFTM', semester:'2027/'+id[0], audience, time,
    desc: id.includes('-mat-inicio') || id.includes('-mat-restante') ? 'Solicitação on-line conforme cronograma do ICTE. Consulte as instruções do DRCA.' :
      id.includes('trancamento') ? 'Após o prazo, a liberação passa à coordenação de curso, conforme o calendário.' :
      'Consulte o Anexo I para as condições aplicáveis à sede Uberaba.',
    source, verified:'2026-12-25', reminder, deadline
  }));
  const days = (date, today) => Math.round((Date.parse(date) - Date.parse(today)) / 86400000);
  function alerts(today) {
    return events.filter(e => e.reminder && [7,3,1,0].includes(days(e.date, today)) ||
      e.deadline && [1,0].includes(days(e.endDate, today))).map(e => {
      const until = days(e.endDate, today), start = days(e.date, today);
      return { ...e, message: e.deadline && until <= 1 ? (until === 0 ? 'Último dia' : 'Encerra amanhã') :
        start === 0 ? 'Hoje' : 'Começa em ' + start + ' dia(s)' };
    });
  }
  function merge(local, official = events) {
    const byId = new Map(local.filter(Boolean).map(event => [event.id, event]));
    for (const event of official) byId.set(event.id, event);
    return [...byId.values()];
  }
  return { events, alerts, merge };
})();
if (typeof module === 'object') module.exports = GaiaUftm;

let calendarCategory = 'all';
function visibleCalendarEvents() {
  return GaiaUftm.merge(CAL).filter(e => GaiaAttendance.validDate(e.date) &&
    (calendarCategory === 'all' || e.type === calendarCategory ||
      calendarCategory === 'entrega' && e.deadline));
}
function renderAcademicUpcoming(id) {
  const today = todayStr();
  const reminders = GaiaUftm.alerts(today);
  const upcoming = GaiaUftm.events.filter(e => e.endDate >= today)
    .sort((a,b) => a.date.localeCompare(b.date)).slice(0, 5);
  el(id).innerHTML = `<section class="card" style="margin-bottom:18px">
    <h2 class="sec-title">Próximos compromissos</h2>
    ${reminders.map(e => `<div class="alert-banner"><div class="alert-banner-body">
      <strong>${e.message}</strong> · ${annualEscape(e.title)}</div></div>`).join('')}
    ${upcoming.map(e => `<div><strong>${fmtDate(e.date)}${e.endDate !== e.date ? ' a ' + fmtDate(e.endDate) : ''}</strong> ·
      ${annualEscape(e.title)} <small>· ${annualEscape(e.audience)}</small></div>`).join('') || '<p>Sem compromissos acadêmicos futuros cadastrados.</p>'}
    </section>`;
}
