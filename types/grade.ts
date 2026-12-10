export type Subject = {
  name: string;
  conductedMarks: number;
  obtainedMarks: number;
};

export type StudentTest = {
  testNumber: string;
  subjects: Subject[];
};

export type Student = {
  name: string;
  rollNumber: string;
  tests: StudentTest[];
};

export type TeacherAccount = {
  id: string;
  name: string;
  password?: string;
  students: Student[];
};

export type PlatformChoice = 'android' | 'windows';

export type GradeCategory = 'Weak' | 'Average' | 'Good';
