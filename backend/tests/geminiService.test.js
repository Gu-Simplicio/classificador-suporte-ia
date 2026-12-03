import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, test } from 'node:test';
import { createGeminiService } from '../src/services/geminiService.js';

const temporaryDirectories = [];

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => (
    rm(directory, { recursive: true, force: true })
  )));
});

async function createLogPath() {
  const directory = await mkdtemp(join(tmpdir(), 'triage-test-'));
  temporaryDirectories.push(directory);
  return join(directory, 'nested', 'gemini-errors.log');
}

test('Gemini service sends structured classification settings and returns the priority', async () => {
  const logPath = await createLogPath();
  const calls = [];
  const service = createGeminiService({
    apiKey: () => 'test-key',
    logPath,
    clientFactory: () => ({
      models: {
        generateContent: async (requestOptions) => {
          calls.push(requestOptions);
          return { text: '{"nivel_prioridade":"MEDIO"}' };
        },
      },
    }),
  });

  assert.equal(await service('O módulo de pagamentos está lento.'), 'MEDIO');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].model, 'gemini-3.5-flash');
  assert.equal(calls[0].config.temperature, 0.1);
  assert.equal(calls[0].config.responseMimeType, 'application/json');
  assert.deepEqual(calls[0].config.responseSchema.required, ['nivel_prioridade']);
});

test('Gemini service retries 429 and switches to the fallback model', async () => {
  const logPath = await createLogPath();
  const calls = [];
  const delays = [];
  const service = createGeminiService({
    apiKey: () => 'test-key',
    logPath,
    sleep: async (milliseconds) => delays.push(milliseconds),
    clientFactory: () => ({
      models: {
        generateContent: async ({ model }) => {
          calls.push(model);
          const error = new Error('Rate limited');
          error.status = 429;
          throw error;
        },
      },
    }),
  });

  await assert.rejects(service('Chamado'), /Rate limited/);
  assert.deepEqual(calls, [
    'gemini-3.5-flash',
    'gemini-3.5-flash',
    'gemini-3.5-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash-lite',
  ]);
  assert.deepEqual(delays, [1500, 3000, 1500, 3000]);

  const entries = (await readFile(logPath, 'utf8')).trim().split('\n').map(JSON.parse);
  assert.equal(entries.length, 6);
  assert.equal(entries[0].model, 'gemini-3.5-flash');
  assert.equal(entries[3].model, 'gemini-3.5-flash-lite');
  assert.ok(Number.isNaN(Date.parse(entries[0].timestamp)) === false);
  assert.equal(entries[0].message, 'Rate limited');
});

test('Gemini service logs configuration failures and rejects invalid model output', async () => {
  const logPath = await createLogPath();
  const missingKeyService = createGeminiService({
    apiKey: () => '',
    logPath,
  });
  await assert.rejects(missingKeyService('Chamado'), /GEMINI_API_KEY/);

  const invalidOutputService = createGeminiService({
    apiKey: () => 'test-key',
    logPath,
    clientFactory: () => ({
      models: {
        generateContent: async () => ({ text: '{"nivel_prioridade":"URGENTE"}' }),
      },
    }),
  });
  await assert.rejects(invalidOutputService('Chamado'), /prioridade inválido/);

  const entries = (await readFile(logPath, 'utf8')).trim().split('\n').map(JSON.parse);
  assert.equal(entries.length, 2);
});
