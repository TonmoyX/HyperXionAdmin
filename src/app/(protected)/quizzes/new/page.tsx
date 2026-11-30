'use client';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { api } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { Button, PageHeader } from '@/components/ui';
import { QuizSettingsForm, toQuizPayload, toQuizValues } from '../QuizSettingsForm';

export default function NewQuizPage() {
  const router = useRouter();
  const initial = useMemo(() => toQuizValues(null), []);
  const create = useAction((v: Record<string, unknown>) => api.post<{ id: string }>('/admin/quizzes', v), { success: 'Quiz created. Now add questions.', invalidate: [['quizzes']], onSuccess: (q) => router.replace(`/quizzes/${q.id}?tab=questions`) });
  return (
    <>
      <PageHeader title="New quiz" back={{ href: '/quizzes', label: 'Quizzes' }} actions={<Button form="quiz-form" type="submit" variant="primary" loading={create.isPending}>Create quiz</Button>} />
      <QuizSettingsForm formId="quiz-form" initial={initial} onSubmit={(v) => create.mutate(toQuizPayload(v, true))} />
    </>
  );
}
