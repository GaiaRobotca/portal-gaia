const assert = require('node:assert/strict');
const test = require('node:test');
const A = require('../attendance.js');
const C = require('../annual-cycles.js');
const U = require('../uftm-calendar.js');

test('annual rollover follows São Paulo midnight', () => {
  assert.equal(C.currentYear(new Date('2027-01-01T02:59:59Z')), 2026);
  assert.equal(C.currentYear(new Date('2027-01-01T03:00:00Z')), 2027);
});

test('annual projection preserves the balance and counts a linked presence credit once', () => {
  const settings = { members: [{ id:'a', isAdmin:true }, { id:'b', name:'Fictícia', hours:10 }],
    hoursLog: [{ memberId:'b', delta:2 }, { memberId:'b', date:'2027-01-01', delta:1 }],
    attendance: [{ id:'uncertain', date:'2026-11-01', hours:3, members:['b'] }] };
  const record = { id:'2026-a', date:'2026-12-31', hours:2, members:['b'], byId:'a' };
  const data = A.register(settings, record);
  data.hoursLog.push({ ...data.hoursLog.at(-1) });
  const original = JSON.stringify(data);
  const r = C.report(data, 2026);
  assert.equal(r.total, 2);
  assert.equal(r.activities, 2);
  assert.equal(r.rows.find(p => p.id === 'b').balance, 12);
  assert.equal(C.report(data, 2027).total, 1);
  assert.equal(C.report(data, 2028).total, 0);
  assert.equal(r.issues.length, 4);
  assert.equal(JSON.stringify(data), original);
});

test('closed years reject presence credits without affecting next year', () => {
  const data = { members: [{ id:'a', isAdmin:true }, { id:'b', hours:10 }],
    annualCycles:{ 2026:{ closedAt: 1, closedBy:'a' } } };
  const record = { id:'event', date:'2026-12-31', hours:1, members:['b'], byId:'a' };
  assert.equal(A.register(data, record), undefined);
  const changed = A.register(data, { ...record, date:'2027-01-01' });
  assert.equal(changed.members[1].hours, 11);
  assert.equal(C.report(changed, 2027).total, 1);
});

test('official calendar dates, split windows, reminders and idempotent correction', () => {
  const events = U.events;
  assert.equal(new Set(events.map(e => e.id)).size, events.length);
  assert.ok(events.every(e => A.validDate(e.date) && A.validDate(e.endDate) && e.date <= e.endDate));
  for (const day of ['2027-02-24', '2027-02-28', '2027-03-02', '2027-03-03'])
    assert.ok(U.alerts(day).some(e => e.id === 'uftm-2027-1-aulas'), day);
  assert.equal(U.alerts('2027-02-15').find(e => e.id === 'uftm-2027-1-mat-restante').message, 'Último dia');
  assert.ok(!events.filter(e => e.id.includes('1-mat-') && e.title.includes('1ª etapa'))
    .some(e => e.date <= '2027-02-12' && e.endDate >= '2027-02-12'));
  const revised = { ...events[0], date:'2027-02-09' };
  assert.deepEqual(U.merge(U.merge([{ id:'internal' }, events[0]], [revised]), [revised]),
    [{ id:'internal' }, revised]);
});
