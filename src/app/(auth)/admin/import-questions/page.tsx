'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { importQuestionsFromCSV } from '@/lib/firebase/db';

export default function ImportQuestionsPage() {
  const [csvData, setCsvData] = useState('');
  const [loading, setLoading] = useState(false);
  const [inserted, setInserted] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { toast } = useToast();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!csvData.trim()) {
      toast({
        title: 'Error',
        description: 'Please paste the questions in the text area',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      setInserted(null);
      const count = await importQuestionsFromCSV(csvData);
      toast({
        title: 'Success',
        description: `Successfully imported ${count} questions`,
      });
      setInserted(count);
      setCsvData('');
      router.push('/dashboard');
    } catch (error: unknown) {
      console.error('Error importing questions:', error);
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
      toast({
        title: 'Error',
        description: `Failed to import questions: ${errorMessage}`,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFile = async (file?: File) => {
    if (!file) return;
    try {
      setLoading(true);
      const text = await file.text();
      setCsvData(text);
      const count = await importQuestionsFromCSV(text);
      setInserted(count);
      toast({ title: 'Success', description: `Imported ${count} questions from file` });
    } catch (error: any) {
      toast({ title: 'Error', description: error?.message || 'Failed to import file', variant: 'destructive' });
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Import Questions</h1>
        <p className="text-muted-foreground">
          Paste your questions in the format: Question; Teacher; Subject
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Import Questions</CardTitle>
          <CardDescription>
            Paste your questions in the format: Question; Teacher; Subject
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Upload from file (txt/csv)</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.csv"
                onChange={(e) => handleFile(e.target.files?.[0] || undefined)}
                disabled={loading}
              />
              <p className="text-xs text-muted-foreground">File upload avoids clipboard limits and handles very large lists.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="questions">Questions (CSV format)</Label>
              <Textarea
                id="questions"
                value={csvData}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setCsvData(e.target.value)}
                placeholder={
                  'Rectum arterial supply and last branches of inferior mesenteric artery; Anonymous; Anatomy\n' +
                  'Epithelium of esophagus & stomach; Anonymous; Histology\n' +
                  'Development of GIT; Anonymous; Embryology'
                }
                className="min-h-[300px] font-mono text-sm"
                disabled={loading}
              />
              <p className="text-sm text-muted-foreground">
                Format: Question; Teacher; Subject (one per line)
              </p>
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading || !csvData.trim()}>
                {loading ? 'Importing...' : 'Import Questions'}
              </Button>
            </div>
            {inserted !== null && (
              <p className="text-sm text-muted-foreground">Inserted: {inserted}</p>
            )}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Example Format</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md bg-muted p-4">
            <pre className="text-sm">
              <code>
                {`Rectum arterial supply and last branches of inferior mesenteric artery; Anonymous; Anatomy
Epithelium of esophagus & stomach; Anonymous; Histology
Development of GIT; Anonymous; Embryology
Gastric emptying stimulator and inhibitors; Anonymous; Physiology`}
              </code>
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
