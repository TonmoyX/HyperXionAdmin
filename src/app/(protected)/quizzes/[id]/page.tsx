'use client';
import { useQuery } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, use, useMemo, useState } from 'react';
import { api, qs, SITE_URL } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { fmtDate, label } from '@/lib/format';
import type { ContentStatus } from '@/lib/types';
import { Badge, Button, Card, EmptyState, ErrorState, LoadingRows, PageHeader, Pager, Stat, Table, Tabs, Td } from '@/components/ui';
import { PublishBar } from '@/components/PublishBar';
import { QuizSettingsForm, toQuizPayload, toQuizValues, type QuizValues } from '../QuizSettingsForm';
import { QuestionEditor, type Question } from './QuestionEditor';

interface Quiz {
  id: string;
  title: string;
  slug: string;
  status: ContentStatus;
  publishedAt: string | null;
  questions: Question[];
  validationErrors: string[];
  _count: { attempts: number };
  [k: string]: unknown;
}
type Tab = 'questions' | 'settings' | 'results';

function Builder({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? 'questions';
  const key = ['quizzes', id];
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: key, queryFn: () => api.get<Quiz>(`/admin/quizzes/${id}`) });
  const [dirty, setDirty] = useState(false);
  const [editing, setEditing] = useState<Question | 'new' | null>(null);
  const initial = useMemo(() => toQuizValues(data ?? null), [data]);
  const inv = [key, ['quizzes'], ['dashboard']];
  const save = useAction((v: QuizValues) => api.patch(`/admin/quizzes/${id}`, toQuizPayload(v, false)), { success: 'Quiz settings saved.', invalidate: inv });
  const publish = useAction((at?: string) => api.post(`/admin/quizzes/${id}/publish`, at ? { publishAt: at } : {}), { success: 'Quiz published.', invalidate: inv });
  const unpublish = useAction(() => api.post(`/admin/quizzes/${id}/unpublish`), { success: 'Quiz unpublished.', invalidate: inv });
  const archive = useAction(() => api.post(`/admin/quizzes/${id}/archive`), { success: 'Quiz archived.', invalidate: inv });
  const reorder = useAction((ids: string[]) => api.post(`/admin/quizzes/${id}/questions/reorder`, { ids }), { invalidate: [key] });

  if (isError) return <ErrorState error={error} retry={refetch} />;
  if (isLoading || !data) return <LoadingRows rows={8} />;
  const move = (i: number, dir: -1 | 1) => {
    const ids = data.questions.map((q) => q.id);
    [ids[i], ids[i + dir]] = [ids[i + dir], ids[i]];
    reorder.mutate(ids);
  };
  const totalPoints = data.questions.reduce((s, q) => s + q.points, 0);

  return (
    <>
      <PageHeader title={data.title} description={`${data.questions.length} questions · ${totalPoints} points`} back={{ href: '/quizzes', label: 'Quizzes' }} />
      <PublishBar
        status={data.status}
        publishedAt={data.publishedAt}
        dirty={dirty}
        saving={save.isPending}
        busy={publish.isPending || unpublish.isPending || archive.isPending}
        onSave={() => (document.getElementById('quiz-form') as HTMLFormElement | null)?.requestSubmit()}
        onPublish={(at) => publish.mutate(at)}
        onUnpublish={() => unpublish.mutate(undefined)}
        onArchive={() => archive.mutate(undefined)}
        purge={{ entity: 'quiz', id, redirectTo: '/quizzes' }}
        canPublish={data.validationErrors.length === 0}
        previewHref={`${SITE_URL}/quiz/${data.slug}`}
      />
      {data.validationErrors.length > 0 && (
        <div className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/5 px-4 py-3 text-sm text-amber-100">
          <p className="font-medium">Complete these before publishing:</p>
          <ul className="mt-1 list-disc pl-5 text-amber-100/80">{data.validationErrors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}
      <Tabs<Tab>
        value={tab}
        onChange={(t) => router.replace(`/quizzes/${id}${t === 'questions' ? '' : `?tab=${t}`}`)}
        tabs={[
          { id: 'questions', label: 'Questions', count: data.questions.length },
          { id: 'settings', label: 'Settings' },
          { id: 'results', label: 'Results', count: data._count.attempts },
        ]}
      />
      {tab === 'settings' && <QuizSettingsForm formId="quiz-form" initial={initial} onDirtyChange={setDirty} onSubmit={(v) => save.mutate(v)} />}
      {tab === 'questions' && (
        <div className="grid gap-6 xl:grid-cols-[1fr_30rem]">
          <Card title="Question bank" actions={<Button variant="primary" onClick={() => setEditing('new')}>+ Add question</Button>}>
            {!data.questions.length ? (
              <EmptyState title="No questions yet" message="Add single-choice, multiple-select or true/false questions." />
            ) : (
              <ol className="space-y-3">
                {data.questions.map((q, i) => (
                  <li key={q.id} className={`rounded-xl border p-4 ${editing !== 'new' && editing?.id === q.id ? 'border-accent' : 'border-line/70'}`}>
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-elevated text-xs font-semibold text-accent">{i + 1}</span>
                      <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setEditing(q)}>
                        <p className="text-sm font-medium text-fg hover:text-accent">{q.questionTextMd}</p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <Badge>{label(q.questionType)}</Badge>
                          <Badge tone="indigo">{q.points} pt</Badge>
                          {q.attemptCount > 0 && <Badge tone="info">{q.attemptCount} answers</Badge>}
                        </div>
                        <ul className="mt-2 space-y-0.5 text-xs">
                          {q.options.map((o) => (
                            <li key={o.id} className={o.isCorrect ? 'text-emerald-300' : 'text-muted'}>{o.isCorrect ? '✓' : '·'} {o.optionText}</li>
                          ))}
                        </ul>
                      </button>
                      <div className="flex flex-col">
                        <Button variant="ghost" className="px-2 py-0.5" disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)} aria-label="Move up">↑</Button>
                        <Button variant="ghost" className="px-2 py-0.5" disabled={i === data.questions.length - 1 || reorder.isPending} onClick={() => move(i, 1)} aria-label="Move down">↓</Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
          {editing && <QuestionEditor key={editing === 'new' ? 'new' : editing.id} quizId={id} question={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
        </div>
      )}
      {tab === 'results' && <Results quizId={id} />}
    </>
  );
}

interface Attempt {
  id: string;
  status: string;
  startedAt: string;
  submittedAt: string | null;
  scorePoints: number | null;
  maximumPoints: number | null;
  percentage: string | null;
  correctCount: number | null;
  totalQuestions: number | null;
  elapsedSeconds: number | null;
}
interface Summary {
  submitted: number;
  averagePercentage: number | null;
  bestPercentage: number | null;
  averageElapsedSeconds: number | null;
  completionRate: number | null;
  byStatus: Record<string, number>;
}

function Results({ quizId }: { quizId: string }) {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useQuery({ queryKey: ['quizzes', quizId, 'attempts', page], queryFn: () => api.list<Attempt>(`/admin/quizzes/${quizId}/attempts${qs({ page, limit: 25 })}`) });
  if (isLoading || !data) return <LoadingRows />;
  const s = data.meta.summary as Summary;
  const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v)}%`);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Attempts" value={data.meta.total} />
        <Stat label="Submitted" value={s.submitted} />
        <Stat label="Completion rate" value={pct(s.completionRate)} />
        <Stat label="Average score" value={pct(s.averagePercentage)} />
        <Stat label="Best score" value={pct(s.bestPercentage)} hint={s.averageElapsedSeconds ? `Avg. time ${Math.round(s.averageElapsedSeconds / 60)} min` : undefined} />
      </div>
      {!data.items.length ? (
        <EmptyState title="No attempts yet" />
      ) : (
        <>
          <Table head={['Started', 'Status', 'Score', 'Correct', 'Time']}>
            {data.items.map((a) => (
              <tr key={a.id}>
                <Td className="text-muted">{fmtDate(a.startedAt, true)}</Td>
                <Td><Badge tone={a.status === 'submitted' ? 'success' : a.status === 'expired' ? 'warning' : 'neutral'}>{label(a.status)}</Badge></Td>
                <Td className="tabular-nums">{a.percentage !== null ? `${Math.round(Number(a.percentage))}% (${a.scorePoints}/${a.maximumPoints})` : '—'}</Td>
                <Td className="tabular-nums">{a.correctCount !== null ? `${a.correctCount}/${a.totalQuestions}` : '—'}</Td>
                <Td className="tabular-nums text-muted">{a.elapsedSeconds ? `${Math.floor(a.elapsedSeconds / 60)}m ${a.elapsedSeconds % 60}s` : '—'}</Td>
              </tr>
            ))}
          </Table>
          <Pager page={page} totalPages={data.meta.totalPages} total={data.meta.total} onPage={setPage} />
        </>
      )}
    </div>
  );
}

export default function QuizBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<LoadingRows rows={8} />}>
      <Builder id={id} />
    </Suspense>
  );
}
