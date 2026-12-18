import React, { useEffect } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Polyline } from 'react-native-svg';
import { router, useLocalSearchParams } from 'expo-router';
import { PageFrame } from '../../components/GradeUI';
import { GeminiGlowBorder } from '../../components/GeminiGlowBorder';
import { SpringMotionView } from '../../components/SpringMotionView';
import { GradeCategory, Student, StudentTest } from '../../types/grade';
import { getGradeCategory, getSubjectPercentage, getTestPercentage } from '../../utils/grades';
import { generateStudentPdf } from '../../utils/generateStudentPdf';
import { useGradeStore } from '../../store/useGradeStore';

const categoryColors: Record<GradeCategory, string> = {
  Weak: '#ef6a62',
  Average: '#f2b84b',
  Good: '#48a879',
};

function PieChart({ test }: { test: StudentTest }) {
  const radius = 48;
  const center = 58;
  const subjectCounts: Record<GradeCategory, number> = { Weak: 0, Average: 0, Good: 0 };
  test.subjects.forEach((subject) => {
    subjectCounts[getGradeCategory(getSubjectPercentage(subject))] += 1;
  });
  const total = Object.values(subjectCounts).reduce((sum, count) => sum + count, 0);

  return (
    <View style={styles.chartContainer}>
      <Svg width={116} height={116} viewBox="0 0 116 116">
        {total === 0 ? <Circle cx={center} cy={center} r={radius} fill="#e2e8f0" /> : null}
        {total > 0 && (() => {
          let startAngle = -90;
          return (Object.keys(subjectCounts) as GradeCategory[]).map((category) => {
            const count = subjectCounts[category];
            if (!count) return null;
            const angle = (count / total) * 360;
            const endAngle = startAngle + angle;
            const startX = center + radius * Math.cos((startAngle * Math.PI) / 180);
            const startY = center + radius * Math.sin((startAngle * Math.PI) / 180);
            const endX = center + radius * Math.cos((endAngle * Math.PI) / 180);
            const endY = center + radius * Math.sin((endAngle * Math.PI) / 180);
            const path = `M ${center} ${center} L ${startX} ${startY} A ${radius} ${radius} 0 ${angle > 180 ? 1 : 0} 1 ${endX} ${endY} Z`;
            startAngle = endAngle;
            return angle >= 359.999
              ? <Circle key={category} cx={center} cy={center} r={radius} fill={categoryColors[category]} />
              : <Path key={category} d={path} fill={categoryColors[category]} />;
          });
        })()}
      </Svg>
      <View style={styles.legend}>
        {(Object.keys(categoryColors) as GradeCategory[]).map((category) => (
          <View key={category} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: categoryColors[category] }]} />
            <Text style={styles.legendText}>{category}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function ProgressGraph({ student }: { student: Student }) {
  const width = 320;
  const height = 170;
  const padding = 22;
  const percentages = student.tests.map((test) => getTestPercentage(test));
  const points = percentages.map((percentage, index) => {
    const x = percentages.length === 1
      ? width / 2
      : padding + (index * (width - padding * 2)) / (percentages.length - 1);
    const y = height - padding - (percentage / 100) * (height - padding * 2);
    return `${x},${y}`;
  }).join(' ');

  if (!percentages.length) {
    return <Text style={styles.muted}>No test results yet.</Text>;
  }

  return (
    <View style={styles.graph}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Path d={`M ${padding} ${padding} H ${width - padding}`} stroke="#e2e8f0" strokeWidth={1} />
        <Path d={`M ${padding} ${height / 2} H ${width - padding}`} stroke="#e2e8f0" strokeWidth={1} />
        <Path d={`M ${padding} ${height - padding} H ${width - padding}`} stroke="#e2e8f0" strokeWidth={1} />
        {percentages.length > 1 ? (
          <Polyline points={points} fill="none" stroke="#2C3E3A" strokeWidth={3} />
        ) : null}
        {percentages.map((percentage, index) => {
          const x = percentages.length === 1
            ? width / 2
            : padding + (index * (width - padding * 2)) / (percentages.length - 1);
          const y = height - padding - (percentage / 100) * (height - padding * 2);
          return <Circle key={`${student.tests[index].testNumber}-${index}`} cx={x} cy={y} r={5} fill="#2C3E3A" />;
        })}
      </Svg>
      <View style={styles.graphLabels}>
        {student.tests.map((test, index) => (
          <Text key={`${test.testNumber}-label-${index}`} style={styles.graphLabel}>
            T{test.testNumber}
          </Text>
        ))}
      </View>
    </View>
  );
}

export default function StudentDetailScreen() {
  const { rollNumber } = useLocalSearchParams<{ rollNumber?: string }>();
  const refreshTeacherStudents = useGradeStore((state) => state.refreshTeacherStudents);
  const currentTeacherId = useGradeStore((state) => state.currentTeacherId);
  const teacher = useGradeStore((state) =>
    state.teacherAccounts.find((account) => account.id === state.currentTeacherId),
  );
  const student = teacher?.students.find((entry) => entry.rollNumber === rollNumber);

  useEffect(() => {
    if (currentTeacherId) void refreshTeacherStudents(currentTeacherId);
  }, [currentTeacherId, refreshTeacherStudents]);

  const downloadPdf = async () => {
    if (!student || !teacher) return;
    try {
      await generateStudentPdf(student, teacher.name);
    } catch (error) {
      Alert.alert(
        'Could not create PDF',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  };

  return (
    <PageFrame>
      <View style={styles.page}>
        <View style={styles.topBar}>
          <SpringMotionView onPress={() => router.back()} style={styles.backButton} animateOnMount={false}>
            <Text style={styles.backText}>Back</Text>
          </SpringMotionView>
          <SpringMotionView
            disabled={!student}
            onPress={downloadPdf}
            style={[styles.downloadButton, !student && styles.disabled]}
            glow
            animateOnMount={false}
          >
            <Text style={styles.downloadText}>Download PDF</Text>
          </SpringMotionView>
        </View>
        {student ? (
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.name}>{student.name}</Text>
            <Text style={styles.muted}>Roll number: {student.rollNumber}</Text>
            <GeminiGlowBorder style={styles.cardFrame} contentStyle={styles.card}>
              <Text style={styles.cardTitle}>Overall progress</Text>
              <ProgressGraph student={student} />
            </GeminiGlowBorder>
            {student.tests.map((test, index) => (
              <GeminiGlowBorder
                key={`${test.testNumber}-${index}`}
                style={styles.cardFrame}
                contentStyle={styles.card}
              >
                <View style={styles.testHeader}>
                  <Text style={styles.cardTitle}>Test {test.testNumber}</Text>
                  <Text style={styles.percentage}>{getTestPercentage(test).toFixed(1)}%</Text>
                </View>
                <PieChart test={test} />
                {test.subjects.map((subject, subjectIndex) => {
                  const percentage = getSubjectPercentage(subject);
                  const category = getGradeCategory(percentage);
                  return (
                    <View key={`${subject.name}-${subjectIndex}`} style={styles.subjectRow}>
                      <View style={styles.subjectText}>
                        <Text style={styles.subjectName}>{subject.name}</Text>
                        <Text style={styles.muted}>
                          {subject.obtainedMarks} / {subject.conductedMarks} ({percentage.toFixed(1)}%)
                        </Text>
                      </View>
                      <Text style={[styles.category, { color: categoryColors[category] }]}>{category}</Text>
                    </View>
                  );
                })}
              </GeminiGlowBorder>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.notFound}>
            <Text style={styles.cardTitle}>Student not found</Text>
            <Text style={styles.muted}>Return to the student list and select a record.</Text>
          </View>
        )}
      </View>
    </PageFrame>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
  },
  backButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  backText: {
    color: '#2C3E3A',
    fontSize: 14,
    fontWeight: '700',
  },
  downloadButton: {
    backgroundColor: '#2C3E3A',
    borderColor: '#E2E8F0',
    borderRadius: 9,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 13,
  },
  downloadText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.5,
  },
  content: {
    padding: 16,
    paddingTop: 6,
  },
  name: {
    color: '#2C3E3A',
    fontSize: 25,
    fontWeight: '700',
  },
  muted: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
  },
  cardFrame: {
    marginTop: 14,
  },
  cardTitle: {
    color: '#2C3E3A',
    fontSize: 16,
    fontWeight: '700',
  },
  chartContainer: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    paddingTop: 12,
  },
  legend: {
    marginLeft: 18,
  },
  legendItem: {
    alignItems: 'center',
    flexDirection: 'row',
    marginVertical: 5,
  },
  legendDot: {
    borderRadius: 5,
    height: 10,
    marginRight: 7,
    width: 10,
  },
  legendText: {
    color: '#475569',
    fontSize: 13,
  },
  graph: {
    marginTop: 10,
    width: '100%',
  },
  graphLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: '6%',
  },
  graphLabel: {
    color: '#64748b',
    fontSize: 11,
  },
  testHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  percentage: {
    color: '#2C3E3A',
    fontSize: 16,
    fontWeight: '700',
  },
  subjectRow: {
    alignItems: 'center',
    borderTopColor: '#edf0f5',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  subjectText: {
    flex: 1,
  },
  subjectName: {
    color: '#2C3E3A',
    fontSize: 14,
    fontWeight: '600',
  },
  category: {
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 12,
  },
  notFound: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
});
