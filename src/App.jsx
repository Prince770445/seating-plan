import React, { useState, useEffect, useMemo } from 'react';
import { 
  formatYYYYMMDD, 
  isEligibleForBooking, 
  isAdvanceBookingOpen, 
  isHoliday,
} from './utils';

const TOTAL_SEATS = 50;
const REGULAR_SEATS_COUNT = 40;

function App() {
  // Application State
  const [teamType, setTeamType] = useState('designation');
  const [squadId, setSquadId] = useState('1');
  const [batchId, setBatchId] = useState('1');
  const [selectedDate, setSelectedDate] = useState(formatYYYYMMDD(new Date()));
  const [selectedSeat, setSelectedSeat] = useState(null);
  const [notification, setNotification] = useState(null);
  
  // Dev tool toggle for testing time constraints without changing OS clock
  const [showDevTool, setShowDevTool] = useState(false);
  const [simulatedTime, setSimulatedTime] = useState(new Date().toISOString().slice(0, 16));
  
  const parsedTime = new Date(simulatedTime);
  const todaysDateStr = formatYYYYMMDD(parsedTime);

  // Mock initial bookings data
  const [bookings, setBookings] = useState({
    [formatYYYYMMDD(new Date())]: {
      5: { teamType: 'designation', squadId: '1' },
      12: { teamType: 'designation', squadId: '2' },
      45: { teamType: 'non-designation' }
    }
  });

  // Reset selected seat if constraints change
  useEffect(() => {
    setSelectedSeat(null);
    setNotification(null);
  }, [selectedDate, teamType, squadId, batchId]);

  const notify = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleBookingSubmit = () => {
    if (!selectedSeat) {
      notify('error', 'Please select a seat from the map.');
      return;
    }

    // 3 PM advance booking rule
    if (selectedDate > todaysDateStr && !isAdvanceBookingOpen(parsedTime)) {
      notify('error', 'Booking for future dates opens daily at 3:00 PM.');
      return;
    }

    // Eligibility rule
    if (!isEligibleForBooking(selectedDate, teamType, batchId)) {
      notify('error', 'Your squad batch represents is not eligible for this date.');
      return;
    }

    const currentBookings = bookings[selectedDate] || {};
    if (currentBookings[selectedSeat]) {
      notify('error', 'This seat is already taken.');
      return;
    }

    // Complete the booking
    setBookings(prev => ({
      ...prev,
      [selectedDate]: {
        ...prev[selectedDate],
        [selectedSeat]: { teamType, squadId, batchId }
      }
    }));
    
    notify('success', `Seat ${selectedSeat} booked successfully!`);
    setSelectedSeat(null);
  };

  // Pre-generate seating array
  const seats = useMemo(() => {
    return Array.from({ length: TOTAL_SEATS }, (_, i) => ({
      id: i + 1,
      isFloater: (i + 1) > REGULAR_SEATS_COUNT
    }));
  }, []);

  // Compute validation states for the UI rendering
  const dayBookings = bookings[selectedDate] || {};
  const isAdvanceRestricted = selectedDate > todaysDateStr && !isAdvanceBookingOpen(parsedTime);
  const isEligible = isEligibleForBooking(selectedDate, teamType, batchId);
  const isHolidayDate = isHoliday(selectedDate);

  // Render logic for individual seats
  const renderSeat = (seat) => {
    const isBooked = !!dayBookings[seat.id];
    let classNames = ['seat'];
    let canSelect = false;

    if (isBooked) {
      classNames.push('booked');
    } else if (isHolidayDate || isAdvanceRestricted || !isEligible) {
      classNames.push('disabled');
    } else {
      // Check designation/floater permissions
      const isAllowedRole = seat.isFloater 
        ? teamType === 'non-designation' 
        : teamType === 'designation';
        
      if (isAllowedRole) {
        classNames.push(seat.isFloater ? 'floater' : 'available');
        canSelect = true;
      } else {
        classNames.push('disabled');
      }
    }

    if (selectedSeat === seat.id) {
      classNames.push('selected');
    }

    return (
      <div 
        key={seat.id} 
        className={classNames.join(' ')}
        onClick={() => {
          if (canSelect && !isBooked) {
            setSelectedSeat(seat.id);
          }
        }}
      >
        {seat.id}
      </div>
    );
  };

  return (
    <div className="container">
      <header className="header">
        <h1>Office Booking System</h1>
        <p>Book your workspace according to your team schedule.</p>
        
        {/* Subtle dev toggle for QA purposes */}
        <button className="dev-toggle" onClick={() => setShowDevTool(!showDevTool)}>
          {showDevTool ? 'Hide Test Tools' : 'QA: Simulate Time'}
        </button>
        {showDevTool && (
          <div className="dev-panel">
            <label style={{ marginRight: '8px', fontSize: '0.8rem' }}>Simulated Date/Time:</label>
            <input 
              type="datetime-local" 
              value={simulatedTime}
              onChange={(e) => setSimulatedTime(e.target.value)}
            />
          </div>
        )}
      </header>

      <div className="layout">
        <aside className="sidebar">
          <div className="form-field">
            <label>Team Designation</label>
            <select value={teamType} onChange={(e) => setTeamType(e.target.value)}>
              <option value="designation">Designation Team</option>
              <option value="non-designation">Non-Designation (Floater)</option>
            </select>
          </div>

          {teamType === 'designation' && (
            <>
              <div className="form-field">
                <label>Squad (1-10)</label>
                <select value={squadId} onChange={(e) => setSquadId(e.target.value)}>
                  {[...Array(10)].map((_, i) => (
                    <option key={i+1} value={i+1}>Squad {i+1}</option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label>Assigned Batch</label>
                <select value={batchId} onChange={(e) => setBatchId(e.target.value)}>
                  <option value="1">Batch 1</option>
                  <option value="2">Batch 2</option>
                </select>
              </div>
            </>
          )}

          <div className="form-field">
            <label>Booking Date</label>
            <input 
              type="date" 
              value={selectedDate}
              min={todaysDateStr}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          <button 
            className="submit-btn" 
            onClick={handleBookingSubmit}
            disabled={!selectedSeat || !isEligible || isAdvanceRestricted || isHolidayDate}
          >
            {selectedSeat ? `Confirm Seat ${selectedSeat}` : 'Select a Seat'}
          </button>
        </aside>

        <main className="main-content">
          {notification && (
            <div className={`notification ${notification.type}`}>
              {notification.message}
            </div>
          )}

          {/* Validation Warnings */}
          {isHolidayDate && (
             <div className="notification error">
               Date selected is a company holiday.
             </div>
          )}
          {isAdvanceRestricted && !isHolidayDate && (
             <div className="notification info">
               Advance bookings (for upcoming dates) only open at 3:00 PM.
             </div>
          )}
          {!isEligible && !isHolidayDate && teamType === 'designation' && (
             <div className="notification error">
               Batch {batchId} is not scheduled to work in-office on {selectedDate}.
             </div>
          )}

          <div className="legend">
            <div className="legend-item">
              <div className="legend-box" style={{ background: 'var(--seat-available-bg)', border: '1px solid var(--seat-available-border)' }}></div>
              Available
            </div>
            <div className="legend-item">
              <div className="legend-box" style={{ background: 'var(--seat-floater-bg)', border: '1px solid var(--seat-floater-border)' }}></div>
              Floater
            </div>
            <div className="legend-item">
              <div className="legend-box" style={{ background: 'var(--seat-booked-bg)', border: '1px solid var(--seat-booked-border)' }}></div>
              Booked
            </div>
             <div className="legend-item">
              <div className="legend-box" style={{ background: 'var(--seat-disabled-bg)', border: '1px solid var(--seat-disabled-border)' }}></div>
              Unavailable
            </div>
          </div>

          <h3 className="section-head">Regular Seats (1-40)</h3>
          <div className="seating-grid">
            {seats.filter(s => !s.isFloater).map(renderSeat)}
          </div>

          <h3 className="section-head">Floater Seats (41-50)</h3>
          <div className="seating-grid">
             {seats.filter(s => s.isFloater).map(renderSeat)}
          </div>
        </main>
      </div>
    </div>
  );
}

export default App;
