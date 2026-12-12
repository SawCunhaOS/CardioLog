// Self-check of the clinical rules in index.html: node tests/clinical.test.mjs
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const src = html.slice(html.indexOf("const FEELINGS"), html.indexOf('/* ===== State'));
const helpers = "const pad=(n)=>String(n).padStart(2,'0');const localISO=(d)=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;";
const api = new Function(helpers + src + 'return {SCHEMES, ageOf, schemeFor, classifyPA, classifyBPM, turnoOf, turnDay};')();
const { SCHEMES, ageOf, schemeFor, classifyPA, classifyBPM, turnoOf, turnDay } = api;
const ref = new Date('2026-12-12T10:00:00');
const sc = (birth) => schemeFor(ageOf(birth, ref)).key;

// age bands
assert.equal(sc(''), 'adulto');
assert.equal(sc('2026-11-20'), 'rn');
assert.equal(sc('2026-06-01'), 'lact');
assert.equal(sc('2023-12-12'), 'cri');
assert.equal(sc('2021-01-01'), 'pre');
assert.equal(sc('2014-01-01'), 'esc');
assert.equal(sc('2013-12-12'), 'ado');   // 13 today
assert.equal(sc('2008-12-13'), 'ado');   // 17, turns 18 tomorrow
assert.equal(sc('1980-05-05'), 'adulto');
assert.equal(sc('1961-12-12'), 'idoso');
assert.equal(sc('1940-01-01'), 'idoso80');
assert.equal(ageOf('2030-01-01', ref), null);

// classifications
const cls = (k, s, d) => classifyPA(SCHEMES[k], s, d).nome;
assert.equal(cls('adulto', 118, 76), 'Normal');
assert.equal(cls('adulto', 118, 82), 'Pré-hipertensão');
assert.equal(cls('adulto', 145, 85), 'HAS estágio 1');
assert.equal(cls('adulto', 150, 102), 'HAS estágio 2');
assert.equal(cls('adulto', 182, 90), 'HAS estágio 3');
assert.equal(cls('ado', 125, 75), 'Elevada');
assert.equal(cls('ado', 125, 82), 'HAS estágio 1');
assert.equal(cls('ado', 140, 70), 'HAS estágio 2');
assert.equal(cls('idoso', 128, 78), 'Na meta');
assert.equal(cls('idoso', 135, 78), 'Acima da meta');
assert.equal(cls('idoso80', 125, 70), 'PAS baixa para a idade');
assert.equal(cls('idoso80', 135, 85), 'Na meta');
assert.equal(cls('esc', 120, 70), 'Acima do esperado');
assert.equal(cls('esc', 100, 65), 'Esperada');
assert.equal(classifyBPM(SCHEMES.adulto, 55).nome, 'Abaixo');
assert.equal(classifyBPM(SCHEMES.rn, 150).nome, 'Normal');

// shifts: night crosses midnight
assert.equal(turnoOf('2026-12-12T05:00'), 'manha');
assert.equal(turnoOf('2026-12-12T11:59'), 'manha');
assert.equal(turnoOf('2026-12-12T12:00'), 'tarde');
assert.equal(turnoOf('2026-12-12T18:00'), 'noite');
assert.equal(turnoOf('2026-12-13T04:59'), 'noite');
assert.equal(turnDay('2026-12-13T02:00'), '2026-12-12');
assert.equal(turnDay('2026-03-01T01:00'), '2026-02-28');
console.log('clinical rules: ok');
