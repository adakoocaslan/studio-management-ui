// Gerçek sunucuya bağlanmadan servislerin doğru adres, yöntem ve veriyle istek gönderdiğini sınar.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { API_URL, ApiError } from '../src/api.js';
import { getDashboardSummary } from '../src/services/dashboard.service.js';
import { getLessonTypes, getRooms } from '../src/services/catalog.service.js';
import { createSession, getSessionById, getSessions, getTodaySessions, updateSession } from '../src/services/session.service.js';
import { getTrainerFee, getTrainers, updateTrainerFee } from '../src/services/trainer.service.js';
import {
  createMember, deleteMember, getMemberById, getMemberDue, getMemberLessons, getMemberMonthlyFee, getMembers,
  updateMember, updateMemberDue, updateMemberLessons, updateMemberMonthlyFee,
} from '../src/services/member.service.js';

const sessionValues = { date: '2026-12-17', time: '19:30', lessonTypeId: '2', roomId: '3', trainerId: '4', durationMinutes: '90' };
const sessionBody = { date: '2026-12-17', time: '19.30', lessonTypeId: 2, roomId: 3, trainerId: 4, durationMinutes: 90 };

const cases = [
  ['rooms', () => getRooms(), '/api/rooms/getRooms'],
  ['lesson types', () => getLessonTypes(), '/api/lesson-types/getLessonTypes'],
  ['trainers', () => getTrainers(), '/api/trainers/getTrainers'],
  ['trainer fee', () => getTrainerFee(2), '/api/trainers/getTrainerFee/2'],
  ['trainer fee update', () => updateTrainerFee(2, '400.25'), '/api/trainers/updateTrainerFee/2', 'PUT', { hourlyFee: 400.25 }],
  ['today’s sessions', () => getTodaySessions(), '/api/sessions/getTodaySessions'],
  ['all sessions', () => getSessions({ date: '', roomId: '' }), '/api/sessions/getSessions'],
  ['filtered sessions', () => getSessions({ date: '2026-12-17', roomId: 3 }), '/api/sessions/getSessions?date=2026-12-17&roomId=3'],
  ['session detail', () => getSessionById(3), '/api/sessions/getSessionById/3'],
  ['session creation', () => createSession(sessionValues), '/api/sessions/createSession', 'POST', sessionBody],
  ['session update', () => updateSession(3, sessionValues), '/api/sessions/updateSession/3', 'PUT', sessionBody],
  ['member lessons', () => getMemberLessons(1), '/api/members/getMemberLessons/1'],
  ['empty member lessons update', () => updateMemberLessons(1, []), '/api/members/updateMemberLessons/1', 'PUT', { lessonTypeIds: [] }],
  ['member monthly fee', () => getMemberMonthlyFee(1), '/api/members/getMemberMonthlyFee/1'],
  ['member monthly fee update', () => updateMemberMonthlyFee(1, '1200.5'), '/api/members/updateMemberMonthlyFee/1', 'PUT', { monthlyFee: 1200.5 }],
  ['member period due', () => getMemberDue(1, '2026-12'), '/api/members/getMemberDue/1/2026-12'],
  ['unpaid member period due update', () => updateMemberDue(1, '2026-12', { amount: '1200.5', isPaid: false }), '/api/members/updateMemberDue/1/2026-12', 'PUT', { amount: 1200.5, isPaid: false }],
];

for (const [name, call, path, method = 'GET', body] of cases) {
  test(name, async ({ mock }) => {
    const transport = mock.method(globalThis, 'fetch', async () => Response.json({ id: 42 }));
    assert.deepEqual(await call(), { id: 42 });
    assert.equal(transport.mock.callCount(), 1);
    const [url, options] = transport.mock.calls[0].arguments;
    assert.equal(url, API_URL + path);
    assert.equal(options.method, method);
    assert.deepEqual(options.body === undefined ? undefined : JSON.parse(options.body), body);
  });
}

test('read signals are forwarded to the shared transport', async ({ mock }) => {
  let signal;
  mock.method(globalThis, 'fetch', async (_url, options) => {
    signal = options.signal;
    return Response.json([]);
  });
  const controller = new AbortController();
  await getMembers({ signal: controller.signal });
  assert.equal(signal.aborted, false);
  controller.abort();
  assert.equal(signal.aborted, true);
});

test('service errors preserve transport messages and validation details', async ({ mock }) => {
  mock.method(globalThis, 'fetch', async () =>
    Response.json({ title: 'Geçersiz istek', errors: { name: ['Ad zorunludur.'] } }, { status: 400 }),
  );
  await assert.rejects(createMember(''), (error) =>
    error instanceof ApiError && error.status === 400 && error.details[0] === 'Ad zorunludur.',
  );
});

test('page and hook files do not own API endpoints or make requests directly', () => {
  for (const directory of ['pages', 'hooks']) {
    const url = new URL(`../src/${directory}/`, import.meta.url);
    for (const name of readdirSync(url)) {
      const source = readFileSync(new URL(name, url), 'utf8');
      assert.doesNotMatch(source, /\/api\/|\brequest\s*\(|\bfetch\s*\(/, name);
    }
  }
});

import { deleteSession } from '../src/services/session.service.js';
import { deleteMemberDue } from '../src/services/due.service.js';
import { getReport } from '../src/services/finance.service.js';
const member = {id:1, fullName:'Ada', monthlyFee:900, membershipType:'Standart'};
test('Özet alanları', async ({mock}) => {
  const f = mock.method(globalThis,'fetch',async()=>Response.json({totalRooms:1,totalMembers:2,totalTrainers:3}));
  assert.deepEqual(await getDashboardSummary(),{rooms:1,members:2,trainers:3});
  assert.equal(f.mock.calls[0].arguments[0],API_URL+'/api/Studio/summary');
});
for (const [label,call,path,method,payload] of [
  ['üyeler',()=>getMembers(),'/api/Studio/members','GET'],
  ['üye detayı',()=>getMemberById(1),'/api/Studio/members/1','GET'],
  ['üye ekle',()=>createMember(' Ada '),'/api/Studio/members','POST',{fullName:'Ada',monthlyFee:0,membershipType:'Standart'}],
  ['üye sil',()=>deleteMember(1),'/api/Studio/members/1','DELETE'],
  ['aidat sil',()=>deleteMemberDue(7,'2026-12'),'/api/members/deleteMemberDue/7/2026-12','DELETE'],
  ['rezervasyon sil',()=>deleteSession(4),'/api/sessions/deleteSession/4','DELETE'],
  ...['weekly','monthly'].map(type=>[type,()=>getReport(type,'2026-12-29'),'/api/finance/report?type='+type+'&date=2026-12-29','GET'])
]) test(label,async ({mock})=>{
  const f=mock.method(globalThis,'fetch',async()=>Response.json(label==='üyeler'?[member]:member));
  const result=await call();
  if (label==='üyeler') assert.equal(result[0].name,'Ada');
  assert.equal(f.mock.callCount(),1);
  const [url,options]=f.mock.calls[0].arguments;
  assert.equal(url,API_URL+path);
  assert.equal(options.method,method);
  assert.deepEqual(options.body && JSON.parse(options.body),payload);
});
test('Üye güncelleme ücreti korur ve kaydı tekrar okur',async({mock})=>{
  const f=mock.method(globalThis,'fetch',async()=>Response.json(member));
  await updateMember(1,' Ada Yılmaz ');
  assert.deepEqual(f.mock.calls.map(c=>c.arguments[1].method),['GET','PUT','GET']);
  for (const c of f.mock.calls) assert.equal(c.arguments[0],API_URL+'/api/Studio/members/1');
  assert.deepEqual(JSON.parse(f.mock.calls[1].arguments[1].body),{...member,fullName:'Ada Yılmaz'});
});
test('Geçersiz süreler istek oluşturmaz',()=>{
  for(const durationMinutes of [0,-1,1.5,'']) assert.throws(()=>createSession({...sessionValues,durationMinutes}),/Süre/);
});
