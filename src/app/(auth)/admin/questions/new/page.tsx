'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { addQuestion } from '@/lib/firebase/db';

export default function AdminAddQuestionPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [question, setQuestion] = useState('');
  const [teacher, setTeacher] = useState('');
  const [subject, setSubject] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) {
      toast({ title: 'Error', description: 'Question is required', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      await addQuestion({
        question: question.trim(),
        teacher: teacher.trim() || 'Anonymous',
        subject: subject.trim() || 'General',
      });
      setQuestion('');
      setTeacher('');
      setSubject('');
      toast({ title: 'Success', description: 'Question added' });
    } catch (e: any) {
      toast({ title: 'Error', description: e?.message || 'Failed to add question', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Add Question</h1>
        <Button variant="outline" onClick={() => router.back()}>Back</Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Manual Entry</CardTitle>
          <CardDescription>Enter a single question (Question; Teacher; Subject)</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="question">Question</Label>
              <Input id="question" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Oral question" />
            </div>
            <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="teacher">Teacher</Label>
                <Input id="teacher" value={teacher} onChange={(e) => setTeacher(e.target.value)} placeholder="Anonymous" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Anatomy" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Add Question'}</Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
