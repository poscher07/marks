import React, { useEffect } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Polyline } from 'react-native-svg';
import { router, useLocalSearchParams } from 'expo-router';
import { PageFrame } from '../../components/GradeUI';
import { NeumorphicButton } from '../../components/NeumorphicButton';
import { GradeCategory, Student, StudentTest } from '../../types/grade';
import { getGradeCategory, getSubjectPercentage, getTestPercentage } from '../../utils/grades';
import { generateStudentPdf } from '../../utils/generateStudentPdf';
import { useGradeStore } from '../../store/useGradeStore';

const categoryColors: Record<GradeCategory, string> = {
  Weak: '#EF4444',
  Average: '#F59E0B',
  Good: '#10B981',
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
        {total === 0 ? <Circle cx={center} cy={center} r={radius} fill="#C5CDD8" /> : null}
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
        <Path d={`M ${padding} ${padding} H ${width - padding}`} stroke="#C5CDD8" strokeWidth={1} />
        <Path d={`M ${padding} ${height / 2} H ${width - padding}`} stroke="#C5CDD8" strokeWidth={1} />
        <Path d={`M ${padding} ${height - padding} H ${width - padding}`} stroke="#C5CDD8" strokeWidth={1} />
        {percentages.length > 1 ? (
          <Polyline points={points} fill="none" stroke="#3B82F6" strokeWidth={3} />
        ) : null}
        {percentages.map((percentage, index) => {
          const x = percentages.length === 1
            ? width / 2
            : padding + (index * (width - padding * 2)) / (percentages.length - 1);
          const y = height - padding - (percentage / 100) * (height - padding * 2);
          return <Circle key={`${student.tests[index].testNumber}-${index}`} cx={x} cy={y} r={5} fill="#3B82F6" />;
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
          <NeumorphicButton onPress={() => router.back()} style={styles.backButton} glowColor="#3B82F6">
            <Text style={styles.backText}>Back</Text>
          </NeumorphicButton>
          <NeumorphicButton
            disabled={!student}
            onPress={downloadPdf}
            style={[styles.downloadButton, !student && styles.disabled]}
            glowColor="#3B82F6"
            tooltip="Download PDF"
          >
            <Text style={styles.downloadText}>Download PDF</Text>
          </NeumorphicButton>
        </View>
        {student ? (
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.name}>{student.name}</Text>
            <Text style={styles.muted}>Roll number: {student.rollNumber}</Text>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Overall progress</Text>
              <ProgressGraph student={student} />
            </View>
            {student.tests.map((test, index) => (
              <View key={`${test.testNumber}-${index}`} style={styles.card}>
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
              </View>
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
    alignItems: 'center',
    backgroundColor: '#E6EBF1',
    borderColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  backText: {
    color: '#3B82F6',
    fontSize: 14,
    fontWeight: '700',
  },
  downloadButton: {
    backgroundColor: '#E6EBF1',
    borderColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 13,
  },
  downloadText: {
    color: '#3B82F6',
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
    color: '#1E293B',
    fontSize: 25,
    fontWeight: '700',
  },
  muted: {
    color: '#475569',
    fontSize: 13,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#E6EBF1',
    borderColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 14,
    padding: 14,
    shadowColor: '#C5CDD8',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.32,
    shadowRadius: 9,
    elevation: 3,
    ...(Platform.OS === 'web'
      ? { boxShadow: '6px 6px 12px #C5CDD8, -6px -6px 12px #FFFFFF' }
      : {}),
  },
  cardTitle: {
    color: '#1E293B',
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
    color: '#475569',
    fontSize: 11,
  },
  testHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  percentage: {
    color: '#1E293B',
    fontSize: 16,
    fontWeight: '700',
  },
  subjectRow: {
    alignItems: 'center',
    borderTopColor: '#FFFFFF',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  subjectText: {
    flex: 1,
  },
  subjectName: {
    color: '#1E293B',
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
