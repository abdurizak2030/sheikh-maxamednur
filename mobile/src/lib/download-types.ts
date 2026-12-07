export type Kind = 'audio' | 'pdf';

export type Source = {
  /** `<lesson id>-<kind>`; also the file name. */
  key: string;
  lessonId: string;
  kind: Kind;
  title: string;
  url: string;
  extension: string;
};

export type Saved = Omit<Source, 'url' | 'extension'> & { uri: string; size: number };

export function sourcesFor(lesson: { id: string; audio_url?: string | null; pdf_url?: string | null }, title: string): Source[] {
  const make = (kind: Kind, url: string, fallback: string): Source => ({
    key: `${lesson.id}-${kind}`,
    lessonId: lesson.id,
    kind,
    title,
    url,
    extension: /\.([a-z0-9]{2,4})(?:\?|$)/i.exec(url)?.[1] ?? fallback,
  });
  return [
    ...(lesson.audio_url ? [make('audio', lesson.audio_url, 'm4a')] : []),
    ...(lesson.pdf_url ? [make('pdf', lesson.pdf_url, 'pdf')] : []),
  ];
}
