import assert from 'node:assert/strict';
import test from 'node:test';

import { getAuthErrorMessage } from './errors.ts';
import { passwordRecoveryRedirect, readRecoveryToken } from './passwordRecovery.ts';
import { sanitizeNext } from './redirect.ts';

test('el enlace vuelve al dominio autorizado en Supabase, sin www', () => {
    const url = 'https://g22scores.com/auth/callback?next=%2Fauth%2Fupdate-password';
    assert.equal(passwordRecoveryRedirect('https://www.g22scores.com'), url);
    assert.equal(passwordRecoveryRedirect('https://g22scores.com'), url);
    assert.ok(passwordRecoveryRedirect('http://localhost:3000').startsWith('http://localhost:3000/auth/callback'));
});

test('el next del enlace sobrevive al filtro del callback', () => {
    const next = new URL(passwordRecoveryRedirect('https://www.g22scores.com')).searchParams.get('next');
    assert.equal(sanitizeNext(next), '/auth/update-password');
});

test('readRecoveryToken: solo acepta enlaces de recuperacion', () => {
    assert.equal(readRecoveryToken('#token_hash=abc123&type=recovery'), 'abc123');
    assert.equal(readRecoveryToken('#token_hash=abc123&type=magiclink'), null);
    assert.equal(readRecoveryToken('#token_hash=abc123'), null);
    assert.equal(readRecoveryToken('#token_hash=&type=recovery'), null);
    assert.equal(readRecoveryToken(''), null);
});

test('el cupo de mails del proyecto no se confunde con el limite por persona', () => {
    const code = 'over_email_send_rate_limit';
    assert.match(getAuthErrorMessage({ status: 429, code, message: 'email rate limit exceeded' }), /una hora/);
    assert.match(
        getAuthErrorMessage({ status: 429, code, message: 'For security purposes, you can only request this after 42 seconds.' }),
        /un minuto/,
    );
});
