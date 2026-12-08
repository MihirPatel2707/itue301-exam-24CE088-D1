const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const dateLabel = date instanceof Date ? date.toISOString().slice(0, 10) : String(date);
    console.log(
      `[REMINDER] start ${new Date().toISOString()} | appointmentNo=${appointmentNo} | doctor=${doctorName} | date=${dateLabel} | slot=${timeSlot}`
    );
    await delay(2000);
    console.log(
      `[REMINDER] done ${new Date().toISOString()} | appointmentNo=${appointmentNo} | SMS reminder simulated`
    );
  } catch (err) {
    console.error(`[REMINDER] error ${new Date().toISOString()} |`, err.message);
  }
});
