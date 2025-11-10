'use client';

import { useEffect, useMemo, useState } from 'react';
import { getQuestions, getAllQuestions, updateUserProgress, type Question, getSavedQuestions, saveQuestion, unsaveQuestion, listSavedIds } from '@/lib/firebase/db';
import { normalizeTeacher } from '@/lib/normalize';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';

type Mode = 'all' | 'teacher' | 'subject' | 'saved';

export default function StudyPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState<Mode>('all');
  const [selectedTeacher, setSelectedTeacher] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [savedIds, setSavedIds] = useState<string[]>([]);

  // Load initial questions (we'll re-query when filters change)
  const load = async (opts?: { teacher?: string; subject?: string }) => {
    setLoading(true);
    try {
      if (mode === 'saved' && user) {
        const saved = await getSavedQuestions(user.uid);
        setQuestions(saved);
        setSavedIds(saved.map(q => q.id!).filter(Boolean as any));
      } else {
        // Always pull broadly, then refine client-side for teacher/subject
        const all = await getAllQuestions({
          // don't pass teacher/subject here to avoid Firestore composite index requirements
          max: 20000,
        });
        if (opts?.teacher) {
          const norm = normalizeTeacher(opts.teacher);
          setQuestions(all.filter(q => normalizeTeacher(q.teacher) === norm));
        } else if (opts?.subject) {
          const subj = opts.subject;
          setQuestions(all.filter(q => (q.subjects?.length ? q.subjects : [q.subject]).includes(subj)));
        } else {
          setQuestions(all);
        }
        if (user) {
          try { setSavedIds(await listSavedIds(user.uid)); } catch {}
        }
      }
      setIndex(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Derive unique teachers/subjects from current dataset (good enough for demo/testing)
  const teachers = useMemo(() => {
    const set = new Set<string>();
    for (const q of questions) {
      const t = q.teacher ? normalizeTeacher(q.teacher) : '';
      if (t) set.add(t);
    }
    return Array.from(set).sort();
  }, [questions]);
  const subjects = useMemo(() => {
    const set = new Set<string>();
    for (const q of questions) {
      const list = q.subjects?.length ? q.subjects : [q.subject];
      for (const s of list) if (s) set.add(s);
    }
    return Array.from(set).sort();
  }, [questions]);

  const current = questions[index];

  const markStudied = async () => {
    if (!user || !current?.id) return;
    await updateUserProgress(user.uid, current.id);
    next();
  };

  const next = () => setIndex((i) => (i + 1 < questions.length ? i + 1 : i));
  const prev = () => setIndex((i) => (i - 1 >= 0 ? i - 1 : i));

  const isSaved = current?.id ? savedIds.includes(current.id) : false;
  const toggleSaved = async () => {
    if (!user || !current?.id) return;
    if (savedIds.includes(current.id)) {
      await unsaveQuestion(user.uid, current.id);
      setSavedIds((ids) => ids.filter((id) => id !== current.id));
    } else {
      await saveQuestion(user.uid, current.id);
      setSavedIds((ids) => [...ids, current.id!]);
    }
  };

  // Handlers for mode changes
  const chooseMode = (m: Mode) => {
    setMode(m);
    setSelectedTeacher('');
    setSelectedSubject('');
    load();
  };

  const chooseTeacher = async (t: string) => {
    const norm = normalizeTeacher(t);
    setSelectedTeacher(norm);
    setSelectedSubject('');
    await load({ teacher: norm });
  };

  const chooseSubject = async (s: string) => {
    setSelectedSubject(s);
    setSelectedTeacher('');
    await load({ subject: s });
  };

  const clearTeacher = async () => {
    setSelectedTeacher('');
    await load({});
  };

  const clearSubject = async () => {
    setSelectedSubject('');
    await load({});
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Study</h1>
        <div className="flex gap-2">
          <Button variant={mode === 'all' ? 'default' : 'outline'} onClick={() => chooseMode('all')}>All</Button>
          <Button variant={mode === 'teacher' ? 'default' : 'outline'} onClick={() => chooseMode('teacher')}>By Teacher</Button>
          <Button variant={mode === 'subject' ? 'default' : 'outline'} onClick={() => chooseMode('subject')}>By Subject</Button>
          <Button variant={mode === 'saved' ? 'default' : 'outline'} onClick={() => chooseMode('saved')}>Saved</Button>
        </div>
      </div>

      {mode === 'teacher' && (
        <div className="flex flex-wrap gap-2">
          {teachers.length === 0 && <p className="text-sm text-muted-foreground">No teachers found.</p>}
          {teachers.map((t) => (
            <Button key={t} variant={selectedTeacher === t ? 'default' : 'outline'} onClick={() => chooseTeacher(t)}>
              {t}
            </Button>
          ))}
        </div>
      )}

      {mode === 'teacher' && selectedTeacher && (
        <div className="flex items-center gap-3">
          <p className="text-sm text-muted-foreground">{questions.length} questions for {selectedTeacher}</p>
          <Button size="sm" variant="outline" onClick={clearTeacher}>Back to teachers</Button>
        </div>
      )}

      {mode === 'subject' && (
        <div className="flex flex-wrap gap-2">
          {subjects.length === 0 && <p className="text-sm text-muted-foreground">No subjects found.</p>}
          {subjects.map((s) => (
            <Button key={s} variant={selectedSubject === s ? 'default' : 'outline'} onClick={() => chooseSubject(s)}>
              {s}
            </Button>
          ))}
        </div>
      )}

      {mode === 'subject' && selectedSubject && (
        <div className="flex items-center gap-3">
          <p className="text-sm text-muted-foreground">{questions.length} questions for {selectedSubject}</p>
          <Button size="sm" variant="outline" onClick={clearSubject}>Back to subjects</Button>
        </div>
      )}

      {questions.length === 0 ? (
        <p className="text-muted-foreground">No questions available yet.</p>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200 px-2 py-0.5 text-xs">
                {current.subject}
              </span>
              <span className="inline-flex items-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200 px-2 py-0.5 text-xs">
                {current.teacher}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-6 text-lg">{current.question}</p>
            <div className="flex gap-2 flex-wrap">
              <Button variant="outline" onClick={prev} disabled={index === 0}>
                Previous
              </Button>
              <Button onClick={markStudied}>Mark as studied</Button>
              <Button variant="outline" onClick={next} disabled={index === questions.length - 1}>
                Next
              </Button>
              <Button variant={isSaved ? 'default' : 'outline'} onClick={toggleSaved}>
                {isSaved ? 'Unsave' : 'Save'}
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              {index + 1} / {questions.length}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
