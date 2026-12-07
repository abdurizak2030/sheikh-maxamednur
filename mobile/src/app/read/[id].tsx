/** Reads a book's PDF inside the app, full screen (never in an outside browser). */
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PdfView } from '@/components/PdfView';
import { Notice, T } from '@/components/ui';
import { useBooks } from '@/lib/api';
import { colors } from '@/lib/brand';
import { useI18n } from '@/lib/i18n';
import { pickTitle } from '@/lib/text';

export default function ReadBook() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang, row, rtl } = useI18n();
  const insets = useSafeAreaInsets();
  const books = useBooks();
  const book = books.data?.find((b) => b.id === id);
  return (
    <View className="flex-1 bg-ink" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <View style={{ flexDirection: row, alignItems: 'center', gap: 12, padding: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.back} hitSlop={12}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <Ionicons name={rtl ? 'arrow-forward' : 'arrow-back'} size={24} color={colors.white} />
        </Pressable>
        <T className="flex-1 text-lg font-bold text-white" numberOfLines={1}>{book ? pickTitle(book, lang) : t.showPdf}</T>
      </View>
      {book?.pdf_url ? <PdfView uri={book.pdf_url} />
        : <View style={{ padding: 16 }}><Notice text={books.isFetching ? t.loading : t.noPdf} /></View>}
    </View>
  );
}
