import { Group, Item } from '@/components/layout';
import { Notice, Screen } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export default function Appearance() {
  const { t } = useI18n();
  return (
    <Screen back narrow title={t.appearance}>
      <Group>
        <Item icon="moon-outline" label={t.dark} selected onPress={() => {}} />
      </Group>
      <Notice text={t.appearanceNote} />
    </Screen>
  );
}
