const GRAPH_API_VERSION = "v21.0";

interface WhatsAppConfig {
  accessToken: string;
  phoneNumberId: string;
}

function getConfig(): WhatsAppConfig | null {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!accessToken || !phoneNumberId) return null;
  return { accessToken, phoneNumberId };
}

/** Sends a free-form text message. Only works within Meta's 24h customer-service window. */
export async function sendWhatsAppText(to: string, body: string): Promise<void> {
  const config = getConfig();
  if (!config) {
    console.log(`[whatsapp:noop] would send text to ${to}: ${body}`);
    return;
  }

  const res = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${config.phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body },
    }),
  });

  if (!res.ok) {
    console.error(`[whatsapp] failed to send text to ${to}: ${res.status} ${await res.text()}`);
  }
}

/** Sends an approved message template (required to message a user outside the 24h window). */
export async function sendWhatsAppTemplate(
  to: string,
  templateName: string,
  languageCode: string = "en",
  parameters: string[] = []
): Promise<void> {
  const config = getConfig();
  if (!config) {
    console.log(
      `[whatsapp:noop] would send template "${templateName}" to ${to} with params ${JSON.stringify(parameters)}`
    );
    return;
  }

  const res = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${config.phoneNumberId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: templateName,
        language: { code: languageCode },
        ...(parameters.length > 0
          ? { components: [{ type: "body", parameters: parameters.map((text) => ({ type: "text", text })) }] }
          : {}),
      },
    }),
  });

  if (!res.ok) {
    console.error(`[whatsapp] failed to send template "${templateName}" to ${to}: ${res.status} ${await res.text()}`);
  }
}

export interface DownloadedMedia {
  buffer: Buffer;
  mimeType: string;
}

/** Downloads a media attachment (e.g. a voice note) from the Graph API by its media id. */
export async function downloadWhatsAppMedia(mediaId: string): Promise<DownloadedMedia | null> {
  const config = getConfig();
  if (!config) {
    console.log(`[whatsapp:noop] would download media ${mediaId}`);
    return null;
  }

  const metaRes = await fetch(`https://graph.facebook.com/${GRAPH_API_VERSION}/${mediaId}`, {
    headers: { Authorization: `Bearer ${config.accessToken}` },
  });
  if (!metaRes.ok) {
    console.error(`[whatsapp] failed to fetch media metadata for ${mediaId}: ${metaRes.status}`);
    return null;
  }
  const meta = (await metaRes.json()) as { url: string; mime_type: string };

  const fileRes = await fetch(meta.url, {
    headers: { Authorization: `Bearer ${config.accessToken}` },
  });
  if (!fileRes.ok) {
    console.error(`[whatsapp] failed to download media ${mediaId}: ${fileRes.status}`);
    return null;
  }

  const arrayBuffer = await fileRes.arrayBuffer();
  return { buffer: Buffer.from(arrayBuffer), mimeType: meta.mime_type };
}
