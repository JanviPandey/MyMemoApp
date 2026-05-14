import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environments';

@Injectable({ providedIn: 'root' })
export class AiService {
    private OPENAI_KEY     = environment.openaiKey;
  private ELEVENLABS_KEY = environment.openaiKey;
  private REMOVEBG_KEY   = environment.openaiKey;

 

  // ── 1. Auto Subtitles (OpenAI Whisper) ───────────────────────────────────
  async generateSubtitles(videoFile: File): Promise<SubtitleEntry[]> {
    const formData = new FormData();
    formData.append('file', videoFile, videoFile.name);
    formData.append('model', 'whisper-1');
    formData.append('response_format', 'verbose_json');
    formData.append('timestamp_granularities[]', 'word');

    const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.OPENAI_KEY}` },
      body: formData,
    });

    const data = await res.json();
    return (data.words ?? []).map((w: any) => ({
      word: w.word,
      start: w.start,
      end: w.end,
    }));
  }

  // ── 2. AI Voiceover (ElevenLabs TTS) ─────────────────────────────────────
async generateVoiceover(text: string, voiceId = 'Rachel'): Promise<string> {
  const voices: Record<string, string> = {
    'Rachel (Alloy)': 'alloy',
    'Bella (Nova)':   'nova',
    'Antoni (Echo)':  'echo',
    'Josh (Onyx)':    'onyx',
    Rachel:  'alloy',
    Bella:   'nova',
    Antoni:  'echo',
    Josh:    'onyx',
  };

  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${environment.openaiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'tts-1',
      input: text,
      voice: voices[voiceId] ?? 'alloy',
    }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(JSON.stringify(err));
  }

  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

  // ── 3. Background Remove (Remove.bg) ─────────────────────────────────────
  async removeBackground(imageFile: File): Promise<string> {
    const formData = new FormData();
    formData.append('image_file', imageFile);
    formData.append('size', 'auto');

    const res = await fetch('https://api.remove.bg/v1.0/removebg', {
      method: 'POST',
      headers: { 'X-Api-Key': this.REMOVEBG_KEY },
      body: formData,
    });

    const blob = await res.blob();
    return URL.createObjectURL(blob);
  }
}

export interface SubtitleEntry {
  word: string;
  start: number;
  end: number;
}