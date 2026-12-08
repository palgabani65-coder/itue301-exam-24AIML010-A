const appointmentEvents = require('../events/appointmentEvents');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

appointmentEvents.on('appointment-booked', async (payload) => {
  try {
    const startTs = new Date().toISOString();
    const { appointmentNo, doctorName, date, timeSlot } = payload || {};
    const formattedDate =
      date instanceof Date ? date.toISOString().slice(0, 10) : String(date || '');

    console.log(
      `[REMINDER] start ${startTs} - Queuing SMS for ${appointmentNo} (${doctorName}, ${formattedDate} ${timeSlot})`
    );

    await delay(2000);

    const doneTs = new Date().toISOString();
    console.log(
      `[REMINDER] done ${doneTs} - SMS sent for ${appointmentNo} (${doctorName}, ${formattedDate} ${timeSlot})`
    );
  } catch (err) {
    console.error(`[REMINDER] error ${new Date().toISOString()} - ${err.message}`);
  }
});
