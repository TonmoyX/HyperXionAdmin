'use client';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { Badge, Card, LoadingRows, PageHeader, Table, Td } from '@/components/ui';

interface User {
  id: string;
  email: string;
  displayName: string;
  status: string;
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  roles: { id: string; name: string }[];
}
interface Role {
  id: string;
  name: string;
  description: string | null;
  userCount: number;
  permissions: string[];
}

/** v1.0: one seeded Super Admin; roles/permissions are retained for future team access. */
export default function UsersPage() {
  const users = useQuery({ queryKey: ['users'], queryFn: () => api.list<User>('/admin/users?limit=100') });
  const roles = useQuery({ queryKey: ['roles'], queryFn: () => api.get<Role[]>('/admin/roles') });
  const perms = useQuery({ queryKey: ['permissions'], queryFn: () => api.get<{ permissionKey: string; description: string | null }[]>('/admin/permissions') });
  return (
    <>
      <PageHeader title="Users & permissions" description="Administrator accounts are created with the secure bootstrap command — there is no public registration. Permissions are enforced on the server." />
      <div className="space-y-6">
        <Card title="Administrators">
          {users.isLoading ? <LoadingRows rows={2} /> : (
            <Table head={['User', 'Roles', 'MFA', 'Status', 'Last sign-in', 'Created']}>
              {users.data?.items.map((u) => (
                <tr key={u.id}>
                  <Td><p className="font-medium text-fg">{u.displayName}</p><p className="text-xs text-muted">{u.email}</p></Td>
                  <Td>{u.roles.map((r) => <Badge key={r.id} tone="indigo">{r.name}</Badge>)}</Td>
                  <Td>{u.mfaEnabled ? <Badge tone="success">Enabled</Badge> : <Badge tone="warning">Off</Badge>}</Td>
                  <Td><Badge tone={u.status === 'active' ? 'success' : 'danger'}>{u.status}</Badge></Td>
                  <Td className="text-muted">{fmtDate(u.lastLoginAt, true)}</Td>
                  <Td className="text-muted">{fmtDate(u.createdAt)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
        <div className="grid gap-6 xl:grid-cols-2">
          <Card title="Roles">
            {roles.data?.map((r) => (
              <div key={r.id} className="mb-4 last:mb-0">
                <p className="font-medium text-fg">{r.name} <span className="text-xs text-muted">· {r.userCount} user(s)</span></p>
                {r.description && <p className="text-xs text-muted">{r.description}</p>}
                <div className="mt-2 flex flex-wrap gap-1.5">{r.permissions.map((p) => <Badge key={p}>{p}</Badge>)}</div>
              </div>
            ))}
          </Card>
          <Card title="Permission catalogue">
            <ul className="divide-y divide-line/50 text-sm">
              {perms.data?.map((p) => (
                <li key={p.permissionKey} className="flex justify-between gap-4 py-2">
                  <code className="text-accent">{p.permissionKey}</code>
                  <span className="text-right text-muted">{p.description}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
