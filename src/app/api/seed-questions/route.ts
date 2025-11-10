import { NextResponse } from 'next/server';
import { collection, doc, writeBatch } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

const QUESTIONS: Array<{ question: string; teacher: string; subject: string }> = [
  { question: 'Rectum arterial supply and last branches of inferior mesenteric artery', teacher: 'Anonymous', subject: 'Anatomy' },
  { question: 'Epithelium of esophagus & stomach', teacher: 'Anonymous', subject: 'Histology' },
  { question: 'Development of GIT', teacher: 'Anonymous', subject: 'Embryology' },
  { question: 'Gastric emptying stimulator and inhibitors', teacher: 'Anonymous', subject: 'Physiology' },
  { question: 'Acid secretion', teacher: 'Anonymous', subject: 'Physiology' },
  { question: 'All digestion absorption and energy production Cho protein and lipid', teacher: 'Anonymous', subject: 'Biochemistry' },
  { question: 'Inflammatory bowel disease', teacher: 'Anonymous', subject: 'Pathology' },
  { question: 'H pylori complications', teacher: 'Anonymous', subject: 'Pathology' },
  { question: 'Treatments of PUD', teacher: 'Anonymous', subject: 'Pharmacology' },
  { question: 'PPI types', teacher: 'Anonymous', subject: 'Pharmacology' },
  { question: 'Anti histamine', teacher: 'Anonymous', subject: 'Pharmacology' },
  { question: 'E coli (detail)', teacher: 'Anonymous', subject: 'Microbiology' },
  { question: 'Accessory digestive organs', teacher: 'Anonymous', subject: 'Anatomy' },
  { question: 'Parotid gland location and what pass through it and where it opens', teacher: 'Anonymous', subject: 'Anatomy' },
  { question: 'Terminal branch of facial nerve and what happens if it gets damaged', teacher: 'Anonymous', subject: 'Anatomy' },
  { question: 'Draw islets of pancreas and the acinar cells', teacher: 'Anonymous', subject: 'Histology' },
  { question: 'Development of GIT', teacher: 'Anonymous', subject: 'Embryology' },
  { question: 'Secretin', teacher: 'Anonymous', subject: 'Physiology' },
  { question: 'Portal system', teacher: 'Anonymous', subject: 'Physiology' },
  { question: 'Electrical system of the GIT', teacher: 'Anonymous', subject: 'Physiology' },
  { question: 'EKG', teacher: 'Anonymous', subject: 'Physiology' },
  { question: 'Lipid digestion and absorption', teacher: 'Anonymous', subject: 'Biochemistry' },
  { question: 'Inflammatory lesions of the mouth', teacher: 'Anonymous', subject: 'Pathology' },
  { question: 'Esophageal disorders (cancer, achalasia...) clinical presentation', teacher: 'Anonymous', subject: 'Pathology' },
  { question: 'Colon cancer genetic causes and clinical presentation', teacher: 'Anonymous', subject: 'Pathology' },
  { question: 'List organisms that cause food intoxication', teacher: 'Anonymous', subject: 'Microbiology' },
  { question: 'What organisms cause bloody diarrhea', teacher: 'Anonymous', subject: 'Microbiology' },
  { question: 'What is identified in stool sample', teacher: 'Anonymous', subject: 'Microbiology' },
];

export async function POST() {
  try {
    const batch = writeBatch(db);
    const now = new Date();
    const questionsCol = collection(db, 'questions');

    for (const q of QUESTIONS) {
      const ref = doc(questionsCol);
      batch.set(ref, { ...q, createdAt: now, updatedAt: now });
    }

    await batch.commit();

    return NextResponse.json({ ok: true, inserted: QUESTIONS.length });
  } catch (e: any) {
    console.error('Seed error:', e);
    return NextResponse.json({ ok: false, error: e?.message || 'unknown' }, { status: 500 });
  }
}

export async function GET() {
  // Allow seeding via GET for convenience in dev
  return POST();
}
