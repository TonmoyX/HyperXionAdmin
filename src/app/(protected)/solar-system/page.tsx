'use client';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, errorMessage } from '@/lib/api';
import { label } from '@/lib/format';
import { useToast } from '@/components/toast';
import { Badge, Button, Card, ErrorState, LinkButton, LoadingRows, PageHeader, StatusBadge } from '@/components/ui';
import type { ContentStatus } from '@/lib/types';

interface Row {
  id: string;
  name: string;
  slug: string;
  bodyType: string;
  status: ContentStatus;
  publishedAt: string | null;
  isFeatured: boolean;
  sortOrder: number;
  parent: { id: string; name: string } | null;
  isSolarSystem: boolean;
}

const GROUPS: { type: string; title: string; solar?: boolean }[] = [
  { type: 'star', title: 'Sun', solar: true },
  { type: 'planet', title: 'Planets' },
  { type: 'dwarf_planet', title: 'Dwarf planets' },
  { type: 'moon', title: 'Moons' },
  { type: 'comet', title: 'Comets' },
  { type: 'star', title: 'Other stars', solar: false },
  { type: 'galaxy', title: 'Galaxies' },
  { type: 'black_hole', title: 'Black holes' },
  { type: 'other', title: 'Other objects' },
];

/** Categories & display order: reorder within each category and toggle featured flags. */
export default function SolarSystemAdmin() {
  const qc = useQueryClient();
  const toast = useToast();
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ['bodies', 'all'], queryFn: () => api.list<Row>('/admin/celestial-bodies?limit=100') });
  const [saving, setSaving] = useState<string | null>(null);

  const patch = async (id: string, body: Record<string, unknown>) => {
    setSaving(id);
    try {
      await api.patch(`/admin/celestial-bodies/${id}`, body);
      await qc.invalidateQueries({ queryKey: ['bodies'] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(null);
    }
  };

  const move = async (list: Row[], i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const reordered = [...list];
    [reordered[i], reordered[j]] = [reordered[j], reordered[i]];
    setSaving(list[i].id);
    try {
      // Persist a clean sequence for the whole category so ordering is deterministic.
      await Promise.all(reordered.map((b, idx) => (b.sortOrder !== idx * 10 ? api.patch(`/admin/celestial-bodies/${b.id}`, { sortOrder: idx * 10 }) : null)));
      await qc.invalidateQueries({ queryKey: ['bodies'] });
      toast.success('Display order updated.');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(null);
    }
  };

  return (
    <>
      <PageHeader title="Universe overview" description="Categories, display order and featured objects for the Solar System, stars, galaxies, black holes and comets." actions={<LinkButton href="/celestial-bodies/new" variant="primary">+ Add celestial body</LinkButton>} />
      {isError && <ErrorState error={error} retry={refetch} />}
      {isLoading && <LoadingRows rows={8} />}
      {data && (
        <div className="grid gap-6 xl:grid-cols-2">
          {GROUPS.map((g) => {
            const list = data.items.filter((b) => b.bodyType === g.type && (g.solar === undefined || b.isSolarSystem === g.solar)).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
            if (!list.length && g.type === 'other') return null;
            return (
              <Card key={g.title} title={`${g.title} (${list.length})`} description={`${list.filter((b) => b.status === 'published').length} published`}>
                {list.length ? (
                  <ol className="divide-y divide-line/50">
                    {list.map((b, i) => (
                      <li key={b.id} className="flex items-center gap-3 py-2.5">
                        <span className="w-6 text-right text-xs tabular-nums text-muted">{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <Link href={`/celestial-bodies/${b.id}`} className="font-medium text-fg hover:text-accent">
                            {b.name}
                          </Link>
                          {b.parent && <span className="ml-2 text-xs text-muted">orbits {b.parent.name}</span>}
                        </div>
                        <StatusBadge status={b.status} publishedAt={b.publishedAt} />
                        <button type="button"
                          onClick={() => patch(b.id, { isFeatured: !b.isFeatured })}
                          disabled={saving === b.id}
                          className="text-xs"
                          aria-pressed={b.isFeatured}
                          title="Toggle featured"
                        >
                          {b.isFeatured ? <Badge tone="info">★ Featured</Badge> : <Badge>☆ Feature</Badge>}
                        </button>
                        <div className="flex">
                          <Button variant="ghost" className="px-2" disabled={i === 0 || !!saving} onClick={() => move(list, i, -1)} aria-label={`Move ${b.name} up`}>
                            ↑
                          </Button>
                          <Button variant="ghost" className="px-2" disabled={i === list.length - 1 || !!saving} onClick={() => move(list, i, 1)} aria-label={`Move ${b.name} down`}>
                            ↓
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-muted">No {label(g.type).toLowerCase()} records yet.</p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
