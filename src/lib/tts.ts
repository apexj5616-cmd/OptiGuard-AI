import { postJson } from './api';

let activeAudio: HTMLAudioElement | null = null;

export function stopSpeaking() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
}

export async function speakWithGeminiTTS(
  text: string,
  options?: { style?: string; voiceName?: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr' }
): Promise<void> {
  stopSpeaking();
  const data = await postJson<{ audioBase64: string; mimeType?: string }>('/api/gemini/tts', {
    text,
    style: options?.style || 'Calm, reassuring clinical wellness guide',
    voiceName: options?.voiceName || 'Kore',
  });

  if (!data.audioBase64) {
    throw new Error('No audio returned');
  }

  return new Promise((resolve, reject) => {
    const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
    activeAudio = audio;
    audio.onended = () => {
      if (activeAudio === audio) activeAudio = null;
      resolve();
    };
    audio.onerror = () => {
      if (activeAudio === audio) activeAudio = null;
      reject(new Error('Audio playback failed'));
    };
    audio.play().catch((err) => {
      if (activeAudio === audio) activeAudio = null;
      reject(err);
    });
  });
}
