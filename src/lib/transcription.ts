export interface TranscriptionProvider {
  transcribe(audio: Buffer, mimeType: string): Promise<string>;
}

function extensionForMimeType(mimeType: string): string {
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("mp3") || mimeType.includes("mpeg")) return "mp3";
  if (mimeType.includes("mp4")) return "mp4";
  if (mimeType.includes("wav")) return "wav";
  return "m4a";
}

/** OpenAI Whisper transcription (~$0.006/min). Requires OPENAI_API_KEY. */
class OpenAIWhisperProvider implements TranscriptionProvider {
  async transcribe(audio: Buffer, mimeType: string): Promise<string> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY is not configured.");
    }

    const form = new FormData();
    form.append(
      "file",
      new Blob([new Uint8Array(audio)], { type: mimeType }),
      `audio.${extensionForMimeType(mimeType)}`
    );
    form.append("model", "whisper-1");

    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });

    if (!res.ok) {
      throw new Error(`Whisper transcription failed: ${res.status} ${await res.text()}`);
    }

    const data = (await res.json()) as { text: string };
    return data.text;
  }
}

/** Returns the configured transcription provider, or null if voice notes aren't set up yet. */
export function getTranscriptionProvider(): TranscriptionProvider | null {
  if (process.env.TRANSCRIPTION_PROVIDER === "openai") {
    return new OpenAIWhisperProvider();
  }
  return null;
}
