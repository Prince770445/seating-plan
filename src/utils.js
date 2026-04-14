export const getISOWeek = (date) => {
  const target = new Date(date.valueOf());
  const dayNr = (date.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setMonth(0, 1);
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7);
  }
  return 1 + Math.ceil((firstThursday - target) / 604800000);
};

export const formatYYYYMMDD = (date) => {
  const d = new Date(date);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${yyyy}-${month}-${day}`;
};

export const isHoliday = (date) => {
  // Mock Holidays
  const holidays = [
    '2026-04-15', 
    '2026-04-20',
    '2026-05-01',
    '2026-12-25'
  ];
  return holidays.includes(formatYYYYMMDD(date));
};

export const isEligibleForBooking = (date, teamType, batch) => {
  const d = new Date(date);
  const dayOfWeek = d.getDay(); // 0 is Sunday, 1 is Monday ... 6 is Saturday
  
  if (dayOfWeek === 0 || dayOfWeek === 6) return false;
  if (isHoliday(date)) return false;

  // Non-designation teams log in any day (they use floater seats)
  if (teamType === 'non-designation') {
    return true;
  }

  const weekNum = getISOWeek(d);
  const isWeek1 = weekNum % 2 !== 0;

  if (batch === '1') {
    if (isWeek1) return [1, 2, 3].includes(dayOfWeek); // Mon, Tue, Wed
    else return [4, 5].includes(dayOfWeek); // Thu, Fri
  }
  
  if (batch === '2') {
    if (isWeek1) return [4, 5].includes(dayOfWeek); // Thu, Fri
    else return [1, 2, 3].includes(dayOfWeek); // Mon, Tue, Wed
  }

  return false;
};

// Returns boolean indicating if future bookings are allowed right now
export const isAdvanceBookingOpen = (simulatedTime = new Date()) => {
  const currentHour = simulatedTime.getHours();
  return currentHour >= 15; // 3 PM or later
};

export const getNextWorkingDay = (fromTime) => {
  let nextDay = new Date(fromTime);
  nextDay.setDate(nextDay.getDate() + 1);
  // keep skipping if weekend or holiday
  while (nextDay.getDay() === 0 || nextDay.getDay() === 6 || isHoliday(nextDay)) {
    nextDay.setDate(nextDay.getDate() + 1);
  }
  return nextDay;
};
