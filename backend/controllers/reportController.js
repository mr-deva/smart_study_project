const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const StudySession = require('../models/StudySession');

exports.weeklyPDF = async (req, res, next) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).send('userId required');

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const sessions = await StudySession.find({ user: userId, date: { $gte: oneWeekAgo } }).sort({ date: 1 });

    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=weekly-report.pdf');
    doc.text('Weekly Study Report', { align: 'center' });
    doc.moveDown();

    sessions.forEach(s => {
      doc.text(`${new Date(s.date).toDateString()} — ${s.subject} — ${s.duration} mins`);
    });

    doc.end();
    doc.pipe(res);
  } catch (err) {
    next(err);
  }
};

exports.weeklyExcel = async (req, res, next) => {
  try {
    const { userId } = req.query;
    if (!userId) return res.status(400).send('userId required');

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const sessions = await StudySession.find({ user: userId, date: { $gte: oneWeekAgo } }).sort({ date: 1 });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Weekly Report');
    sheet.columns = [
      { header: 'Date', key: 'date', width: 20 },
      { header: 'Subject', key: 'subject', width: 30 },
      { header: 'Duration (mins)', key: 'duration', width: 15 }
    ];

    sessions.forEach(s => {
      sheet.addRow({ date: new Date(s.date).toLocaleString(), subject: s.subject, duration: s.duration });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=weekly-report.xlsx');
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    next(err);
  }
};
