/** A card's "Edit" button that opens its text fields in place. */
import { useState } from 'react';

import { Button, Field } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export type EditField = { name: string; label: string; value: string; multiline?: boolean };

export function AdminEdit({ fields, onSave }: { fields: EditField[]; onSave: (values: Record<string, string>) => void }) {
  const { t } = useI18n();
  const [values, setValues] = useState<Record<string, string>>();
  if (!values) {
    return (
      <Button quiet icon="create-outline" label={t.edit}
        onPress={() => setValues(Object.fromEntries(fields.map((f) => [f.name, f.value])))} />
    );
  }
  return (
    <>
      {fields.map((f) => (
        <Field key={f.name} label={f.label} value={values[f.name]} multiline={f.multiline}
          onChangeText={(v: string) => setValues({ ...values, [f.name]: v })} />
      ))}
      <Button icon="save" label={t.save} disabled={!values[fields[0].name].trim()}
        onPress={() => { onSave(values); setValues(undefined); }} />
      <Button quiet icon="close" label={t.dismiss} onPress={() => setValues(undefined)} />
    </>
  );
}
