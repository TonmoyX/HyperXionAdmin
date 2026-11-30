'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Field, Select } from '@/components/ui';

export function MissionPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { data } = useQuery({ queryKey: ['missions', 'picker'], queryFn: () => api.list<{ id: string; title: string; missionCode: string }>('/admin/missions?limit=100') });
  return (
    <Field label="Mission" className="mb-6 max-w-md">
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select a mission…</option>
        {data?.items.map((m) => <option key={m.id} value={m.id}>{m.title} ({m.missionCode})</option>)}
      </Select>
    </Field>
  );
}
