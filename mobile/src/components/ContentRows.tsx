/** Turns saved references (favorites, playlist items, history) into tappable rows. */
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable } from 'react-native';

import { Notice, Row, colors, type IconName } from './ui';
import { useBooks, useLessons, useSubjects, useVideos } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { pickTitle } from '@/lib/text';
import type { Saved } from '@/lib/user';

export function ContentRows({ items, onRemove }: { items: Saved[]; onRemove?: (item: Saved) => void }) {
  const { t, lang } = useI18n();
  const lessons = useLessons();
  const videos = useVideos();
  const subjects = useSubjects();
  const books = useBooks();
  type Source = { list: { id: string; cover_url?: string | null; title?: string | null }[] | undefined; path: string; icon: IconName };
  const sources: Record<Saved['content_type'], Source> = {
    cashir: { list: lessons.data, path: 'lesson', icon: 'headset' },
    audio: { list: lessons.data, path: 'lesson', icon: 'headset' },
    video: { list: videos.data, path: 'video', icon: 'videocam' },
    fanni: { list: subjects.data, path: 'subject', icon: 'library' },
    kitaab: { list: books.data, path: 'book', icon: 'book' },
  };

  const rows = items.flatMap((item) => {
    const source = sources[item.content_type];
    const found = source.list?.find((x) => x.id === item.content_id);
    return found ? [{ item, found, source }] : [];
  });

  if (!rows.length) {
    const loading = lessons.isPending || videos.isPending;
    return <Notice text={items.length && loading ? t.loading : t.empty} />;
  }
  return rows.map(({ item, found, source }) => (
    <Row key={`${item.content_type}-${item.content_id}`} icon={source.icon as IconName} cover={found.cover_url}
      title={pickTitle(found, lang)} onPress={() => router.push(`/${source.path}/${found.id}` as Href)}
      trailing={onRemove ? (
        <Pressable accessibilityRole="button" accessibilityLabel={t.remove} hitSlop={10} onPress={() => onRemove(item)}>
          <Ionicons name="close-circle" size={22} color={colors.muted} />
        </Pressable>
      ) : undefined} />
  ));
}
