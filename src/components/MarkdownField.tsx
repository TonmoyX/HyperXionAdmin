'use client';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { useMemo, useState, type TextareaHTMLAttributes } from 'react';
import { Textarea } from './ui';

/** Markdown textarea with a sanitized live preview (structured content, no raw HTML/JS). */
export function MarkdownField({ value, rows = 10, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { value?: string }) {
  const [preview, setPreview] = useState(false);
  const html = useMemo(() => (preview ? DOMPurify.sanitize(marked.parse(value ?? '', { async: false }) as string) : ''), [preview, value]);
  return (
    <div className="rounded-xl border border-line/70">
      <div className="flex items-center justify-between border-b border-line/60 px-3 py-1.5 text-xs">
        <span className="text-muted">Markdown · **bold**, *italic*, ## heading, - list, [link](https://…)</span>
        <div className="flex gap-1">
          <button type="button" onClick={() => setPreview(false)} className={`rounded px-2 py-0.5 ${!preview ? 'bg-elevated text-fg' : 'text-muted'}`}>
            Write
          </button>
          <button type="button" onClick={() => setPreview(true)} className={`rounded px-2 py-0.5 ${preview ? 'bg-elevated text-fg' : 'text-muted'}`}>
            Preview
          </button>
        </div>
      </div>
      {preview ? (
        <div className="md-preview min-h-[10rem] p-4 text-sm" dangerouslySetInnerHTML={{ __html: html || '<p><em>Nothing to preview.</em></p>' }} />
      ) : (
        <Textarea {...p} value={value} rows={rows} className="rounded-t-none border-0 focus:shadow-none" />
      )}
    </div>
  );
}
