import { Group, Item } from '@/components/layout';
import { Screen } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

const LANGUAGES = [['ar', 'العربية'], ['so', 'Soomaali'], ['en', 'English']] as const;

export default function Language() {
  const { t, lang, setLang } = useI18n();
  return (
    <Screen back narrow title={t.language}>
      <Group>
        {LANGUAGES.map(([code, label]) => (
          <Item key={code} icon="globe-outline" label={label} selected={lang === code} onPress={() => setLang(code)} />
        ))}
      </Group>
    </Screen>
  );
}
