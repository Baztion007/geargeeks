/// <reference types="bun-types" />
import { describe, expect, test } from 'bun:test';
import { escapeEmailHtml, sendContactNotification } from './contact-notification';

describe('contact notification formatting and delivery', () => {
  test('escapes every HTML-sensitive character', () => {
    expect(escapeEmailHtml("A & B < \"C\" > 'D'")).toBe('A &amp; B &lt; &quot;C&quot; &gt; &#39;D&#39;');
  });

  test('skips provider calls when configuration is incomplete', async () => {
    let called = false;
    const sent = await sendContactNotification(
      { name: 'Taylor', email: 'taylor@example.com', subject: '', message: 'Hello there, this is a test.' },
      {},
      async () => {
        called = true;
        throw new Error('Fetch must not run without complete configuration');
      },
    );
    expect(sent).toBe(false);
    expect(called).toBe(false);
  });

  test('sends escaped HTML, readable plain text, and the visitor reply address', async () => {
    let requestBody: Record<string, unknown> | undefined;
    let requestHeaders: HeadersInit | undefined;
    const sent = await sendContactNotification(
      { name: '<Taylor>', email: 'taylor@example.com', subject: 'Question', message: 'Line one\n<script>alert(1)</script>' },
      { apiKey: 'test-key', from: 'GearGeekz <alerts@example.com>', to: 'owner@example.com' },
      async (_input, init) => {
        requestBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
        requestHeaders = init?.headers;
        return new Response(JSON.stringify({ id: 'test-email-id' }), { status: 200 });
      },
    );

    expect(sent).toBe(true);
    expect((requestHeaders as Record<string, string>).Authorization).toBe('Bearer test-key');
    expect(requestBody?.to).toEqual(['owner@example.com']);
    expect(String(requestBody?.html)).toContain('&lt;Taylor&gt;');
    expect(String(requestBody?.html)).toContain('&lt;script&gt;');
    expect(String(requestBody?.html)).toContain('Line one<br />&lt;script&gt;');
    expect(requestBody?.reply_to).toBe('taylor@example.com');
    expect(String(requestBody?.text)).toContain('Line one\n<script>alert(1)</script>');
  });

  test('reports provider rejection without throwing away the persisted contact message', async () => {
    const sent = await sendContactNotification(
      { name: 'Taylor', email: 'taylor@example.com', subject: '', message: 'A sufficiently long test message.' },
      { apiKey: 'test-key', from: 'alerts@example.com', to: 'owner@example.com' },
      async () => new Response('rate limited', { status: 429 }),
    );
    expect(sent).toBe(false);
  });
});
