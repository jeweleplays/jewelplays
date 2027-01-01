// Times in Riyadh, 24-hour format. A blocked interval always wins.
// To close an extra date, add an ISO date and a list of starting hours under exceptions.
const jewelSlots = {
  zone: 'Asia/Riyadh',
  rangeDays: 14,
  noticeMinutes: 180,
  description: "أسبوعان بدءًا من اليوم. مساء كل يوم من ٩ إلى ١٠، والسبت أيضًا من ٤ إلى ٥ عصرًا. الجمعة من ٦ إلى ١٠ مساءً محجوزة بالكامل.",
  daily: [21],
  extra: {6:[16]},  // Saturday
  blocked: {5:[18,19,20,21]},  // Friday
  exceptions: {}, // e.g. '2027-01-03': [21]
  minutes: 60,
  contact: '0582033577'
};
if (typeof module !== 'undefined') module.exports = jewelSlots;
