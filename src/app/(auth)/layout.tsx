'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';
import { Navigation } from '@/components/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* Sidebar (hidden on small screens) */}
      <div className="hidden md:flex">
        <Navigation />
      </div>
      {/* Main */}
      <main className="flex-1 overflow-y-auto focus:outline-none">
        {/* Mobile Top Bar */}
        <div className="md:hidden sticky top-0 z-10 bg-white/90 dark:bg-gray-900/90 backdrop-blur border-b border-gray-200 dark:border-gray-800">
          <div className="px-4 py-3 flex items-center justify-between">
            <Link href="/" className="font-semibold">MedFlash</Link>
            <div className="flex gap-2">
              <Link href="/dashboard"><Button size="sm" variant="outline">Dashboard</Button></Link>
              <Link href="/study"><Button size="sm" variant="outline">Study</Button></Link>
              <Link href="/settings"><Button size="sm" variant="outline">Settings</Button></Link>
            </div>
          </div>
        </div>
        <div className="py-4 md:py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
