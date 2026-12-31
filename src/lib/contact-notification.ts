type ContactNotificationInput = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

type ContactEmailConfig = {
  apiKey?: string;
  from?: string;
  to?: string;
};

// Keep this injectable fetch contract structural: the DOM/Bun global fetch type
// includes runtime-specific properties (such as preconnect) that test doubles
// do not need to implement.
type ContactNotificationFetcher = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

export function escapeEmailHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

/**
 * Sends a best-effort admin notification through Resend.
 * Contact messages are already persisted before this function is called, so
 * provider outages never cause visitors to lose a successfully submitted message.
 */
export async function sendContactNotification(
  input: ContactNotificationInput,
  config: ContactEmailConfig,
  fetcher: ContactNotificationFetcher = fetch,
): Promise<boolean> {
  const apiKey = config.apiKey?.trim();
  const from = config.from?.trim();
  const to = config.to?.trim();

  if (!apiKey || !from || !to) return false;

  const safeName = escapeEmailHtml(input.name);
  const safeEmail = escapeEmailHtml(input.email);
  const safeSubject = escapeEmailHtml(input.subject || 'No subject');
  const safeMessage = escapeEmailHtml(input.message).replace(/\\r?\\n/g, '<br />');

  const response = await fetcher('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: input.email,
      subject: `New GearGeekz contact: ${input.subject || 'Website enquiry'}`,
      html: `<h2>New GearGeekz contact form submission</h2><p><strong>Name:</strong> ${safeName}</p><p><strong>Email:</strong> ${safeEmail}</p><p><strong>Subject:</strong> ${safeSubject}</p><p><strong>Message:</strong><br />${safeMessage}</p><p><a href="https://geargeekz.ridgepix.workers.dev/#/admin/messages">Open the GearGeekz admin inbox</a></p>`,
      text: [
        'New GearGeekz contact form submission',
        `Name: ${input.name}`,
        `Email: ${input.email}`,
        `Subject: ${input.subject || 'No subject'}`,
        '',
        input.message,
        '',
        'Admin inbox: https://geargeekz.ridgepix.workers.dev/#/admin/messages',
      ].join('\\n'),
    }),
  });

  return response.ok;
}
