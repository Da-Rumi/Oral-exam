'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';

export default function SeedPage() {
  const [status, setStatus] = useState<string>('');

  const seed = async () => {
    setStatus('Seeding...');
    try {
      const res = await fetch('/api/seed-questions', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed');
      setStatus(`Inserted ${data.inserted} questions`);
    } catch (e: any) {
      setStatus(`Error: ${e.message || 'unknown'}`);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Seed Questions</h1>
      <p className="text-sm text-muted-foreground">Click to insert the provided sample questions into Firestore.</p>
      <Button onClick={seed}>Seed Now</Button>
      {status && <p className="text-sm">{status}</p>}
    </div>
  );
}
