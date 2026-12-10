import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { PlatformChoice, Student, StudentTest, TeacherAccount } from '../types/grade';

type GradeState = {
  teacherAccounts: TeacherAccount[];
  currentTeacherId: string | null;
  selectedPlatform: PlatformChoice | null;
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  setSelectedPlatform: (platform: PlatformChoice) => void;
  loginTeacher: (id: string, password: string) => 'success' | 'not-found' | 'incorrect-password' | 'password-not-set';
  addTeacher: (id: string, password: string, name: string) => boolean;
  setLegacyTeacherPassword: (id: string, password: string, name: string) => boolean;
  setCurrentTeacher: (id: string | null) => void;
  addStudent: (student: Student) => boolean;
  addTest: (rollNumber: string, test: StudentTest) => boolean;
  updateTest: (rollNumber: string, test: StudentTest) => boolean;
};

export const useGradeStore = create<GradeState>()(
  persist(
    (set) => ({
      teacherAccounts: [],
      currentTeacherId: null,
      selectedPlatform: null,
      hasHydrated: false,
      setHasHydrated: (value) => set({ hasHydrated: value }),
      setSelectedPlatform: (platform) => set({ selectedPlatform: platform }),
      loginTeacher: (id, password) => {
        let result: ReturnType<GradeState['loginTeacher']> = 'not-found';
        set((state) => {
          const teacher = state.teacherAccounts.find((account) => account.id.toLowerCase() === id.toLowerCase());
          if (!teacher) return state;
          if (!teacher.password) {
            result = 'password-not-set';
            return state;
          }
          if (teacher.password !== password) {
            result = 'incorrect-password';
            return state;
          }
          result = 'success';
          return { currentTeacherId: teacher.id };
        });
        return result;
      },
      addTeacher: (id, password, name) => {
        let added = false;
        set((state) => {
          if (state.teacherAccounts.some((teacher) => teacher.id.toLowerCase() === id.toLowerCase())) {
            return state;
          }
          added = true;
          return {
            teacherAccounts: [...state.teacherAccounts, { id, password, name, students: [] }],
            currentTeacherId: null,
          };
        });
        return added;
      },
      setLegacyTeacherPassword: (id, password, name) => {
        let updated = false;
        set((state) => {
          const teacher = state.teacherAccounts.find((account) => account.id.toLowerCase() === id.toLowerCase());
          if (!teacher || teacher.password) return state;
          updated = true;
          return {
            teacherAccounts: state.teacherAccounts.map((account) =>
              account.id === teacher.id ? { ...account, password, name } : account,
            ),
            currentTeacherId: null,
          };
        });
        return updated;
      },
      setCurrentTeacher: (id) => set({ currentTeacherId: id }),
      addStudent: (student) => {
        let added = false;
        set((state) => {
          const teacher = state.teacherAccounts.find((account) => account.id === state.currentTeacherId);
          if (!teacher || teacher.students.some((entry) => entry.rollNumber === student.rollNumber)) {
            return state;
          }
          added = true;
          return {
            teacherAccounts: state.teacherAccounts.map((account) =>
              account.id === teacher.id
                ? { ...account, students: [...account.students, student] }
                : account,
            ),
          };
        });
        return added;
      },
      addTest: (rollNumber, test) => {
        let added = false;
        set((state) => {
          const teacher = state.teacherAccounts.find((account) => account.id === state.currentTeacherId);
          const student = teacher?.students.find((entry) => entry.rollNumber === rollNumber);
          if (!teacher || !student || student.tests.some((entry) => entry.testNumber === test.testNumber)) {
            return state;
          }
          added = true;
          return {
            teacherAccounts: state.teacherAccounts.map((account) =>
              account.id !== teacher.id
                ? account
                : {
                    ...account,
                    students: account.students.map((entry) =>
                      entry.rollNumber === rollNumber
                        ? { ...entry, tests: [...entry.tests, test] }
                        : entry,
                    ),
                  },
            ),
          };
        });
        return added;
      },
      updateTest: (rollNumber, test) => {
        let updated = false;
        set((state) => {
          const teacher = state.teacherAccounts.find((account) => account.id === state.currentTeacherId);
          const student = teacher?.students.find((entry) => entry.rollNumber === rollNumber);
          if (!teacher || !student || !student.tests.some((entry) => entry.testNumber === test.testNumber)) {
            return state;
          }
          updated = true;
          return {
            teacherAccounts: state.teacherAccounts.map((account) =>
              account.id !== teacher.id
                ? account
                : {
                    ...account,
                    students: account.students.map((entry) =>
                      entry.rollNumber !== rollNumber
                        ? entry
                        : {
                            ...entry,
                            tests: entry.tests.map((existing) =>
                              existing.testNumber === test.testNumber ? test : existing,
                            ),
                          },
                    ),
                  },
            ),
          };
        });
        return updated;
      },
    }),
    {
      name: 'gradescope-store',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
