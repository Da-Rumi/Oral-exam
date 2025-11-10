'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { deleteAllQuestions } from '@/lib/firebase/db';

export default function AdminQuestionsPage() {
  const { toast } = useToast();
  const [deleting, setDeleting] = useState(false);
  const [result, setResult] = useState<string>('');
  const router = useRouter();

  const onDeleteAll = async () => {
    if (!confirm('This will permanently delete ALL questions. Are you sure?')) return;
    setDeleting(true);
    setResult('');
    try {
      const count = await deleteAllQuestions();
      setResult(`Deleted ${count} questions.`);
      toast({ title: 'Success', description: `Deleted ${count} questions.` });
    } catch (e: any) {
      const msg = e?.message || 'Failed to delete questions';
      setResult(`Error: ${msg}`);
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Manage Questions</h1>
        <Button variant="outline" onClick={() => router.back()}>Back</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danger Zone</CardTitle>
          <CardDescription>Delete the entire questions bank. This cannot be undone.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Button variant="destructive" onClick={onDeleteAll} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete ALL Questions'}
          </Button>
          {result && <p className="text-sm text-muted-foreground">{result}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
