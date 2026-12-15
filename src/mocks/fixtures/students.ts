import type { IsoDateTime, ProfileAnswerValue } from '@mmf/shared';

/**
 * The persona students (06-seed-data.md) with the record fields bound questions read and their profile answers, for
 * the template preview. Student 360 (C4) extends this table.
 */
export interface MockStudent {
  studentId: string;
  firstName: string;
  lastName: string;
  sasid: string;
  dateOfBirth: string;
  highSchool: string;
  graduationYear: number;
  email: string;
  mobilePhone: string | null;
  state: string;
  /** Profile answers by question key (claim answers are not part of the preview). */
  answers: Record<string, ProfileAnswerValue>;
  /** When answers were saved, by question key (Acknowledgement and Signature show "Signed on"). */
  answeredAt?: Record<string, IsoDateTime>;
  /** Repeatable section entries by section key. */
  entries: Record<string, { id: string; values: Record<string, ProfileAnswerValue> }[]>;
}

export const studentFixtures = (): MockStudent[] => [
  {
    studentId: '22222222-0000-4000-8000-000000000001',
    firstName: 'Maya',
    lastName: 'Santos',
    sasid: '1012345678',
    dateOfBirth: '2009-06-02',
    highSchool: 'Lawrence High School',
    graduationYear: 2027,
    email: 'maya.santos@example.org',
    mobilePhone: '+19785550142',
    state: 'MA',
    answers: {
      first_generation: true,
      has_siblings_in_college: true,
      support_needs: ['TUTORING'],
      household_size: 4,
      household_income: 62000,
      expected_start_year: 2027,
      college_priorities: ['COST', 'PROGRAMS', 'HOUSING'],
      wants_text_updates: true,
    },
    entries: { siblings_in_college: [{ id: 'entry-maya-1', values: { sibling_college: 'Northern Essex CC' } }] },
  },
  {
    studentId: '22222222-0000-4000-8000-000000000002',
    firstName: 'Jordan',
    lastName: 'Pierre',
    sasid: '1023456789',
    dateOfBirth: '2008-11-14',
    highSchool: 'Brockton High School',
    graduationYear: 2027,
    email: 'jordan.pierre@example.org',
    mobilePhone: null,
    state: 'MA',
    answers: {},
    entries: {},
  },
  {
    studentId: '22222222-0000-4000-8000-000000000003',
    firstName: 'Lin',
    lastName: 'Chen',
    sasid: '1034567890',
    dateOfBirth: '2009-02-20',
    highSchool: 'North Quincy High School',
    graduationYear: 2027,
    email: 'lin.chen@example.org',
    mobilePhone: '+16175550199',
    state: 'MA',
    answers: { first_generation: false, has_siblings_in_college: false },
    entries: {},
  },
];
