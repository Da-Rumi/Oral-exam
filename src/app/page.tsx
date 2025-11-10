'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { BookOpen, LogIn } from 'lucide-react';

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-blue-50 to-white dark:from-gray-900 dark:to-black">
      <main className="container mx-auto flex flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-12">
          <h1 className="mb-6 text-4xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-5xl md:text-6xl">
            Medical Flashcards
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-gray-600 dark:text-gray-300">
            Prepare for your medical exams with interactive flashcards. Study smarter, not harder.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row">
          {!user ? (
            <>
              <Button 
                size="lg" 
                className="gap-2 bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700"
                onClick={() => router.push('/login')}
              >
                <LogIn className="h-5 w-5" />
                Log in
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                className="gap-2"
                onClick={() => router.push('/signup')}
              >
                Create account
              </Button>
            </>
          ) : (
            <>
              <Button size="lg" className="gap-2" onClick={() => router.push('/dashboard')}>
                Go to Dashboard
              </Button>
              <Button variant="outline" size="lg" className="gap-2" onClick={() => router.push('/study')}>
                <BookOpen className="h-5 w-5" />
                Start Studying
              </Button>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
