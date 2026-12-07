// Run every test in a time zone with daylight saving, so date handling is exercised the same
// way on every machine (CI servers run in UTC). Set before any test process starts.
module.exports = () => {
  process.env.TZ = 'America/New_York';
};
