/**
 * University of Lusaka (UNILUS) Academic Programmes
 * Grouped cleanly by School / Faculty for student registration, verification & profiles.
 */
export const UNILUS_PROGRAMMES = [
  {
    faculty: 'School of Science & Technology',
    programmes: [
      'BSc in Information Technology (BSc IT)',
      'BSc in Computer Science',
      'BSc in Information Systems and Technology',
      'MSc in Information Technology',
      'MSc in Computer Science',
      'MSc in Cyber Security',
      'MSc in Data Science',
    ],
  },
  {
    faculty: 'School of Business & Management',
    programmes: [
      'Bachelor of Business Administration (BBA)',
      'BSc in Accountancy',
      'BSc in Accounting and Finance',
      'BSc in Banking and Finance',
      'BSc in Economics and Finance',
      'Bachelor of Arts in Economics',
      'BSc in Human Resource Management',
      'BSc in Marketing',
      'BSc in Purchasing and Supply',
      'BSc in Actuarial Science',
      'BSc in Insurance and Pension Management',
      'BSc in Transport and Logistics Management',
      'BSc in Real Estate Management',
      'Master of Business Administration (MBA - General)',
      'Executive MBA (EMBA)',
      'MSc in Project Management',
      'MSc in Procurement, Logistics & Supply Chain',
    ],
  },
  {
    faculty: 'School of Law',
    programmes: [
      'Bachelor of Laws (LLB)',
      'Master of Laws (LLM)',
      'Certificate in Law Practice and Procedure (Pre-ZIALE)',
    ],
  },
  {
    faculty: 'School of Medicine & Health Sciences',
    programmes: [
      'Bachelor of Medicine and Surgery (MBChB)',
      'Bachelor of Medicine and Surgery (Pre-Med)',
      'BSc in Public Health',
      'Diploma in Registered Nursing',
      'Master of Public Health (MPH)',
      'MSc in Epidemiology and Biostatistics',
    ],
  },
  {
    faculty: 'School of Education, Social Sciences & Humanities',
    programmes: [
      'BSc in Public Administration',
      'BSc in Politics and International Relations',
      'BSc in Development Studies',
      'Bachelor of Business Administration with Education',
      'Master of Arts in Public Administration',
      'Master of Arts in Development Studies',
      'Master of Arts in Peace and Security Studies',
      'Postgraduate Diploma in Teaching Methodology',
    ],
  },
];

/** All UNILUS programme names as a flat array */
export const ALL_UNILUS_PROGRAMMES = UNILUS_PROGRAMMES.flatMap((g) => g.programmes);

/**
 * Password Security Requirements:
 * - Minimum 6 characters
 * - At least one uppercase letter (A-Z)
 * - At least one lowercase letter (a-z)
 * - At least one special character
 */
export function getPasswordCriteria(pw = '') {
  const s = String(pw || '');
  return {
    length: s.length >= 6,
    upper: /[A-Z]/.test(s),
    lower: /[a-z]/.test(s),
    special: /[^A-Za-z0-9]/.test(s),
  };
}

export function isPasswordValid(pw = '') {
  const c = getPasswordCriteria(pw);
  return c.length && c.upper && c.lower && c.special;
}

export function getPasswordError(pw = '') {
  const s = String(pw || '');
  if (s.length < 6) return 'Password must be at least 6 characters.';
  if (!/[A-Z]/.test(s)) return 'Password must include at least one uppercase letter (A-Z).';
  if (!/[a-z]/.test(s)) return 'Password must include at least one lowercase letter (a-z).';
  if (!/[^A-Za-z0-9]/.test(s)) return 'Password must include at least one special character (e.g. !@#$%^&*).';
  return null;
}
