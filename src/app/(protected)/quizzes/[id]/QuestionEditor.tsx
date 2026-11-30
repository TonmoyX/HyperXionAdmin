'use client';
import { useFieldArray, useForm } from 'react-hook-form';
import { api } from '@/lib/api';
import { useAction } from '@/lib/mutations';
import { Button, Card, Checkbox, Field, Input, Select, Textarea } from '@/components/ui';
import { useConfirm } from '@/components/confirm';

export interface Option {
  id: string;
  optionText: string;
  isCorrect: boolean;
  sortOrder: number;
}
export interface Question {
  id: string;
  questionTextMd: string;
  questionType: 'single_choice' | 'multiple_select' | 'true_false';
  explanationMd: string | null;
  points: number;
  sortOrder: number;
  isRequired: boolean;
  attemptCount: number;
  options: Option[];
}

type V = {
  questionTextMd: string;
  questionType: Question['questionType'];
  explanationMd: string;
  points: number;
  options: { id?: string; optionText: string; isCorrect: boolean }[];
};

const TYPE_HINT = {
  single_choice: 'Exactly one correct option.',
  multiple_select: 'More than one correct option; exact-match scoring.',
  true_false: 'Two options, one correct.',
};

/** Create or edit a question with its options and answer key. */
export function QuestionEditor({ quizId, question, onDone }: { quizId: string; question: Question | null; onDone: () => void }) {
  const confirm = useConfirm();
  const form = useForm<V>({
    defaultValues: question
      ? { questionTextMd: question.questionTextMd, questionType: question.questionType, explanationMd: question.explanationMd ?? '', points: question.points, options: question.options.map((o) => ({ id: o.id, optionText: o.optionText, isCorrect: o.isCorrect })) }
      : { questionTextMd: '', questionType: 'single_choice', explanationMd: '', points: 1, options: [{ optionText: '', isCorrect: true }, { optionText: '', isCorrect: false }, { optionText: '', isCorrect: false }] },
  });
  const opts = useFieldArray({ control: form.control, name: 'options' });
  const type = form.watch('questionType');
  const inv = [['quizzes', quizId], ['quizzes']];

  const save = useAction(
    async (v: V) => {
      const options = v.options.filter((o) => o.optionText.trim());
      const correct = options.filter((o) => o.isCorrect).length;
      if (v.questionType !== 'multiple_select' && correct !== 1) throw new Error('Mark exactly one option as correct.');
      if (v.questionType === 'multiple_select' && correct < 2) throw new Error('Multiple-select questions need at least two correct options.');
      if (v.questionType === 'true_false' && options.length !== 2) throw new Error('True/false questions need exactly two options.');
      const fields = { questionTextMd: v.questionTextMd, explanationMd: v.explanationMd || (question ? null : undefined), points: Number(v.points) };
      if (!question) {
        return api.post(`/admin/quizzes/${quizId}/questions`, { ...fields, questionType: v.questionType, options: options.map((o, i) => ({ optionText: o.optionText, isCorrect: o.isCorrect, sortOrder: i })) });
      }
      await api.patch(`/admin/questions/${question.id}`, { ...fields, questionType: v.questionType });
      // Sync options: update existing (correct ones last so single-answer clearing is deterministic), add new ones.
      const existing = options.filter((o) => o.id);
      for (const o of [...existing.filter((x) => !x.isCorrect), ...existing.filter((x) => x.isCorrect)]) {
        const prev = question.options.find((p) => p.id === o.id)!;
        if (prev.optionText !== o.optionText || prev.isCorrect !== o.isCorrect) await api.patch(`/admin/answer-options/${o.id}`, { optionText: o.optionText, isCorrect: o.isCorrect });
      }
      const added = options.filter((o) => !o.id);
      if (added.length) await api.post(`/admin/questions/${question.id}/options`, { options: added.map((o) => ({ optionText: o.optionText, isCorrect: o.isCorrect })) });
      const removed = question.options.filter((p) => !options.some((o) => o.id === p.id));
      for (const r of removed) await api.del(`/admin/answer-options/${r.id}`);
    },
    { success: question ? 'Question saved.' : 'Question added.', invalidate: inv, onSuccess: onDone },
  );
  const del = useAction(() => api.del(`/admin/questions/${question!.id}`), { success: 'Question deleted.', invalidate: inv, onSuccess: onDone });

  const setType = (t: V['questionType']) => {
    form.setValue('questionType', t, { shouldDirty: true });
    if (t === 'true_false') form.setValue('options', [{ optionText: 'True', isCorrect: true }, { optionText: 'False', isCorrect: false }], { shouldDirty: true });
  };
  const markCorrect = (i: number, checked: boolean) => {
    if (type === 'multiple_select') form.setValue(`options.${i}.isCorrect`, checked, { shouldDirty: true });
    else form.getValues('options').forEach((_, j) => form.setValue(`options.${j}.isCorrect`, j === i, { shouldDirty: true }));
  };

  return (
    <Card title={question ? 'Edit question' : 'New question'} actions={<button type="button" onClick={onDone} className="text-xs text-muted hover:text-fg">Close ✕</button>}>
      {question && question.attemptCount > 0 && (
        <p className="mb-4 rounded-lg bg-amber-400/10 px-3 py-2 text-xs text-amber-200">This question has {question.attemptCount} recorded attempt(s). Changing the answer key affects future scoring only.</p>
      )}
      <form onSubmit={form.handleSubmit((v) => save.mutate(v))} className="space-y-4">
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <Field label="Question type" hint={TYPE_HINT[type]}>
            <Select value={type} onChange={(e) => setType(e.target.value as V['questionType'])} disabled={!!question && question.questionType === 'true_false'}>
              <option value="single_choice">Single choice</option>
              <option value="multiple_select">Multiple select</option>
              <option value="true_false">True / False</option>
            </Select>
          </Field>
          <Field label="Points"><Input type="number" min={1} max={100} {...form.register('points', { valueAsNumber: true, min: 1 })} /></Field>
        </div>
        <Field label="Question" required error={form.formState.errors.questionTextMd?.message} hint="Supports **bold**, *italic* and `code`.">
          <Textarea rows={3} className="font-sans" {...form.register('questionTextMd', { required: 'Question text is required' })} />
        </Field>
        <div>
          <span className="mb-1.5 block text-xs font-medium text-fg">Options & answer key</span>
          <div className="space-y-2">
            {opts.fields.map((f, i) => (
              <div key={f.id} className={`flex items-center gap-2 rounded-lg border p-2 ${form.watch(`options.${i}.isCorrect`) ? 'border-emerald-400/50 bg-emerald-400/5' : 'border-line/60'}`}>
                <input
                  type={type === 'multiple_select' ? 'checkbox' : 'radio'}
                  checked={form.watch(`options.${i}.isCorrect`)}
                  onChange={(e) => markCorrect(i, e.target.checked)}
                  className="h-4 w-4 accent-emerald-400"
                  aria-label={`Mark option ${i + 1} correct`}
                />
                <Input {...form.register(`options.${i}.optionText`)} placeholder={`Option ${i + 1}`} disabled={type === 'true_false' && !question} />
                {type !== 'true_false' && (
                  <Button type="button" variant="ghost" className="px-2" onClick={() => opts.remove(i)} disabled={opts.fields.length <= 2} aria-label="Remove option">✕</Button>
                )}
              </div>
            ))}
          </div>
          {type !== 'true_false' && opts.fields.length < 12 && (
            <Button type="button" className="mt-2" onClick={() => opts.append({ optionText: '', isCorrect: false })}>+ Add option</Button>
          )}
        </div>
        <Field label="Explanation" hint="Shown on the results page when explanations are enabled.">
          <Textarea rows={3} className="font-sans" {...form.register('explanationMd')} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant="primary" loading={save.isPending}>{question ? 'Save question' : 'Add question'}</Button>
          {question && (
            <Button
              type="button"
              variant="danger"
              loading={del.isPending}
              disabled={question.attemptCount > 0}
              title={question.attemptCount > 0 ? 'Questions with attempts cannot be deleted' : undefined}
              onClick={async () => (await confirm({ title: 'Delete this question?', message: 'This cannot be undone.', danger: true, confirmLabel: 'Delete' })) && del.mutate(undefined)}
            >
              Delete
            </Button>
          )}
        </div>
        <Checkbox label="Required" checked readOnly hint="All questions count toward the score; unanswered questions score zero." />
      </form>
    </Card>
  );
}
