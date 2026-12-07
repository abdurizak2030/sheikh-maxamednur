import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput } from 'react-native';

import { Notice, Query, Row, Screen, Section, colors } from '@/components/ui';
import { useBooks, useLessons, useSubjects } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { matches, pickTitle } from '@/lib/text';

// Matching runs on the phone so Arabic spelling variants are found.
// With a large library this has to move to the server.
export default function Search() {
  const { t, lang, rtl } = useI18n();
  const [query, setQuery] = useState('');
  const subjects = useSubjects();
  const books = useBooks();
  const lessons = useLessons();
  const ready = subjects.data && books.data && lessons.data
    ? { subjects: subjects.data, books: books.data, lessons: lessons.data }
    : undefined;
  const combined = {
    data: ready,
    isError: subjects.isError || books.isError || lessons.isError,
    refetch: () => Promise.all([subjects.refetch(), books.refetch(), lessons.refetch()]),
  };

  return (
    <Screen back title={t.search}>
      <TextInput value={query} onChangeText={setQuery} autoFocus placeholder={t.searchHint}
        placeholderTextColor={colors.muted} accessibilityLabel={t.search}
        className="rounded-2xl bg-card px-4 py-3 text-base text-white" style={{ textAlign: rtl ? 'right' : 'left' }} />
      {query.trim() ? (
        <Query query={combined}>
          {(data) => {
            const groups = [
              { title: t.subjects, items: data.subjects.filter((x) => matches(x, query)), path: 'subject' },
              { title: t.books, items: data.books.filter((x) => matches(x, query)), path: 'book' },
              { title: t.lessons, items: data.lessons.filter((x) => matches(x, query)), path: 'lesson' },
            ] as const;
            if (groups.every((g) => !g.items.length)) return <Notice text={t.noResults} />;
            return groups.filter((g) => g.items.length).flatMap((g) => [
              <Section key={g.path} title={g.title} />,
              ...g.items.map((x) => (
                <Row key={x.id} cover={x.cover_url} title={pickTitle(x, lang)}
                  onPress={() => router.push(`/${g.path}/${x.id}`)} />
              )),
            ]);
          }}
        </Query>
      ) : null}
    </Screen>
  );
}
