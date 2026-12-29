import { test } from 'node:test';
import assert from 'node:assert/strict';
import { armarCalendario, plegar, sinHorario, type PartidoCalendario } from './ics.ts';

const AHORA = new Date('2026-12-29T12:00:00Z');
const base: PartidoCalendario = {
    id: 'abc', inicio: '2027-03-06T19:00:00+00:00', estado: 'scheduled', local: 'Tala', visitante: 'Córdoba Athletic',
    torneo: 'Top 10', fecha: 'Fecha 1', sede: 'Villa Warcalde, Córdoba', deporte: 'rugby', url: 'https://www.g22scores.com/matches/abc',
};
const abrir = (texto: string) => texto.replace(/\r\n /g, '');

test('un partido con hora va en UTC, con sede escapada e identificador estable', () => {
    const ics = abrir(armarCalendario('Tala', [base], AHORA));
    assert.match(ics, /DTSTART:20270306T190000Z\r\nDTEND:20270306T204000Z/);
    assert.match(ics, /UID:partido-abc@g22scores\.com/);
    assert.match(ics, /LOCATION:Villa Warcalde\\, Córdoba/);
    assert.match(ics, /STATUS:CONFIRMED/);
});

test('sin horario confirmado es de todo el día, en el día argentino', () => {
    const ics = armarCalendario('Tala', [{ ...base, inicio: '2027-03-07T01:00:00Z', notas: 'Horario a confirmar' }], AHORA);
    assert.match(ics, /DTSTART;VALUE=DATE:20270306\r\nDTEND;VALUE=DATE:20270307/);
    assert.doesNotMatch(ics, /DTSTART:/);
});

test('el día siguiente cruza bien el fin de año', () => {
    const ics = armarCalendario('x', [{ ...base, inicio: '2026-12-31T15:00:00Z', notas: 'Sin horario' }], AHORA);
    assert.match(ics, /DTEND;VALUE=DATE:20270101/);
});

test('cancelado y postergado se dicen en el título', () => {
    const cancelado = armarCalendario('x', [{ ...base, estado: 'cancelled' }], AHORA);
    assert.match(cancelado, /SUMMARY:Cancelado: Tala/);
    assert.match(cancelado, /STATUS:CANCELLED/);
    assert.match(armarCalendario('x', [{ ...base, estado: 'postponed' }], AHORA), /SUMMARY:Postergado: Tala/);
});

test('ninguna línea pasa de 75 octetos y al desplegar vuelve igual', () => {
    const larga = 'SUMMARY:' + 'ñandú campeón '.repeat(20);
    const plegada = plegar(larga);
    for (const linea of plegada.split('\r\n')) assert.ok(Buffer.byteLength(linea) <= 75);
    assert.equal(abrir(plegada), larga);
});

test('un salto de línea en un nombre no puede inyectar propiedades', () => {
    const ics = armarCalendario('x', [{ ...base, local: 'Tala\r\nATTENDEE:mailto:a@b.c' }], AHORA);
    assert.doesNotMatch(ics, /\r\nATTENDEE/);
});

test('una fecha inválida se saltea y un calendario vacío sigue siendo válido', () => {
    const ics = armarCalendario('x', [{ ...base, inicio: 'nada' }], AHORA);
    assert.doesNotMatch(ics, /VEVENT/);
    assert.match(ics, /^BEGIN:VCALENDAR\r\n[\s\S]*END:VCALENDAR\r\n$/);
});

test('sinHorario no confunde otras notas', () => {
    assert.equal(sinHorario('Cambio de sede'), false);
    assert.equal(sinHorario(null), false);
});

test('con la fecha a confirmar el partido todavía no se agenda', () => {
    const ics = armarCalendario('x', [{ ...base, notas: 'Super XV · Jornada 11 · Fecha y horario a confirmar' }], AHORA);
    assert.doesNotMatch(ics, /VEVENT/);
});
