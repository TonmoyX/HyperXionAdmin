'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSession } from '@/lib/session';

interface Item {
  label: string;
  href: string;
  permission?: string;
}
interface Group {
  label: string;
  icon: string;
  items: Item[];
}

/** Sidebar mirrors the blueprint's Control Center information architecture (§10). */
const NAV: Group[] = [
  { label: 'Overview', icon: '◎', items: [{ label: 'Dashboard', href: '/dashboard', permission: 'analytics.view' }] },
  {
    label: 'Website Management',
    icon: '⌂',
    items: [
      { label: 'Homepage Editor', href: '/website/homepage', permission: 'content.manage' },
      { label: 'Pages Manager', href: '/website/pages', permission: 'content.manage' },
      { label: 'Navigation Manager', href: '/website/navigation', permission: 'content.manage' },
      { label: 'Announcements', href: '/settings?tab=announcement', permission: 'settings.manage' },
      { label: 'SEO Settings', href: '/settings?tab=seo', permission: 'settings.manage' },
    ],
  },
  {
    label: 'Universe',
    icon: '☉',
    items: [
      { label: 'Overview & Display Order', href: '/solar-system', permission: 'planets.update' },
      { label: 'All Celestial Bodies', href: '/celestial-bodies', permission: 'planets.update' },
      { label: 'Black Holes', href: '/celestial-bodies?bodyType=black_hole', permission: 'planets.update' },
      { label: 'Stars', href: '/celestial-bodies?bodyType=star', permission: 'planets.update' },
      { label: 'Galaxies', href: '/celestial-bodies?bodyType=galaxy', permission: 'planets.update' },
      { label: 'Comets', href: '/celestial-bodies?bodyType=comet', permission: 'planets.update' },
      { label: 'Spacecraft', href: '/spacecraft', permission: 'spacecraft.manage' },
      { label: 'Rocket Science PDFs', href: '/documents', permission: 'content.manage' },
    ],
  },
  { label: 'Media Library', icon: '▧', items: [{ label: 'All Media', href: '/media', permission: 'media.upload' }] },
  {
    label: 'Mission Management',
    icon: '🚀',
    items: [
      { label: 'All Missions', href: '/missions', permission: 'missions.manage' },
      { label: 'Mission Updates', href: '/mission-updates', permission: 'missions.manage' },
      { label: 'Roadmaps', href: '/roadmaps', permission: 'roadmap.manage' },
      { label: 'Milestones', href: '/milestones', permission: 'roadmap.manage' },
    ],
  },
  {
    label: 'Quiz Management',
    icon: '?',
    items: [
      { label: 'Quiz Builder', href: '/quizzes', permission: 'quizzes.manage' },
      { label: 'Categories', href: '/quizzes/categories', permission: 'quizzes.manage' },
    ],
  },
  { label: 'Content', icon: '✎', items: [{ label: 'Articles & Discoveries', href: '/articles', permission: 'content.manage' }] },
  { label: 'Users & Permissions', icon: '◈', items: [{ label: 'Users & Roles', href: '/users', permission: 'users.manage' }] },
  { label: 'Analytics', icon: '▤', items: [{ label: 'Analytics', href: '/analytics', permission: 'analytics.view' }] },
  {
    label: 'System Settings',
    icon: '⚙',
    items: [
      { label: 'Site Settings', href: '/settings', permission: 'settings.manage' },
      { label: 'Cloudflare Storage', href: '/settings/storage', permission: 'integrations.manage' },
      { label: 'Security', href: '/settings/security' },
      { label: 'Audit Logs', href: '/settings/audit-logs', permission: 'audit.view' },
      { label: 'System Health', href: '/settings/system', permission: 'analytics.view' },
    ],
  },
];

const ALL_HREFS = NAV.flatMap((g) => g.items.map((i) => i.href));
const NAV_STATE_KEY = 'hx-admin-nav-groups';

export function Sidebar() {
  const { user } = useSession();
  const pathname = usePathname();
  const search = useSearchParams();
  const [open, setOpen] = useState(false);
  const can = (p?: string) => !p || user.permissions.includes(p);
  const query = search.toString();
  const current = query ? `${pathname}?${query}` : pathname;
  const isActive = (href: string) => {
    const [path, q] = href.split('?');
    if (q) return pathname === path && query === q;
    if (pathname === path) return !ALL_HREFS.some((h) => h.startsWith(`${path}?`) && h === current);
    return path !== '/settings' && pathname.startsWith(`${path}/`);
  };


  const visible = NAV.map((g) => ({ ...g, items: g.items.filter((i) => can(i.permission)) })).filter((g) => g.items.length);

  // Groups the user opened/closed are remembered; the group holding the current page always opens.
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(NAV_STATE_KEY) ?? '{}');
      setExpanded((prev) => ({ ...saved, ...prev }));
    } catch {
      /* ignore corrupt state */
    }
    setLoaded(true);
  }, []);
  const activeGroup = visible.find((g) => g.items.length > 1 && g.items.some((i) => isActive(i.href)))?.label;
  useEffect(() => {
    if (!activeGroup) return;
    setExpanded((prev) => (prev[activeGroup] ? prev : { ...prev, [activeGroup]: true }));
  }, [activeGroup]);
  useEffect(() => {
    if (!loaded) return; // don't overwrite saved state before it has been read
    try {
      localStorage.setItem(NAV_STATE_KEY, JSON.stringify(expanded));
    } catch {
      /* storage unavailable */
    }
  }, [expanded, loaded]);
  const toggle = (label: string) => setExpanded((prev) => ({ ...prev, [label]: !(prev[label] ?? label === activeGroup) }));

  const itemClass = (active: boolean) => `block rounded-lg px-3 py-1.5 text-sm transition ${active ? 'bg-accent/10 font-medium text-fg' : 'text-muted hover:bg-elevated hover:text-fg'}`;

  const nav = (
    <nav aria-label="Control Center" className="space-y-1 px-3 py-4">
      {visible.map((g) => {
        // A group with one destination is a plain link — no dropdown needed.
        if (g.items.length === 1) {
          const item = g.items[0];
          const active = isActive(item.href);
          return (
            <Link key={g.label} href={item.href} onClick={() => setOpen(false)} aria-current={active ? 'page' : undefined} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${active ? 'bg-accent/10 font-medium text-fg' : 'text-muted hover:bg-elevated hover:text-fg'}`}>
              <span aria-hidden className="w-4 text-center text-xs">{g.icon}</span>
              {g.label === 'Overview' || g.label === 'Content' ? item.label : g.label}
            </Link>
          );
        }
        const isOpen = expanded[g.label] ?? g.label === activeGroup;
        const hasActive = g.label === activeGroup;
        const id = `nav-${g.label.toLowerCase().replace(/[^a-z]+/g, '-')}`;
        return (
          <div key={g.label}>
            <button
              type="button"
              onClick={() => toggle(g.label)}
              aria-expanded={isOpen}
              aria-controls={id}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-elevated ${hasActive ? 'text-fg' : 'text-muted hover:text-fg'}`}
            >
              <span aria-hidden className="w-4 text-center text-xs">{g.icon}</span>
              <span className="flex-1 font-medium">{g.label}</span>
              {hasActive && !isOpen && <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />}
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden className={`shrink-0 text-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
                <path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
            {isOpen && (
              <ul id={id} className="mb-1 ml-5 mt-0.5 space-y-0.5 border-l border-line/60 pl-2">
                {g.items.map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} onClick={() => setOpen(false)} aria-current={isActive(i.href) ? 'page' : undefined} className={itemClass(isActive(i.href))}>
                      {i.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="fixed left-3 top-3 z-40 rounded-lg border border-line bg-surface p-2 lg:hidden" aria-label="Open navigation">
        ☰
      </button>
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 overflow-y-auto border-r border-line/70 bg-[#0a1020] transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-16 items-center gap-2.5 border-b border-line/60 px-5">
          <span className="h-6 w-6 rounded-full bg-gradient-to-br from-sky-300 to-indigo-500 shadow-[0_0_14px_rgb(56_189_248/0.7)]" />
          <div className="leading-tight">
            <p className="text-sm font-semibold tracking-[0.16em] text-fg">HYPERXION</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted">Control Center</p>
          </div>
        </div>
        {nav}
      </aside>
    </>
  );
}
