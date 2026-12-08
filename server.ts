import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Type, Modality } from '@google/genai';
import type { LiveServerMessage } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getApiKey(): string {
  return process.env.GEMINI_API_KEY || '';
}

let cachedKey = '';
let aiClient: GoogleGenAI | null = null;
let ttsClient: GoogleGenAI | null = null;
let liveClient: GoogleGenAI | null = null;

function ensureClients() {
  const key = getApiKey();
  if (!key) return null;
  if (key !== cachedKey || !aiClient || !ttsClient || !liveClient) {
    cachedKey = key;
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    ttsClient = new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    liveClient = new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return { ai: aiClient, ttsAi: ttsClient, liveAi: liveClient };
}

const OPTIGUARD_SYSTEM_INSTRUCTION = `You are OptiGuard AI Clinical Wellness Assistant, an evidence-based preventive ocular health and digital ergonomics guide.
Focus on Computer Vision Syndrome (CVS), tear-film evaporation, blink-rate dynamics (healthy resting rate 15-20 blinks/min vs screen rate 4-7 blinks/min), the 20-20-20 rule, display ergonomics, lighting contrast, and non-diagnostic vision therapy exercises (palming, figure-8 tracking, near-far focus shifting).
Important boundaries:
- Always provide clear, structured, actionable preventive guidance.
- Never claim to diagnose or treat medical disease; advise consulting a licensed optometrist or ophthalmologist for persistent pain, sudden vision loss, flashes/floaters, or double vision.
- Keep answers concise, calm, and well-organized with short paragraphs or bulleted steps.`;

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'optiguard-ai' });
});

// Multi-turn Gemini AI Eye-Care Assistant
app.post('/api/gemini/chat', async (req: Request, res: Response) => {
  try {
    const clients = ensureClients();
    if (!clients) {
      return res.status(500).json({
        error: 'Gemini API key is not set. Please select or add GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const { messages, userContext } = req.body as {
      messages?: Array<{ role: 'user' | 'model'; text: string }>;
      userContext?: {
        avgBpm?: number;
        strainScore?: number;
        wearsGlasses?: boolean;
        occupation?: string;
      };
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages array is required.' });
    }

    const sanitized = messages
      .slice(-16)
      .filter((m) => m && typeof m.text === 'string' && m.text.trim().length > 0)
      .map((m) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: m.text.slice(0, 2000) }],
      }));

    if (sanitized.length === 0) {
      return res.status(400).json({ error: 'At least one non-empty message is required.' });
    }

    const contextSummary = userContext
      ? `\nActive user context: Occupation=${userContext.occupation || 'Screen user'}, Wears corrective lenses=${Boolean(userContext.wearsGlasses)}, Recent average blink rate=${userContext.avgBpm ?? 'Not measured'} bpm, Latest eye strain score=${userContext.strainScore ?? 'Not measured'}/100.`
      : '';

    const response = await clients.ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: sanitized,
      config: {
        systemInstruction: OPTIGUARD_SYSTEM_INSTRUCTION + contextSummary,
      },
    });

    res.json({
      reply: response.text ?? 'I could not generate a response right now. Please try again.',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate AI response';
    console.error('Gemini chat error:', err);
    res.status(500).json({ error: message });
  }
});

// AI Eye-Strain Risk Assessment & Personalized Vision Therapy Generator
app.post('/api/gemini/risk-assessment', async (req: Request, res: Response) => {
  try {
    const clients = ensureClients();
    if (!clients) {
      return res.status(500).json({
        error: 'Gemini API key is not set. Please select or add GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const {
      dailyScreenHours,
      avgBpm,
      breakFrequencyMinutes,
      ambientLighting,
      wearsGlasses,
      symptoms,
      acuityEstimate,
    } = req.body as {
      dailyScreenHours?: number;
      avgBpm?: number;
      breakFrequencyMinutes?: number;
      ambientLighting?: string;
      wearsGlasses?: boolean;
      symptoms?: string[];
      acuityEstimate?: string;
    };

    const prompt = `Analyze these digital eye-strain metrics and generate a structured preventive ocular wellness evaluation and personalized vision therapy routine:
- Daily screen exposure: ${dailyScreenHours ?? 8} hours
- Measured blink rate: ${avgBpm ?? 11} blinks/minute
- Break interval: every ${breakFrequencyMinutes ?? 45} minutes
- Workspace lighting: ${ambientLighting ?? 'Mixed indoor'}
- Wears corrective glasses/contacts: ${Boolean(wearsGlasses)}
- Reported symptoms: ${Array.isArray(symptoms) && symptoms.length > 0 ? symptoms.join(', ') : 'None reported'}
- Latest visual acuity estimate: ${acuityEstimate ?? '20/20 baseline'}`;

    const response = await clients.ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: OPTIGUARD_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strainScore: {
              type: Type.INTEGER,
              description: 'Predicted eye-strain risk score from 0 (optimal) to 100 (high strain).',
            },
            riskLevel: {
              type: Type.STRING,
              description: 'One of Low, Moderate, Elevated, High.',
            },
            summary: {
              type: Type.STRING,
              description: 'Concise 2-3 sentence clinical-style preventive summary.',
            },
            keyDrivers: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Up to 4 concise risk drivers.',
            },
            therapyRoutine: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  instruction: { type: Type.STRING },
                },
              },
              description: '4 personalized vision therapy exercises with exact instructions.',
            },
            recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Up to 5 practical workstation and habit recommendations.',
            },
          },
        },
      },
    });

    const rawJson = (response.text ?? '{}')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '');
    const parsed = JSON.parse(rawJson);
    res.json(parsed);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to run risk assessment';
    console.error('Gemini risk assessment error:', err);
    res.status(500).json({ error: message });
  }
});

// Weekly Eye Health AI Digest
app.post('/api/gemini/weekly-report', async (req: Request, res: Response) => {
  try {
    const clients = ensureClients();
    if (!clients) {
      return res.status(500).json({
        error: 'Gemini API key is not set. Please select or add GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const { sessionsSummary } = req.body as { sessionsSummary?: string };
    if (!sessionsSummary || typeof sessionsSummary !== 'string') {
      return res.status(400).json({ error: 'sessionsSummary is required.' });
    }

    const response = await clients.ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: `Create a concise 3-part weekly ocular fatigue report (1. Trend Observation, 2. Blink & Break Pattern Insight, 3. Next Week Action Plan) from this telemetry summary:\n${sessionsSummary.slice(0, 2500)}`,
      config: {
        systemInstruction: OPTIGUARD_SYSTEM_INSTRUCTION,
      },
    });

    res.json({ report: response.text ?? '' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate weekly report';
    console.error('Weekly report error:', err);
    res.status(500).json({ error: message });
  }
});

// Find an Optometrist via Google Maps Grounding
app.post('/api/gemini/optometrists', async (req: Request, res: Response) => {
  try {
    const clients = ensureClients();
    if (!clients) {
      return res.status(500).json({
        error: 'Gemini API key is not set. Please select or add GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const { queryText, latitude, longitude } = req.body as {
      queryText?: string;
      latitude?: number;
      longitude?: number;
    };

    const locationPrompt =
      queryText && queryText.trim().length > 0
        ? `Find reputable optometrists, eye care clinics, and vision centers in or near ${queryText.trim()}. Include specialties (dry eye care, digital eye strain, comprehensive eye exams) and practical tips on what to ask during an exam.`
        : 'Find reputable optometrists and eye care clinics nearby that specialize in comprehensive eye exams, dry eye care, and digital eye strain.';

    const config: Record<string, unknown> = {
      tools: [{ googleMaps: {} }],
    };

    if (typeof latitude === 'number' && typeof longitude === 'number') {
      config.toolConfig = {
        retrievalConfig: {
          latLng: { latitude, longitude },
        },
      };
    }

    const response = await clients.ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: locationPrompt,
      config,
    });

    const rawChunks =
      (response.candidates?.[0]?.groundingMetadata?.groundingChunks as Array<{
        maps?: {
          uri?: string;
          title?: string;
          placeAnswerSources?: { reviewSnippets?: Array<{ content?: string }> };
        };
      }>) || [];

    const places = rawChunks
      .filter((c) => c.maps && (c.maps.title || c.maps.uri))
      .map((c) => ({
        title: c.maps?.title || 'Optometry Clinic',
        uri: c.maps?.uri || '',
        snippets:
          c.maps?.placeAnswerSources?.reviewSnippets
            ?.map((s) => s.content)
            .filter((s): s is string => Boolean(s)) || [],
      }));

    res.json({
      markdown: response.text ?? '',
      places,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to search optometrists';
    console.error('Optometrist search error:', err);
    res.status(500).json({ error: message });
  }
});

// Gemini TTS Endpoint (gemini-3.8-flash-lite-tts unary WAV output)
app.post('/api/gemini/tts', async (req: Request, res: Response) => {
  try {
    const clients = ensureClients();
    if (!clients) {
      return res.status(500).json({
        error: 'Gemini API key is not set. Please select or add GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const { text, style, voiceName } = req.body as {
      text?: string;
      style?: string;
      voiceName?: string;
    };

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'text is required for speech synthesis.' });
    }

    const allowedVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
    const selectedVoice = voiceName && allowedVoices.includes(voiceName) ? voiceName : 'Kore';

    const response = await clients.ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: text.slice(0, 1500),
              speechMetadata: {
                style: style || 'Calm, reassuring clinical wellness guide',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: selectedVoice },
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      return res.status(500).json({ error: 'No audio returned from speech model.' });
    }

    res.json({
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'TTS synthesis failed';
    console.error('Gemini TTS error:', err);
    res.status(500).json({ error: message });
  }
});

// Ensure unknown /api/* routes always return JSON instead of HTML fallback
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

const server = http.createServer(app);

// WebSocket bridge for Gemini Live API (gemini-4-live)
const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (request, socket, head) => {
  const reqUrl = request.url || '';
  if (reqUrl.startsWith('/ws/live')) {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  }
});

wss.on('connection', async (clientWs: WebSocket) => {
  const clients = ensureClients();
  if (!clients) {
    clientWs.send(
      JSON.stringify({
        error: 'Gemini API key is not set. Please select or add GEMINI_API_KEY in Settings > Secrets.',
      })
    );
    clientWs.close();
    return;
  }

  let session: Awaited<ReturnType<typeof clients.liveAi.live.connect>> | null = null;
  let closed = false;

  try {
    session = await clients.liveAi.live.connect({
      model: 'gemini-4-live',
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        systemInstruction:
          OPTIGUARD_SYSTEM_INSTRUCTION +
          '\nYou are conducting a live voice consultation inside OptiGuard AI. Keep spoken answers brief (2-4 sentences), natural, and calming so users can rest their eyes while listening.',
      },
      callbacks: {
        onmessage: (message: LiveServerMessage) => {
          if (closed || clientWs.readyState !== WebSocket.OPEN) return;
          const content = message.serverContent;
          for (const part of content?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
            }
          }
          if (content?.inputTranscription?.text) {
            clientWs.send(
              JSON.stringify({ inputTranscript: content.inputTranscription.text })
            );
          }
          if (content?.outputTranscription?.text) {
            clientWs.send(
              JSON.stringify({ outputTranscript: content.outputTranscription.text })
            );
          }
          if (content?.interrupted) {
            clientWs.send(JSON.stringify({ interrupted: true }));
          }
          if (content?.turnComplete) {
            clientWs.send(JSON.stringify({ turnComplete: true }));
          }
        },
        onerror: (err: unknown) => {
          console.error('Gemini Live session error:', err);
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(
              JSON.stringify({
                error: err instanceof Error ? err.message : 'Live session error',
              })
            );
          }
        },
        onclose: () => {
          if (!closed && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ closed: true }));
          }
        },
      },
    });

    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(JSON.stringify({ ready: true }));
    }
  } catch (err: unknown) {
    console.error('Failed to connect Gemini Live:', err);
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(
        JSON.stringify({
          error: err instanceof Error ? err.message : 'Failed to initialize Live voice session',
        })
      );
      clientWs.close();
    }
    return;
  }

  clientWs.on('message', (rawData) => {
    if (!session || closed) return;
    try {
      const payload = JSON.parse(rawData.toString()) as {
        audio?: string;
        video?: string;
        text?: string;
      };
      if (payload.audio) {
        session.sendRealtimeInput({
          audio: { data: payload.audio, mimeType: 'audio/pcm;rate=16000' },
        });
      }
      if (payload.video) {
        session.sendRealtimeInput({
          video: { data: payload.video, mimeType: 'image/jpeg' },
        });
      }
      if (payload.text) {
        session.sendRealtimeInput({ text: payload.text });
      }
    } catch (e) {
      console.error('Invalid Live client message:', e);
    }
  });

  clientWs.on('close', () => {
    closed = true;
    try {
      session?.close();
    } catch {
      // ignore close errors
    }
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) return next();
        const patched = result.code.replace(
          /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
          'const transport = normalizeModuleRunnerTransport({ connect() {}, disconnect() {}, send() {} });'
        );
        res.setHeader('Content-Type', 'application/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`OptiGuard AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
