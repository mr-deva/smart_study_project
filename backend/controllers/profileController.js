const User = require('../models/User');

// @desc    Get user profile
// @route   GET /api/profile
// @access  Private
const getProfile = async (req, res) => {
    res.status(200).json({
        success: true,
        data: req.user
    });
};

// @desc    Update academic details and preferences
// @route   PUT /api/profile
// @access  Private
const updateProfile = async (req, res, next) => {
    const { academicDetails, preferences } = req.body;

    const user = await User.findById(req.user._id);

    if (user) {
        if (academicDetails) user.academicDetails = academicDetails;
        if (preferences) user.preferences = preferences;

        const updatedUser = await user.save();
        res.status(200).json({
            success: true,
            data: updatedUser
        });
    } else {
        res.status(404);
        return next(new Error('User not found'));
    }
};

module.exports = {
    getProfile,
    updateProfile,
};
