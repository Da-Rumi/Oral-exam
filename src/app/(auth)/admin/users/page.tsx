'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { listUsers, setUserRole, getUserProgress, type UserRecord, type UserRole } from '@/lib/firebase/db';
import { useToast } from '@/components/ui/use-toast';

export default function AdminUsersPage() {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [progressByUser, setProgressByUser] = useState<Record<string, { count: number; last: Date | null }>>({});
  const { toast } = useToast();
  const router = useRouter();

  const load = async () => {
    setLoading(true);
    try {
      const list = await listUsers();
      setUsers(list);
      // Fetch progress for each user in parallel
      const entries = await Promise.all(
        list.map(async (u) => {
          try {
            const p = await getUserProgress(u.uid);
            return [u.uid, { count: p?.questionsStudied?.length || 0, last: p?.lastStudiedAt ? new Date(p.lastStudiedAt) : null }] as const;
          } catch {
            return [u.uid, { count: 0, last: null }] as const;
          }
        })
      );
      const map: Record<string, { count: number; last: Date | null }> = {};
      for (const [uid, pr] of entries) map[uid] = pr;
      setProgressByUser(map);
    } catch (e: any) {
      toast({ title: 'Error', description: e?.message || 'Failed to load users', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const changeRole = async (uid: string, role: UserRole) => {
    try {
      await setUserRole(uid, role);
      toast({ title: 'Success', description: `Role updated to ${role}` });
      await load();
    } catch (e: any) {
      toast({ title: 'Error', description: e?.message || 'Failed to update role', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Manage Users</h1>
        <Button variant="outline" onClick={() => router.back()}>Back</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          ) : users.length === 0 ? (
            <p className="text-muted-foreground">No users found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="py-2">UID</th>
                    <th className="py-2">Email</th>
                    <th className="py-2">Name</th>
                    <th className="py-2">Studied</th>
                    <th className="py-2">Last Studied</th>
                    <th className="py-2">Role</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.uid} className="border-b">
                      <td className="py-2 pr-4 max-w-[280px] truncate" title={u.uid}>{u.uid}</td>
                      <td className="py-2 pr-4">{u.email || '—'}</td>
                      <td className="py-2 pr-4">{u.displayName || '—'}</td>
                      <td className="py-2 pr-4">{progressByUser[u.uid]?.count ?? '—'}</td>
                      <td className="py-2 pr-4">{progressByUser[u.uid]?.last ? new Date(progressByUser[u.uid]!.last!).toLocaleString() : '—'}</td>
                      <td className="py-2 pr-4 capitalize">{u.role}</td>
                      <td className="py-2 pr-4 flex gap-2">
                        <Button size="sm" variant={u.role === 'student' ? 'default' : 'outline'} onClick={() => changeRole(u.uid, 'student')}>Student</Button>
                        <Button size="sm" variant={u.role === 'admin' ? 'default' : 'outline'} onClick={() => changeRole(u.uid, 'admin')}>Admin</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
