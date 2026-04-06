const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { protect } = require("../middlewares/auth");
const {
    uploadNote,
    getNotes,
    deleteNote,
    updateNote,
    regenerateStudyKit,
} = require("../controllers/noteController");

// Configure multer storage
const uploadDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const allowedFileTypes = new Set([
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/jpg',
    'image/webp',
]);

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const isPdf = extension === '.pdf';
        const isImage = file.mimetype.startsWith('image/');

        if (isPdf || isImage || allowedFileTypes.has(file.mimetype)) {
            return cb(null, true);
        }

        return cb(new Error('Only PDF and image files are supported.'));
    },
});

router.post("/upload", protect, upload.single("notesFile"), uploadNote);
router.get("/", protect, getNotes);
router.post("/:id/study-kit", protect, regenerateStudyKit);
router.delete("/:id", protect, deleteNote);
router.put("/:id", protect, updateNote);

module.exports = router;
