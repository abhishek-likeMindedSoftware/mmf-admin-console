import type { ClaimStatus, LinkStatus, StudentRowDto } from '@mmf/shared';
import { institutionFixtures } from './roles';

/** A Students grid row plus the college of the claim, which scopes institution users (never sent). */
export interface MockStudentRow extends StudentRowDto {
  claimInstitutionCode: string | null;
}

const FIRST = [
  'Ava',
  'Liam',
  'Sofia',
  'Noah',
  'Isabella',
  'Mateo',
  'Mia',
  'Ethan',
  'Camila',
  'Lucas',
  'Aaliyah',
  'Daniel',
  'Zoe',
  'Kevin',
  'Grace',
  'Jayden',
  'Nadia',
  'Omar',
  'Priya',
  'Samuel',
  'Thanh',
  'Valentina',
  'Wei',
  'Yusuf',
];
const LAST = [
  'Rodriguez',
  'Nguyen',
  'Murphy',
  'Silva',
  'Johnson',
  'Pereira',
  'Kim',
  'Brown',
  'Ortiz',
  'Sullivan',
  'Tran',
  'Baptiste',
  'Garcia',
  'Oliveira',
  'Walsh',
  'Patel',
  'Lopez',
  'Fernandes',
  'Chen',
  "O'Brien",
];
const SCHOOLS: [string, string][] = [
  ['Lawrence High School', 'Lawrence'],
  ['Brockton High School', 'Brockton'],
  ['North Quincy High School', 'Quincy'],
  ['Lowell High School', 'Lowell'],
  ['Worcester Technical High School', 'Worcester'],
  ['Salem High School', 'Salem'],
  ['Springfield Central High School', 'Springfield'],
  ['Revere High School', 'Revere'],
];
const LINKS: LinkStatus[] = ['LinkedByVerification', 'LinkedByVerification', 'NotLinked', 'LinkedByDhe', 'Locked'];
const CLAIMS: ClaimStatus[] = ['Submitted', 'Delivered', 'Acknowledged', 'Draft', 'Withdrawn'];
const SEED_DAY = Date.UTC(2026, 11, 14);

/** A deterministic sequence, so the mock grid is the same on every load. */
function random(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

const pick = <T>(list: readonly T[], next: () => number): T => list[Math.floor(next() * list.length)] as T;

function row(index: number, fields: Partial<MockStudentRow>, next: () => number): MockStudentRow {
  const [highSchool, district] = pick(SCHOOLS, next);
  const linkStatus = pick(LINKS, next);
  const linked = linkStatus === 'LinkedByVerification' || linkStatus === 'LinkedByDhe';
  const claimed = linked && next() < 0.55;
  const college = pick(institutionFixtures, next);
  return {
    id: `33333333-0000-4000-8000-${String(index).padStart(12, '0')}`,
    firstName: pick(FIRST, next),
    lastName: pick(LAST, next),
    preferredName: next() < 0.15 ? pick(FIRST, next) : null,
    sasidLast4: String(1000 + Math.floor(next() * 9000)),
    highSchool,
    district,
    classYear: 2027,
    linkStatus,
    offerCount: 1 + Math.floor(next() * 6),
    claim: claimed ? { claimNumber: `MMF-27-${String(10_000 + index)}`, status: pick(CLAIMS, next) } : null,
    claimInstitutionCode: claimed ? college.code : null,
    lastActivityAt:
      linkStatus === 'NotLinked' && next() < 0.5
        ? null
        : new Date(SEED_DAY - Math.floor(next() * 60 * 86_400_000)).toISOString(),
    ...fields,
  };
}

/** The personas first (06-seed-data.md), then 397 generated students: 400 in all, as the API seed. */
export function studentRowFixtures(): MockStudentRow[] {
  const next = random(2027);
  const personas: MockStudentRow[] = [
    row(
      1,
      {
        id: '22222222-0000-4000-8000-000000000001',
        firstName: 'Maya',
        lastName: 'Santos',
        preferredName: null,
        sasidLast4: '5678',
        highSchool: 'Lawrence High School',
        district: 'Lawrence',
        linkStatus: 'LinkedByVerification',
        offerCount: 4,
        claim: { claimNumber: 'MMF-27-00042', status: 'Submitted' },
        claimInstitutionCode: 'SSU',
      },
      next,
    ),
    row(
      2,
      {
        id: '22222222-0000-4000-8000-000000000002',
        firstName: 'Jordan',
        lastName: 'Pierre',
        preferredName: null,
        sasidLast4: '6789',
        highSchool: 'Brockton High School',
        district: 'Brockton',
        linkStatus: 'NotLinked',
        offerCount: 3,
        claim: null,
        claimInstitutionCode: null,
      },
      next,
    ),
    row(
      3,
      {
        id: '22222222-0000-4000-8000-000000000003',
        firstName: 'Lin',
        lastName: 'Chen',
        preferredName: null,
        sasidLast4: '7890',
        highSchool: 'North Quincy High School',
        district: 'Quincy',
        linkStatus: 'Locked',
        offerCount: 2,
        claim: null,
        claimInstitutionCode: null,
      },
      next,
    ),
  ];
  return [...personas, ...Array.from({ length: 397 }, (_, i) => row(i + 4, {}, next))];
}
