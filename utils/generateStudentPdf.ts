import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Student } from '../types/grade';
import { getGradeCategory, getSubjectPercentage, getTestPercentage } from './grades';

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

export function buildStudentReportHtml(student: Student, teacherName: string): string {
  const tests = student.tests.map((test) => {
    const rows = test.subjects.map((subject) => {
      const percentage = getSubjectPercentage(subject);
      return `<tr>
        <td>${escapeHtml(subject.name)}</td>
        <td>${subject.obtainedMarks} / ${subject.conductedMarks}</td>
        <td>${percentage.toFixed(1)}%</td>
        <td>${getGradeCategory(percentage)}</td>
      </tr>`;
    }).join('');
    return `<section>
      <h2>Test ${escapeHtml(test.testNumber)} - ${getTestPercentage(test).toFixed(1)}%</h2>
      <table>
        <thead><tr><th>Subject</th><th>Marks</th><th>Percentage</th><th>Result</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </section>`;
  }).join('');

  return `<!DOCTYPE html>
  <html><head><meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    @page { margin: 20mm; }
    body { color: #172033; font-family: Arial, sans-serif; font-size: 12px; }
    h1 { margin-bottom: 4px; } h2 { margin-top: 24px; }
    .meta { color: #475569; margin-bottom: 20px; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #dce3ef; padding: 8px; text-align: left; }
    th { background: #f1f5f9; }
    .teacher { bottom: 8mm; color: #475569; position: fixed; right: 0; text-align: right; }
  </style></head><body>
    <h1>Student Progress Report</h1>
    <div class="meta">Student: ${escapeHtml(student.name)}<br />
    Roll number: ${escapeHtml(student.rollNumber)}</div>
    ${tests || '<p>No tests recorded.</p>'}
    <div class="teacher">Teacher: ${escapeHtml(teacherName)}</div>
  </body></html>`;
}

export async function generateStudentPdf(student: Student, teacherName: string): Promise<void> {
  const html = buildStudentReportHtml(student, teacherName);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }

  const { uri } = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('File sharing is not available on this device.');
  }
  await Sharing.shareAsync(uri, {
    dialogTitle: `Student report - ${student.name}`,
    mimeType: 'application/pdf',
    UTI: '.pdf',
  });
}
