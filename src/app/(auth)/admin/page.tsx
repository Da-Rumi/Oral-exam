'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { BookPlus, Users as UsersIcon, Upload } from 'lucide-react';
import { getAllQuestions, listUsers } from '@/lib/firebase/db';

export default function AdminDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState({
    totalQuestions: 0,
    totalUsers: 0,
    totalSubjects: 0,
  });

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [qs, us] = await Promise.all([
          getAllQuestions({ max: 20000 }),
          listUsers(),
        ]);
        const subjects = new Set<string>();
        for (const q of qs) {
          const list = q.subjects?.length ? q.subjects : [q.subject];
          for (const s of list) if (s) subjects.add(s);
        }
        setTotals({
          totalQuestions: qs.length,
          totalUsers: us.length,
          totalSubjects: subjects.size,
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const actions = [
    {
      title: 'Import Questions',
      description: 'Upload new questions in bulk using CSV format',
      icon: Upload,
      action: () => router.push('/admin/import-questions'),
    },
    {
      title: 'Add Question',
      description: 'Manually add a new question',
      icon: BookPlus,
      action: () => router.push('/admin/questions/new'),
    },
    {
      title: 'Manage Users',
      description: 'View and manage user accounts',
      icon: UsersIcon,
      action: () => router.push('/admin/users'),
    },
    {
      title: 'Manage Questions',
      description: 'Delete or manage the questions bank',
      icon: BookPlus,
      action: () => router.push('/admin/questions'),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="text-muted-foreground">
          Manage your application content and users
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {actions.map((item) => (
          <Card 
            key={item.title}
            className="cursor-pointer hover:bg-accent/10 transition-colors"
            onClick={item.action}
          >
            <CardHeader>
              <div className="flex items-center space-x-4">
                <div className="p-2 rounded-lg bg-primary/10">
                  <item.icon className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">{item.title}</CardTitle>
                  <CardDescription>{item.description}</CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest actions in the system</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start">
                <div className="h-2 w-2 mt-2 rounded-full bg-blue-500 mr-3"></div>
                <div>
                  <p className="text-sm font-medium">Questions imported</p>
                  <p className="text-xs text-muted-foreground">5 minutes ago</p>
                </div>
              </div>
              <div className="flex items-start">
                <div className="h-2 w-2 mt-2 rounded-full bg-green-500 mr-3"></div>
                <div>
                  <p className="text-sm font-medium">New user registered</p>
                  <p className="text-xs text-muted-foreground">2 hours ago</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Stats</CardTitle>
            <CardDescription>Overview of your application</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between">
                <p className="text-sm font-medium">Total Questions</p>
                <p className="text-sm">{loading ? '—' : totals.totalQuestions}</p>
              </div>
              <div className="flex justify-between">
                <p className="text-sm font-medium">Users</p>
                <p className="text-sm">{loading ? '—' : totals.totalUsers}</p>
              </div>
              <div className="flex justify-between">
                <p className="text-sm font-medium">Subjects</p>
                <p className="text-sm">{loading ? '—' : totals.totalSubjects}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
