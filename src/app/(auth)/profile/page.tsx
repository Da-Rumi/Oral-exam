'use client';

import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

export default function ProfilePage() {
  const { user, userData } = useAuth();
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
        <Button variant="outline" onClick={() => router.push('/dashboard')}>Back to Dashboard</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="text-sm text-muted-foreground">UID</div>
          <div className="text-base break-all">{user?.uid}</div>
          <div className="text-sm text-muted-foreground mt-4">Email</div>
          <div className="text-base">{user?.email}</div>
          <div className="text-sm text-muted-foreground mt-4">Display name</div>
          <div className="text-base">{userData?.displayName || '—'}</div>
          <div className="text-sm text-muted-foreground mt-4">Role</div>
          <div className="text-base capitalize">{userData?.role || 'student'}</div>
        </CardContent>
      </Card>
    </div>
  );
}
