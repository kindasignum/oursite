// Сквозная проверка: два «браузера» (vm-контекста) с кодом 20-backend.js синхронизируются через настоящий сервер.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../../api/src/app.mjs';

const code = fs.readFileSync(new URL('../src/js/20-backend.js', import.meta.url), 'utf8');
let app, base, tmp;
before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kitchen-sync-'));
  app = createApp({ dataDir: tmp, secret: 'test-secret-test-secret' });
  await new Promise((ok) => app.server.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => { await app.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

function client() {
  const c = vm.createContext({ console, fetch, setTimeout, setInterval, clearInterval });
  vm.runInContext(`var window=globalThis;window.APP_CONFIG={API_BASE_URL:'${base}'};window.__BE_TEST__=1;
   var R=[{t:'База',b:1,a:'База',n:[],x:'Плита',g:[],m:1,d:1,i:'cake'},{t:'Демо',a:'Леша',n:[],x:'Плита',g:[],m:1,d:1,i:'apple'}],MENU=[],PAN=[{k:'демо',q:'1'}],SHOP=[],mid=0,PG='f',view='cat',ND={},PC={};
   var CP=[];function regProduct(k){if(CP.indexOf(k)<0)CP.push(k)}
   var NY={id:0,off:'',chk:{},mul:{},gone:{},items:[],open:{}},NU={pr:[{s:'m'},{s:'f'}],di:{},ck:{},sv:{},nd:{},pc:{}},me={name:'',email:'',code:'',partner:'',g:'m'};
   function esc(t){return t.replace(/[&<>"]/g,function(c){return'&#'+c.charCodeAt(0)+';'})}
   function unesc(t){return t.replace(/&#(\\d+);/g,function(m,n){return String.fromCharCode(+n)})}
   function $(){return{hidden:false,style:{},textContent:''}}
   function show(){}function toast(t){window.__toast=t}function setPairAv(){}function draw(){}function renderMenu(){}function renderShop(){}function renderNY(){}function renderNut(){}
   var document={activeElement:null};`, c);
  vm.runInContext(code, c);
  const run = (s) => vm.runInContext(s, c);
  return {
    run,
    async login(email, name, invite) {
      const r = await run(`beReq('POST','/auth/register',${JSON.stringify({ email, password: 'password1', name, gender: name === 'Арина' ? 'f' : 'm', inviteCode: invite || '' })})`);
      run(`BE.tok=${JSON.stringify(r.token)}`); await run('bePull(true)'); run('BE.ready=1'); return r;
    },
  };
}

test('двое синхронизируют рецепты, меню, оценки, картинки и ловят конфликт', async () => {
  const A = client(), B = client();
  const ra = await A.login('a@x.ru', 'Леша');
  assert.equal(A.run('R.length'), 1, 'у новой пары только базовые рецепты, демо удалены');
  assert.equal(A.run('PAN.length'), 0);
  A.run(`R.push({t:'Пирог',a:'Леша',n:[{k:'яйца',q:'2 шт'}],x:'Духовка',g:[],m:30,d:1,i:'cake',f:1,rt:{me:5},
    pic:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg=='});
    MENU.push({id:1,d:'2026-12-31',m:'Ужин',r:R[1],txt:'',who:'me'}); NU.pr[0].w=81; NU.di['0|2026-12-02']=[{n:'x',k:100,p:1,f:1,c:1,m:'Обед',a:''}]`);
  await A.run('bePush()');
  assert.match(A.run('R[1].pic'), /^http:\/\/127\.0\.0\.1:\d+\/api\/v1\/media\/[0-9a-f]{32}\.png$/);
  assert.equal((await fetch(A.run('R[1].pic'))).status, 200);

  A.run(`regProduct('голубика')`); await A.run('bePush()');
  await B.login('b@x.ru', 'Арина', ra.household.code);
  assert.deepEqual(JSON.parse(B.run('JSON.stringify(CP)')), ['голубика'], 'свои продукты пары доходят до партнёра');
  assert.equal(B.run('R.length'), 2); assert.equal(B.run('R[1].t'), 'Пирог');
  assert.equal(B.run('MENU[0].who'), 'p', 'запись Леши у Арины помечена как «партнёр»');
  assert.equal(B.run('MENU[0].r.t'), 'Пирог');
  assert.equal(B.run('R[1].rt.p'), 5, 'оценка партнёра видна');
  assert.equal(!!B.run('R[1].f'), false, 'избранное личное');
  assert.equal(B.run('me.partner'), 'Леша'); assert.equal(B.run('NU.pr[1].w'), 81, 'профиль КБЖУ партнёра виден');
  assert.equal(B.run('Object.keys(NU.di).length'), 0, 'дневник личный');

  B.run(`PAN.push({k:'яйца',q:'6 шт'}); SHOP.push({k:'мука',q:'1 кг',done:0,src:'вручную'}); MENU[0].who='me'`);
  await B.run('bePush()');
  await A.run('bePull(false)');
  assert.equal(A.run('PAN.length'), 1); assert.equal(A.run('MENU[0].who'), 'p');

  A.run(`SHOP.push({k:'соль',q:'1',done:0,src:'вручную'})`);
  B.run(`SHOP.push({k:'сахар',q:'1',done:0,src:'вручную'})`);
  await B.run('bePush()'); await A.run('bePush()');
  assert.match(A.run('window.__toast'), /Партнёр/);
  assert.deepEqual(JSON.parse(A.run('JSON.stringify(SHOP.map(function(x){return x.k}))')), ['мука', 'сахар']);

  A.run(`R[1].t='Пирог 2'`); await A.run('bePush()'); await B.run('bePull(false)');
  assert.equal(B.run('R[1].t'), 'Пирог 2'); assert.equal(B.run('R[1].rt.p'), 5, 'после обновления рецепта оценки не потеряны');
});
