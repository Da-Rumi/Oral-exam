'use client';

import { useEffect, useMemo, useState } from 'react';
import { getAllQuestions, updateUserProgress, type Question, getSavedQuestions, saveQuestion, unsaveQuestion, listSavedIds, getUserProgress, resetUserProgress } from '@/lib/firebase/db';
import { useToast } from '@/components/ui/use-toast';
import { normalizeTeacher } from '@/lib/normalize';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';

type Mode = 'all' | 'teacher' | 'subject' | 'saved';

export default function StudyPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [studiedQuestions, setStudiedQuestions] = useState<string[]>([]);
  const [showStudied, setShowStudied] = useState(false);
  const [mode, setMode] = useState<Mode>('all');
  const [selectedTeacher, setSelectedTeacher] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [savedIds, setSavedIds] = useState<string[]>([]);

  // Load user's progress to get studied questions
  const loadUserProgress = async () => {
    if (!user) return [];
    try {
      const progress = await getUserProgress(user.uid);
      return progress?.questionsStudied || [];
    } catch (error) {
      console.error('Error loading user progress:', error);
      return [];
    }
  };

  // Reset user's progress
  const handleResetProgress = async () => {
    if (!user) return;
    if (!confirm('Are you sure you want to reset your progress? This will mark all questions as unstudied.')) return;
    
    try {
      await resetUserProgress(user.uid);
      setStudiedQuestions([]);
      toast({
        title: 'Progress Reset',
        description: 'Your study progress has been reset successfully.',
      });
      // Reload questions to show all
      load();
    } catch (error) {
      console.error('Error resetting progress:', error);
      toast({
        title: 'Error',
        description: 'Failed to reset progress. Please try again.',
        variant: 'destructive',
      });
    }
  };

  // Toggle showing/hiding studied questions
  const toggleShowStudied = () => {
    setShowStudied(!showStudied);
  };

  // Load initial questions (we'll re-query when filters change)
  const load = async (opts?: { teacher?: string; subject?: string }) => {
    setLoading(true);
    try {
      // Get user's studied questions
      const studied = await loadUserProgress();
      setStudiedQuestions(studied);

      if (mode === 'saved') {
        if (!user) {
          // In saved mode but user not ready yet; show empty instead of falling back to all
          setQuestions([]);
          setSavedIds([]);
        } else {
          const saved = await getSavedQuestions(user.uid);
          // Filter out studied questions unless showStudied is true
          const filtered = showStudied 
            ? saved 
            : saved.filter(q => q.id && !studied.includes(q.id));
          setQuestions(filtered);
          setSavedIds(saved.map(q => q.id!).filter(Boolean));
        }
      } else {
        // Always pull broadly, then refine client-side for teacher/subject
        const all = await getAllQuestions({
          // don't pass teacher/subject here to avoid Firestore composite index requirements
          max: 20000,
          excludeStudied: showStudied ? [] : studied
        });
        
        let filtered = [...all];
        if (opts?.teacher) {
          const norm = normalizeTeacher(opts.teacher);
          filtered = filtered.filter(q => normalizeTeacher(q.teacher) === norm);
        } else if (opts?.subject) {
          const subj = opts.subject;
          filtered = filtered.filter(q => (q.subjects?.length ? q.subjects : [q.subject]).includes(subj));
        }
        
        setQuestions(filtered);
        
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

  // When in saved mode, wait for user to be available and then load saved
  useEffect(() => {
    if (mode === 'saved' && user) {
      load();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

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
    
    try {
      // Update progress in the database
      await updateUserProgress(user.uid, current.id);
      
      // Update local state to reflect the change
      setStudiedQuestions(prev => [...prev, current.id!]);
      
      // Remove the current question from all relevant question sets
      setQuestions(prevQuestions => {
        const updatedQuestions = prevQuestions.filter(q => q.id !== current.id);
        
        // If we're in a teacher-specific view, we need to ensure the question is also removed
        // from the main questions list when switching back to 'all' view
        if (selectedTeacher || selectedSubject || mode === 'saved') {
          // The question will be filtered out when the view changes
          // because we're tracking studied questions in the state
          return updatedQuestions;
        }
        
        return updatedQuestions;
      });
      
      // Update the index if needed
      if (questions.length > 1) {
        // If we're at the end of the list, go to the previous question
        if (index >= questions.length - 1) {
          setIndex(prevIndex => Math.max(0, prevIndex - 1));
        }
        // Otherwise, stay on the current index (which will show the next question due to the filter)
      } else {
        // If this was the last question, reset to the first question
        // by reloading the questions for the current view
        load({ 
          teacher: selectedTeacher, 
          subject: selectedSubject 
        });
      }
      
      // Show toast notification
      toast({
        title: 'Marked as Studied',
        description: 'This question has been marked as studied and will be hidden from your study set.',
      });
      
    } catch (error) {
      console.error('Error updating progress:', error);
      toast({
        title: 'Error',
        description: 'Failed to mark question as studied. Please try again.',
        variant: 'destructive',
      });
    }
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
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-2xl font-semibold">Study</h1>
          <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
            <Button 
              variant={mode === 'all' ? 'default' : 'outline'} 
              onClick={() => chooseMode('all')}
              className="text-xs sm:text-sm"
            >
              All
            </Button>
            <Button 
              variant={mode === 'teacher' ? 'default' : 'outline'} 
              onClick={() => chooseMode('teacher')}
              className="text-xs sm:text-sm"
            >
              By Teacher
            </Button>
            <Button 
              variant={mode === 'subject' ? 'default' : 'outline'} 
              onClick={() => chooseMode('subject')}
              className="text-xs sm:text-sm"
            >
              By Subject
            </Button>
            <Button 
              variant={mode === 'saved' ? 'default' : 'outline'} 
              onClick={() => chooseMode('saved')}
              className="text-xs sm:text-sm"
            >
              Saved
            </Button>
          </div>
        </div>
        
        {questions.length > 0 && (
          <div className="text-sm text-muted-foreground">
            Question {index + 1} of {questions.length}
          </div>
        )}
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

      {mode === 'saved' ? (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Your Saved Questions</h2>
          {questions.length === 0 ? (
            <p className="text-muted-foreground">You haven't saved any questions yet.</p>
          ) : (
            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
              {questions.map((q, idx) => (
                <Card key={q.id} className="relative">
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200 px-2 py-0.5 text-xs">
                        {q.subject}
                      </span>
                      <span className="inline-flex items-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200 px-2 py-0.5 text-xs">
                        {q.teacher}
                      </span>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="ml-auto"
                        onClick={async () => {
                          if (user && q.id) {
                            await unsaveQuestion(user.uid, q.id);
                            setQuestions(prev => prev.filter(question => question.id !== q.id));
                            setSavedIds(prev => prev.filter(id => id !== q.id));
                          }
                        }}
                      >
                        Remove
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-lg">{q.question}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : questions.length === 0 ? (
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
