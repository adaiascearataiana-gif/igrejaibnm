import assert from 'node:assert/strict';
import test from 'node:test';
import { estadoDaRadio } from './radio-public-contract.ts';

test('legacy ao_vivo enables stream mode when mode is absent', () => {
  assert.deepEqual(
    estadoDaRadio({ ativa: true, ao_vivo: true, url: 'https://radio.example/live' }),
    { state: 'live', mode: 'stream', streamUrl: 'https://radio.example/live' },
  );
});

test('explicit playlist mode overrides the legacy ao_vivo flag', () => {
  assert.deepEqual(
    estadoDaRadio({
      ativa: true,
      modo: 'playlist',
      ao_vivo: true,
      url: 'https://radio.example/live',
    }),
    { state: 'automated', mode: 'playlist', streamUrl: null },
  );
});

test('legacy live mode without a valid HTTPS stream is offline', () => {
  assert.deepEqual(
    estadoDaRadio({ ativa: true, ao_vivo: true, url: 'http://radio.example/live' }),
    { state: 'offline', mode: 'stream', streamUrl: null },
  );
});

test('inactive radio remains offline even when legacy live flag is true', () => {
  assert.deepEqual(
    estadoDaRadio({ ativa: false, ao_vivo: true, url: 'https://radio.example/live' }),
    { state: 'offline', mode: 'stream', streamUrl: null },
  );
});

test('only boolean true activates the public radio contract', () => {
  assert.deepEqual(
    estadoDaRadio({ ativa: 'true' as unknown as boolean, modo: 'playlist' }),
    { state: 'offline', mode: 'playlist', streamUrl: null },
  );
});
