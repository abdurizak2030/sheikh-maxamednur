import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';
import { env } from '@/lib/env';
import { withRoute, enforceRateLimit } from '@/lib/apiHandler';

let ai: GoogleGenAI | null = null;
if (env.GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    console.log('Gemini API initialized for daily reminders.');
  } catch (err) {
    console.log('Failed to initialize Gemini API, will use local fallback presets:', err);
  }
}

const LOCAL_REMINDERS = [
  {
    arabic: 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ',
    source: 'Saxiix Muslim',
    topic: 'Fadliga Cilmi Barashada',
  },
  {
    arabic: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى',
    source: 'Al-Bukhari & Muslim',
    topic: 'Ikhlaaska',
  },
  {
    arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    source: 'Sahih Al-Bukhari',
    topic: 'Barashada Qoraanka',
  },
  {
    arabic: 'اتَّقِ اللَّهَ حَيْثُمَا كُنْتَ، وَأَتْبِعِ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا',
    source: 'Tirmidi',
    topic: 'Taqwada iyo Dhaqanka',
  },
  {
    arabic: 'احْفَظِ اللَّهَ يَحْفَظْكَ، احْفَظِ اللَّهَ تَجِدْهُ تُجَاهَكَ',
    source: 'Arbaciin An-Nawawi',
    topic: 'Garabtaagga Ilaahay',
  },
];

export const GET = withRoute(async (req: NextRequest) => {
  enforceRateLimit(req, 'api');

  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents:
          'Provide a beautiful, precise, motivational Islamic quote or Hadith (in its original Arabic only — do not translate it) ' +
          'focusing on Quranic research, Islamic learning (Sciences / Funuun), or good character (Tarbiyah). Dignified, authoritative tone.',
        config: {
          systemInstruction:
            'You are an expert Islamic academic. You provide authentic and elegant Arabic quotes/Hadiths with exact sources. Respond in Arabic only — never include a translation.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              arabic: { type: Type.STRING },
              source: { type: Type.STRING },
              topic: { type: Type.STRING },
            },
            required: ['arabic', 'source', 'topic'],
          },
        },
      });

      if (response.text) {
        return NextResponse.json(JSON.parse(response.text));
      }
    } catch {
      console.log('Gemini API unavailable, serving local fallback reminder instead.');
    }
  }

  const reminder = LOCAL_REMINDERS[Math.floor(Math.random() * LOCAL_REMINDERS.length)];
  return NextResponse.json(reminder);
});
