import test from 'node:test';
import assert from 'node:assert/strict';
import { submitMessage } from '../js/mail-delivery.js';

const endpoint = 'https://forms.example.test/contact';

test('submits the draft once and requires explicit acceptance', async t => {
  const draft = new FormData();
  draft.set('email', 'visitor@example.test');
  draft.set('message', 'Hello & welcome!');
  const post = t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: true }));
  assert.equal(await submitMessage(endpoint, draft), null);
  assert.equal(post.mock.callCount(), 1);
  const [url, request] = post.mock.calls[0].arguments;
  assert.equal(url, endpoint);
  assert.equal(request.method, 'POST');
  assert.equal(request.headers.Accept, 'application/json');
  assert.equal(request.body, draft);
});

test('reports failed or uncertain submissions without retrying', async t => {
  const post = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 429 }));
  const draft = new FormData();
  assert.match(await submitMessage(endpoint, draft), /later/);
  post.mock.mockImplementation(async () => new Response(null, { status: 500 }));
  assert.match(await submitMessage(endpoint, draft), /try again/);
  post.mock.mockImplementation(async () => Response.json({ ok: false }));
  assert.match(await submitMessage(endpoint, draft), /confirm/);
  post.mock.mockImplementation(async () => { throw new Error('Offline'); });
  assert.match(await submitMessage(endpoint, draft), /confirm/);
  assert.equal(post.mock.callCount(), 4);
});
