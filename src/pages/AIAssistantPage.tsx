import React, { useEffect, useRef, useState } from 'react';
import { Bot, Loader2, Mic, MicOff, PhoneOff, Send, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ChatMessage } from '../types/optiguard';
import { saveChatSnapshot } from '../lib/firebase';
import { speakWithGeminiTTS, stopSpeaking } from '../lib/tts';
import { postJson } from '../lib/api';

function pcmFloatToBase64(float32: Float32Array): string {
  const buf = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buf);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  let binary = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export const AIAssistantPage: React.FC = () => {
  const { firebaseUser, profile, sessions } = useApp();

  const [tab, setTab] = useState<'chat' | 'live'>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'model',
      text: 'Hello! I am your OptiGuard AI Eye-Care Assistant. Ask me about reducing dry-eye fatigue, configuring monitor contrast, interpreting your blink cadence, or practicing gentle vision therapy exercises.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  // Live API voice consultation state
  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveTranscripts, setLiveTranscripts] = useState<Array<{ who: 'You' | 'OptiGuard'; text: string }>>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, liveTranscripts]);

  const stopLiveSession = () => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (inputAudioCtxRef.current) {
      void inputAudioCtxRef.current.close();
      inputAudioCtxRef.current = null;
    }
    if (outputAudioCtxRef.current) {
      void outputAudioCtxRef.current.close();
      outputAudioCtxRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    nextStartTimeRef.current = 0;
    setLiveStatus('idle');
  };

  useEffect(() => {
    return () => {
      stopSpeaking();
      stopLiveSession();
    };
  }, []);

  const sendMessage = async (promptText?: string) => {
    const textToSend = (promptText ?? input).trim();
    if (!textToSend || sending) return;

    setChatError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextThread = [...messages, userMsg];
    setMessages(nextThread);
    if (!promptText) setInput('');
    setSending(true);

    try {
      const data = await postJson<{ reply?: string }>('/api/gemini/chat', {
        messages: nextThread.map((m) => ({ role: m.role, text: m.text })),
        userContext: {
          occupation: profile.occupation,
          wearsGlasses: profile.wearsGlasses,
          avgBpm: sessions[0]?.avgBpm,
          strainScore: sessions[0]?.strainScore,
        },
      });

      const replyText = data.reply || 'Please try asking again.';
      const modelMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'model',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, modelMsg]);

      if (firebaseUser) {
        void saveChatSnapshot(
          firebaseUser.uid,
          textToSend.slice(0, 60),
          textToSend,
          replyText,
          nextThread.length + 1
        );
      }
    } catch (err: unknown) {
      setChatError(err instanceof Error ? err.message : 'Unable to reach AI assistant');
    } finally {
      setSending(false);
    }
  };

  const handleListen = async (msg: ChatMessage) => {
    if (speakingId === msg.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(msg.id);
    try {
      await speakWithGeminiTTS(msg.text, {
        style: 'Calm, clear healthcare assistant',
        voiceName: 'Kore',
      });
    } finally {
      setSpeakingId(null);
    }
  };

  const play24kPcmChunk = (audioCtx: AudioContext, base64Pcm: string) => {
    const binary = atob(base64Pcm);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const int16 = new Int16Array(bytes.buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768;
    }
    const buffer = audioCtx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(audioCtx.destination);
    const startAt = Math.max(audioCtx.currentTime, nextStartTimeRef.current);
    src.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;
  };

  const startLiveSession = async () => {
    setLiveError(null);
    setLiveStatus('connecting');
    setLiveTranscripts([]);

    try {
      const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = micStream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputAudioCtxRef.current = inputCtx;
      outputAudioCtxRef.current = outputCtx;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live`);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data) as {
          ready?: boolean;
          audio?: string;
          inputTranscript?: string;
          outputTranscript?: string;
          interrupted?: boolean;
          error?: string;
        };

        if (msg.ready) {
          setLiveStatus('connected');
        }
        if (msg.error) {
          setLiveError(msg.error);
          setLiveStatus('error');
        }
        if (msg.audio && outputAudioCtxRef.current) {
          play24kPcmChunk(outputAudioCtxRef.current, msg.audio);
        }
        if (msg.interrupted && outputAudioCtxRef.current) {
          nextStartTimeRef.current = outputAudioCtxRef.current.currentTime;
        }
        if (msg.inputTranscript) {
          setLiveTranscripts((prev) => [...prev, { who: 'You', text: msg.inputTranscript! }]);
        }
        if (msg.outputTranscript) {
          setLiveTranscripts((prev) => [...prev, { who: 'OptiGuard', text: msg.outputTranscript! }]);
        }
      };

      ws.onerror = () => {
        setLiveError('Live voice connection interrupted.');
        setLiveStatus('error');
      };

      ws.onclose = () => {
        setLiveStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
      };

      const source = inputCtx.createMediaStreamSource(micStream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;
      source.connect(processor);
      processor.connect(inputCtx.destination);

      processor.onaudioprocess = (e) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const b64 = pcmFloatToBase64(e.inputBuffer.getChannelData(0));
        ws.send(JSON.stringify({ audio: b64 }));
      };
    } catch (err: unknown) {
      setLiveError(err instanceof Error ? err.message : 'Microphone permission required for voice consultation');
      setLiveStatus('error');
      stopLiveSession();
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900 dark:text-white">
            AI Eye-Care Assistant & Live Voice Coach
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Evidence-based screen wellness answers with spoken audio playback and hands-free Live voice consultation.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B152E] border border-slate-200 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'chat'
                ? 'bg-cyan-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Text Chat & TTS
          </button>
          <button
            type="button"
            onClick={() => setTab('live')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === 'live'
                ? 'bg-purple-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Live Voice Consultation
          </button>
        </div>
      </div>

      {tab === 'chat' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] flex flex-col h-[580px] overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
            {[
              'Why do my eyes burn after 2 hours of coding?',
              'How should I adjust monitor brightness at night?',
              'Give me a 2-minute blinking exercise',
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => void sendMessage(q)}
                className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-500/40 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-cyan-600 text-white'
                      : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060D1F] text-slate-800 dark:text-slate-200'
                  }`}
                >
                  {m.text}
                </div>
                <div className="flex items-center gap-3 mt-1 px-1 text-[11px] text-slate-400">
                  <span>{m.timestamp}</span>
                  {m.role === 'model' && (
                    <button
                      type="button"
                      onClick={() => void handleListen(m)}
                      className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400 hover:underline"
                    >
                      <Volume2 className="w-3 h-3" />
                      {speakingId === m.id ? 'Stop Audio' : 'Listen'}
                    </button>
                  )}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-cyan-500" />
                OptiGuard AI is thinking...
              </div>
            )}
            <div ref={threadEndRef} />
          </div>

          {chatError && (
            <div className="px-5 py-2 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-300">
              {chatError}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about digital eye strain, blink health, glare, or therapy..."
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060D1F] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-sm font-semibold transition-colors"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B152E] p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-4 max-w-md mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center">
              {liveStatus === 'connected' ? (
                <Mic className="w-8 h-8 text-purple-400" />
              ) : (
                <Bot className="w-8 h-8 text-cyan-400" />
              )}
            </div>
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
              Eyes-Closed Live Voice Consultation
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Speak naturally with OptiGuard AI while looking away from your screen. Real-time bidirectional voice streaming lets you rest your eyes during guidance.
            </p>

            {liveError && (
              <div className="w-full p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-600 dark:text-rose-300">
                {liveError}
              </div>
            )}

            <div className="flex items-center gap-3">
              {liveStatus !== 'connected' && liveStatus !== 'connecting' ? (
                <button
                  type="button"
                  onClick={startLiveSession}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition-colors"
                >
                  <Mic className="w-4 h-4" />
                  Start Live Voice Session
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopLiveSession}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold transition-colors"
                >
                  {liveStatus === 'connecting' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    <>
                      <PhoneOff className="w-4 h-4" />
                      End Voice Session
                    </>
                  )}
                </button>
              )}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {liveStatus === 'connected'
                ? 'Microphone active · Speak your eye-strain question anytime'
                : liveStatus === 'idle'
                ? 'Requires microphone permission'
                : 'Establishing live audio channel'}
            </div>
          </div>

          {liveTranscripts.length > 0 && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-2 max-h-60 overflow-y-auto">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Live Session Transcript
              </div>
              {liveTranscripts.map((t, i) => (
                <div key={i} className="text-sm text-slate-700 dark:text-slate-300">
                  <span className="font-semibold text-cyan-600 dark:text-cyan-400">{t.who}: </span>
                  {t.text}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
