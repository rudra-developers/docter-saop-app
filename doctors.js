// doctors.js
// Simple rule config: each doctor has workingDays (0=Sun ... 6=Sat) and a daily limit.

module.exports = {
  D1: {
    name: "Dr. Mehta",
    workingDays: [1, 2, 3, 4, 5], // Mon-Fri
    limitPerDay: 5,
  },
  D2: {
    name: "Dr. Iyer",
    workingDays: [2, 4, 6], // Tue, Thu, Sat
    limitPerDay: 3,
  },
  D3: {
    name: "Dr. Khan",
    workingDays: [1, 3, 5], // Mon, Wed, Fri
    limitPerDay: 4,
  },
};
