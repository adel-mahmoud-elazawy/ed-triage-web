export interface Option {
  value: string;
  label: string;
}

const opts = (pairs: [string, string][]): Option[] => pairs.map(([value, label]) => ({ value, label }));

export const SITES = opts([
  ['SITE-HEL-01', 'SITE-HEL-01'],
  ['SITE-HEL-02', 'SITE-HEL-02'],
  ['SITE-OUL-01', 'SITE-OUL-01'],
  ['SITE-TMP-01', 'SITE-TMP-01'],
  ['SITE-TUR-01', 'SITE-TUR-01'],
]);

export const ARRIVAL_MODES = opts([
  ['ambulance', 'Ambulance'],
  ['brought_by_family', 'Brought by family'],
  ['helicopter', 'Helicopter'],
  ['police', 'Police'],
  ['transfer', 'Transfer'],
  ['walk-in', 'Walk-in'],
]);

export const TRANSPORT_ORIGINS = opts([
  ['home', 'Home'],
  ['nursing_home', 'Nursing home'],
  ['other_hospital', 'Other hospital'],
  ['outdoor', 'Outdoor'],
  ['public_space', 'Public space'],
  ['school', 'School'],
  ['workplace', 'Workplace'],
]);

export const DAYS = opts(
  ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => [d, d])
);

export const MONTHS = opts(
  [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ].map((m, i) => [String(i + 1), m])
);

export const SEXES = opts([
  ['F', 'Female'],
  ['M', 'Male'],
  ['Other', 'Other'],
]);

export const LANGUAGES = opts(
  ['Arabic', 'English', 'Estonian', 'Finnish', 'Russian', 'Somali', 'Swedish', 'Other'].map((l) => [l, l])
);

export const INSURANCE_TYPES = opts([
  ['public', 'Public'],
  ['private', 'Private'],
  ['military', 'Military'],
  ['none', 'None'],
  ['unknown', 'Unknown'],
]);

export const COMPLAINT_SYSTEMS = opts([
  ['cardiovascular', 'Cardiovascular'],
  ['respiratory', 'Respiratory'],
  ['neurological', 'Neurological'],
  ['gastrointestinal', 'Gastrointestinal'],
  ['genitourinary', 'Genitourinary'],
  ['musculoskeletal', 'Musculoskeletal'],
  ['trauma', 'Trauma'],
  ['infectious', 'Infectious'],
  ['endocrine', 'Endocrine'],
  ['psychiatric', 'Psychiatric'],
  ['dermatological', 'Dermatological'],
  ['ENT', 'ENT'],
  ['ophthalmic', 'Ophthalmic'],
  ['other', 'Other'],
]);

export const PAIN_LOCATIONS = opts([
  ['none', 'No pain'],
  ['head', 'Head'],
  ['chest', 'Chest'],
  ['abdomen', 'Abdomen'],
  ['back', 'Back'],
  ['pelvis', 'Pelvis'],
  ['extremity', 'Extremity'],
  ['multiple', 'Multiple sites'],
  ['unknown', 'Unknown'],
]);

export const MENTAL_STATUSES = opts([
  ['alert', 'Alert'],
  ['confused', 'Confused'],
  ['agitated', 'Agitated'],
  ['drowsy', 'Drowsy'],
  ['unresponsive', 'Unresponsive'],
]);
