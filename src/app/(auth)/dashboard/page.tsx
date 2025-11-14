'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { BookOpen, Clock, TrendingUp, Bookmark, RotateCcw } from 'lucide-react';
import { getQuestions, getUserProgress, resetUserProgress } from '@/lib/firebase/db';
import { useToast } from '@/components/ui/use-toast';
import { useRouter } from 'next/navigation';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardPage() {
  const { user, userData } = useAuth();
  const { toast } = useToast();
  const [stats, setStats] = useState({
    totalQuestions: 0,
    questionsStudied: 0,
    progress: 0,
    recentActivity: [] as string[],
  });
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Exam countdown (fixed date: Jan 17, 2026)
  const [currentTime, setCurrentTime] = useState(new Date());
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    totalHours: 0,
    studyHoursAt7PerDay: 0
  });

  // Update countdown every second
  useEffect(() => {
    const calculateTimeLeft = () => {
      const target = new Date('2026-01-17T00:00:00');
      const now = new Date();
      const diffMs = target.getTime() - now.getTime();
      
      if (diffMs <= 0) {
        return {
          days: 0,
          hours: 0,
          minutes: 0,
          seconds: 0,
          totalHours: 0,
          studyHoursAt7PerDay: 0
        };
      }

      const daysLeft = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const hoursLeft = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutesLeft = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const secondsLeft = Math.floor((diffMs % (1000 * 60)) / 1000);
      
      return {
        days: daysLeft,
        hours: hoursLeft,
        minutes: minutesLeft,
        seconds: secondsLeft,
        totalHours: Math.ceil(diffMs / (1000 * 60 * 60)),
        studyHoursAt7PerDay: daysLeft * 7
      };
    };

    // Update immediately
    setTimeLeft(calculateTimeLeft());
    
    // Then update every second
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  const examCountdown = useMemo(() => ({
    daysLeft: timeLeft.days,
    hoursLeft: timeLeft.hours,
    minutesLeft: timeLeft.minutes,
    secondsLeft: timeLeft.seconds,
    totalHours: timeLeft.totalHours,
    studyHoursAt7PerDay: timeLeft.studyHoursAt7PerDay
  }), [timeLeft]);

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

  const handleResetProgress = async () => {
    if (!user) return;
    if (!confirm('Are you sure you want to reset your progress? This will mark all questions as unstudied.')) return;
    
    try {
      await resetUserProgress(user.uid);
      // Refresh the stats
      await fetchDashboardData();
      
      toast({
        title: 'Progress Reset',
        description: 'Your study progress has been reset successfully.',
      });
    } catch (error) {
      console.error('Error resetting progress:', error);
      toast({
        title: 'Error',
        description: 'Failed to reset progress. Please try again.',
        variant: 'destructive',
      });
    }
  };

  useEffect(() => {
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 p-4 text-center">
              <div className="text-sm font-medium text-blue-700">Days</div>
              <div className="mt-1 text-3xl font-bold text-blue-900">
                {String(examCountdown.daysLeft).padStart(2, '0')}
              </div>
              <div className="mt-1 text-xs text-blue-600">
                {examCountdown.daysLeft === 1 ? 'Day' : 'Days'}
              </div>
            </div>
            <div className="rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 p-4 text-center">
              <div className="text-sm font-medium text-blue-700">Hours</div>
              <div className="mt-1 text-3xl font-bold text-blue-900">
                {String(examCountdown.hoursLeft).padStart(2, '0')}
              </div>
              <div className="mt-1 text-xs text-blue-600">
                {examCountdown.hoursLeft === 1 ? 'Hour' : 'Hours'}
              </div>
            </div>
            <div className="rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 p-4 text-center">
              <div className="text-sm font-medium text-blue-700">Minutes</div>
              <div className="mt-1 text-3xl font-bold text-blue-900">
                {String(examCountdown.minutesLeft).padStart(2, '0')}
              </div>
              <div className="mt-1 text-xs text-blue-600">
                {examCountdown.minutesLeft === 1 ? 'Minute' : 'Minutes'}
              </div>
            </div>
            <div className="rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 p-4 text-center">
              <div className="text-sm font-medium text-blue-700">Seconds</div>
              <div className="mt-1 text-3xl font-bold text-blue-900">
                {String(examCountdown.secondsLeft).padStart(2, '0')}
              </div>
              <div className="mt-1 text-xs text-blue-600">
                {examCountdown.secondsLeft === 1 ? 'Second' : 'Seconds'}
              </div>
            </div>
          </div>
          
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-gradient-to-br from-green-50 to-green-100 p-4">
              <div className="text-sm font-medium text-green-700">Total Hours Remaining</div>
              <div className="mt-1 text-2xl font-bold text-green-900">
                {examCountdown.totalHours.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-green-600">
                (24 hours × {examCountdown.daysLeft} days)
              </div>
            </div>
            <div className="rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 p-4">
              <div className="text-sm font-medium text-purple-700">Study Hours Available</div>
              <div className="mt-1 text-2xl font-bold text-purple-900">
                {examCountdown.studyHoursAt7PerDay.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-purple-600">
                (7 hours per day for {examCountdown.daysLeft} days)
              </div>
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

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Your recent study sessions and progress</CardDescription>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleResetProgress}
              className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 h-8"
            >
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              Reset Progress
            </Button>
          </div>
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
    </div>
  );
}
