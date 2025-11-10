'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookOpen, Clock, TrendingUp, Bookmark } from 'lucide-react';
import { getQuestions, getUserProgress } from '@/lib/firebase/db';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardPage() {
  const { user, userData } = useAuth();
  const [stats, setStats] = useState({
    totalQuestions: 0,
    questionsStudied: 0,
    progress: 0,
    recentActivity: [] as string[],
  });
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Exam countdown (fixed date: Jan 17, 2026)
  const examCountdown = useMemo(() => {
    const target = new Date('2026-01-17T00:00:00');
    const now = new Date();
    const diffMs = target.getTime() - now.getTime();
    const daysLeft = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    const totalHours = daysLeft * 24;
    const studyHoursAt7PerDay = daysLeft * 7;
    return { daysLeft, totalHours, studyHoursAt7PerDay };
  }, []);

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user) return;

      try {
        setLoading(true);
        
        // Fetch total questions
        const questions = await getQuestions();
        const totalQuestions = questions.questions.length;
        
        // Fetch user progress
        const progress = await getUserProgress(user.uid);
        const questionsStudied = progress?.questionsStudied?.length || 0;
        
        // Calculate progress percentage
        const progressPercent = totalQuestions > 0 
          ? Math.round((questionsStudied / totalQuestions) * 100) 
          : 0;

        setStats({
          totalQuestions,
          questionsStudied,
          progress: progressPercent,
          recentActivity: [
            `You've studied ${questionsStudied} questions`,
            totalQuestions > 0 
              ? `You've completed ${progressPercent}% of the question bank`
              : 'No questions available yet',
            'Last studied: ' + new Date().toLocaleDateString(),
          ],
        });
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-6 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-4 w-32 mt-2" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {userData?.displayName || 'Student'}! Here's your study overview.
          </p>
        </div>
        <Button onClick={() => router.push('/study')}>
          <BookOpen className="mr-2 h-4 w-4" /> Start Studying
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Oral Examination Countdown</CardTitle>
          <CardDescription>Exam Date: January 17, 2026</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-md border p-4">
              <div className="text-sm text-muted-foreground">📅 Days left</div>
              <div className="text-2xl font-bold">{examCountdown.daysLeft}</div>
            </div>
            <div className="rounded-md border p-4">
              <div className="text-sm text-muted-foreground">🕒 Total hours remaining (24×days)</div>
              <div className="text-2xl font-bold">{examCountdown.totalHours.toLocaleString()}</div>
            </div>
            <div className="rounded-md border p-4">
              <div className="text-sm text-muted-foreground">📚 Study hours available (7h/day)</div>
              <div className="text-2xl font-bold">{examCountdown.studyHoursAt7PerDay.toLocaleString()}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Questions
            </CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalQuestions}</div>
            <p className="text-xs text-muted-foreground">
              Questions in the bank
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Questions Studied
            </CardTitle>
            <Bookmark className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.questionsStudied}</div>
            <p className="text-xs text-muted-foreground">
              Out of {stats.totalQuestions}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Progress</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.progress}%</div>
            <p className="text-xs text-muted-foreground">
              Of all questions studied
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Study Streak</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0 days</div>
            <p className="text-xs text-muted-foreground">
              Keep it up!
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Your recent study sessions and progress
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center">
                  <div className="h-2 w-2 rounded-full bg-blue-500 mr-2"></div>
                  <p className="text-sm">{activity}</p>
                </div>
              ))}
              {stats.recentActivity.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No recent activity to show. Start studying to see your progress!
                </p>
              )}
            </div>
          </CardContent>
        </Card>
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Jump back into your studies
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => router.push('/study')}
            >
              <BookOpen className="mr-2 h-4 w-4" />
              Continue Studying
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => router.push('/study?filter=unstudied')}
            >
              <BookOpen className="mr-2 h-4 w-4" />
              Study Unanswered
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start"
              onClick={() => router.push('/study?filter=difficult')}
            >
              <BookOpen className="mr-2 h-4 w-4" />
              Review Difficult
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
