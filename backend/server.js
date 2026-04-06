require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// 🔥 MONGODB CONNECTION (THIS IS MISSING / NOT RUNNING)
mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log("✅ MongoDB connected");
    })
    .catch((err) => {
        console.error("❌ MongoDB connection error:", err.message);
    });

const { errorHandler } = require("./middlewares/error");

// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/goals", require("./routes/goalRoutes"));
app.use("/api/sessions", require("./routes/sessionRoutes"));
app.use("/api/profile", require("./routes/profileRoutes"));
app.use("/api/analytics", require("./routes/analyticsRoutes"));
// New feature routes
app.use('/api/ai', require('./routes/aiRoutes'));
app.use('/api/pomodoro', require('./routes/pomodoroRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use('/api/timetable', require('./routes/timetableRoutes'));
app.use('/api/exams', require('./routes/examRoutes'));
app.use('/api/notes', require('./routes/noteRoutes'));

// Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});
