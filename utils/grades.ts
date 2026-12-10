import { GradeCategory, StudentTest } from '../types/grade';

export function getTestPercentage(test: StudentTest): number {
  const conducted = test.subjects.reduce((sum, subject) => sum + subject.conductedMarks, 0);
  if (conducted === 0) return 0;
  const obtained = test.subjects.reduce((sum, subject) => sum + subject.obtainedMarks, 0);
  return (obtained / conducted) * 100;
}

export function getSubjectPercentage(subject: {
  conductedMarks: number;
  obtainedMarks: number;
}): number {
  if (subject.conductedMarks === 0) return 0;
  return (subject.obtainedMarks / subject.conductedMarks) * 100;
}

export function getGradeCategory(percentage: number): GradeCategory {
  if (percentage < 50) return 'Weak';
  if (percentage < 75) return 'Average';
  return 'Good';
}

export function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5 || hour >= 21) return 'Good Night';
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}
