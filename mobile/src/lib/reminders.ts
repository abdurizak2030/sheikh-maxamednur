/**
 * The daily reminder on the home screen: verses and well-known authentic hadith about
 * knowledge and remembrance, one per day. Written out here so the text is always exact.
 */
export type Reminder = { arabic: string; source: string };

export const REMINDERS: Reminder[] = [
  { arabic: 'وَقُل رَّبِّ زِدْنِي عِلْمًا', source: 'طه: ١١٤' },
  { arabic: 'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ', source: 'البقرة: ١٥٢' },
  { arabic: 'إِنَّمَا يَخْشَى اللَّهَ مِنْ عِبَادِهِ الْعُلَمَاءُ', source: 'فاطر: ٢٨' },
  { arabic: 'يَرْفَعِ اللَّهُ الَّذِينَ آمَنُوا مِنكُمْ وَالَّذِينَ أُوتُوا الْعِلْمَ دَرَجَاتٍ', source: 'المجادلة: ١١' },
  { arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', source: 'الرعد: ٢٨' },
  { arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا', source: 'الشرح: ٥-٦' },
  { arabic: 'قُلْ هَلْ يَسْتَوِي الَّذِينَ يَعْلَمُونَ وَالَّذِينَ لَا يَعْلَمُونَ', source: 'الزمر: ٩' },
  { arabic: 'مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ', source: 'متفق عليه' },
  { arabic: 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ', source: 'رواه مسلم' },
  { arabic: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ', source: 'متفق عليه' },
  { arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ', source: 'رواه البخاري' },
  {
    arabic: 'كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَنِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    source: 'متفق عليه',
  },
];

/** The same reminder all day, a different one the next day. */
export function reminderFor(date = new Date()): Reminder {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return REMINDERS[day % REMINDERS.length];
}
