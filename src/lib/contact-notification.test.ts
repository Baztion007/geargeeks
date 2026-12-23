import { escapeEmailHtml, sendContactNotification } from './contact-notification';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

assert(
  escapeEmailHtml(`A & B < "C" > 'D'`) === 'A &amp; B &lt; &quot;C&quot; &gt; &#39;D&#39;',
  'Email HTML must escape reserved characters',
);

const skipped = await sendContactNotification(
  { name: 'Taylor', email: 'taylor@example.com', subject: '', message: 'Hello there, this is a test.' },
  {},
  async () => { throw new Error('Fetch must not run without complete configuration'); },
);
assert(!skipped, 'Notification should be skipped when configuration is incomplete');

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
assert(sent, 'Successful Resend response should return true');
assert((requestHeaders as Record<string, string>).Authorization === 'Bearer test-key', 'API key should be sent as bearer auth');
assert(Array.isArray(requestBody?.to) && requestBody?.to[0] === 'owner@example.com', 'Notification should target configured inbox');
assert(String(requestBody?.html).includes('&lt;Taylor&gt;'), 'HTML body must escape contact name');
assert(String(requestBody?.html).includes('&lt;script&gt;'), 'HTML body must escape contact message');
assert(requestBody?.reply_to === 'taylor@example.com', 'Reply-To should point to the visitor');
console.log('Contact notification tests passed.');
