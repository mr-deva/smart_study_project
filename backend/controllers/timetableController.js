const Timetable = require('../models/Timetable');
const StudyGoal = require('../models/StudyGoal');
const StudySession = require('../models/StudySession');

// Generate a simple timetable from goals and available hours
exports.generate = async (req, res, next) => {
  try {
    const { userId, availability } = req.body; // availability: [{day: 'Mon', slots: [{start, end}]}]
    if (!userId) return res.status(400).json({ message: 'userId required' });

    const goals = await StudyGoal.find({ user: userId });
    // naive distribution: assign goals proportionally to available slots
    const entries = [];
    let slotIndex = 0;
    const flatSlots = (availability || []).flatMap(d => d.slots || []);

    for (const g of goals) {
      const needed = Math.max(1, Math.round((g.estimatedHours || 1) * 60 / 60));
      for (let i = 0; i < needed && slotIndex < flatSlots.length; i++) {
        const slot = flatSlots[slotIndex++];
        entries.push({ subject: g.subject || g.title, start: new Date(slot.start), end: new Date(slot.end), goal: g._id, autoScheduled: true });
      }
    }

    const tt = await Timetable.findOneAndUpdate({ user: userId }, { entries }, { upsert: true, new: true });
    res.json({ timetable: tt });
  } catch (err) {
    next(err);
  }
};

// Mark missed session and optionally auto-reschedule
exports.reportMissed = async (req, res, next) => {
  try {
    const { userId, entryId } = req.body;
    if (!userId || !entryId) return res.status(400).json({ message: 'userId and entryId required' });
    const tt = await Timetable.findOne({ user: userId });
    if (!tt) return res.status(404).json({ message: 'timetable not found' });
    const entry = tt.entries.id(entryId);
    if (!entry) return res.status(404).json({ message: 'entry not found' });
    entry.completed = false;
    // Naive reschedule: push by 1 day
    entry.start = new Date(entry.start.getTime() + 24 * 60 * 60 * 1000);
    entry.end = new Date(entry.end.getTime() + 24 * 60 * 60 * 1000);
    await tt.save();
    res.json({ timetable: tt });
  } catch (err) {
    next(err);
  }
};
