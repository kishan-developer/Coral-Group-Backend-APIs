const asyncHandler = require("express-async-handler");
const User = require("../model/User.model");
const Notification = require("../model/Notification.model");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
require("dotenv").config();

// Generate OTP (cryptographically secure)
const generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

// Send OTP Email
const sendOTPEmail = async (email, otp) => {
    const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: false,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD,
        },
    });

    const mailOptions = {
        from: process.env.ADMIN_EMAIL,
        to: email,
        subject: 'Email Verification - Coral Group Admin',
        html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #94cb3d;">Email Verification</h2>
                <p>Your verification code is:</p>
                <div style="background: #f5f5f5; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
                    ${otp}
                </div>
                <p>This code will expire in 10 minutes.</p>
                <p>If you didn't request this code, please ignore this email.</p>
            </div>
        `,
    };

    await transporter.sendMail(mailOptions);
};

// Generate Tokens
const generateTokens = async (userId) => {
    const user = await User.findById(userId);
    const token = user.generateToken();
    const refreshToken = user.generateRefreshToken();
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });
    return { token, refreshToken };
};

// Helper function to create notification
const createNotification = async (userId, title, message, type, link, entityId, entityType) => {
    try {
        await Notification.create({
            userId,
            title,
            message,
            type: type || 'info',
            link,
            entityId,
            entityType
        });
    } catch (error) {
        console.error("Error creating notification:", error);
    }
};

// @desc    Register new user
// @route   POST /api/v1/auth/register
// @access  Public
exports.registerUser = asyncHandler(async (req, res) => {
    const { firstName, lastName, email, phone, password, designation, department } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
        return res.status(400).json({ success: false, message: "User already exists" });
    }

    const user = await User.create({
        firstName,
        lastName,
        email,
        phone,
        password,
        role: "user",
        designation,
        department,
        isEmailVerified: false
    });

    const { token, refreshToken } = await generateTokens(user._id);

    // Generate and send OTP
    const otp = generateOTP();
    user.otp = otp;
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save({ validateBeforeSave: false });

    try {
        await sendOTPEmail(email, otp);
    } catch (error) {
        console.error('Error sending OTP email:', error);
    }

    res.status(201).json({
        success: true,
        message: "User registered successfully. Please verify your email.",
        token,
        user: {
            _id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            designation: user.designation,
            department: user.department,
            avatar: user.avatar,
            isAdmin: user.isAdmin,
            isActive: user.isActive,
            isEmailVerified: user.isEmailVerified,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        }
    });
});

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
exports.login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: "Please provide email and password" });
    }

    const user = await User.findOne({ email });
    if (!user) {
        return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
        return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const { token, refreshToken } = await generateTokens(user._id);

    const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    };

    res.cookie("token", token, cookieOptions);
    res.cookie("refreshToken", refreshToken, cookieOptions);

    // Update last login
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    // Create notification for admins about new user login
    try {
        const adminsAndManagers = await User.find({ role: { $in: ['admin', 'manager', 'super_admin'] } });
        const notificationPromises = adminsAndManagers.map(adminUser => {
            return createNotification(
                adminUser._id,
                'New User Login',
                `${user.firstName} ${user.lastName} (${user.role}) has logged in`,
                'user',
                `/admin/users`,
                user._id,
                'User'
            );
        });
        await Promise.all(notificationPromises);
    } catch (error) {
        console.error("Error creating notifications:", error);
    }

    res.status(200).json({
        success: true,
        message: `Welcome back, ${user.firstName}`,
        token,
        user: {
            _id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            designation: user.designation,
            department: user.department,
            avatar: user.avatar,
            isAdmin: user.isAdmin,
            isActive: user.isActive,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        }
    });
});

// @desc    Logout user
// @route   GET /api/v1/auth/logout
// @access  Private
exports.logoutUser = asyncHandler(async (req, res) => {
    res.cookie("token", "none", {
        expires: new Date(Date.now() + 10 * 1000),
        httpOnly: true,
    });

    res.status(200).json({
        success: true,
        message: "User logged out successfully"
    });
});

// @desc    Get current user profile
// @route   GET /api/v1/auth/me
// @access  Private
exports.getMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id).populate("assignedVerticals");
    res.status(200).json({
        success: true,
        data: {
            _id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            designation: user.designation,
            department: user.department,
            avatar: user.avatar,
            isAdmin: user.isAdmin,
            isActive: user.isActive,
            isEmailVerified: user.isEmailVerified,
            assignedVerticals: user.assignedVerticals,
            lastLogin: user.lastLogin,
            targets: user.targets,
            performance: user.performance,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        }
    });
});

// @desc    Verify OTP
// @route   POST /api/v1/auth/verify-otp
// @access  Private
exports.verifyOTP = asyncHandler(async (req, res) => {
    const { email, otp } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.isEmailVerified) {
        return res.status(400).json({ success: false, message: "Email already verified" });
    }

    if (user.otp !== otp) {
        return res.status(400).json({ success: false, message: "Invalid OTP" });
    }

    if (user.otpExpires < new Date()) {
        return res.status(400).json({ success: false, message: "OTP has expired" });
    }

    user.isEmailVerified = true;
    user.otp = undefined;
    user.otpExpires = undefined;
    await user.save();

    res.status(200).json({
        success: true,
        message: "Email verified successfully"
    });
});

// @desc    Resend OTP
// @route   POST /api/v1/auth/resend-otp
// @access  Private
exports.resendOTP = asyncHandler(async (req, res) => {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.isEmailVerified) {
        return res.status(400).json({ success: false, message: "Email already verified" });
    }

    const otp = generateOTP();
    user.otp = otp;
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save({ validateBeforeSave: false });

    try {
        await sendOTPEmail(email, otp);
    } catch (error) {
        console.error('Error sending OTP email:', error);
        return res.status(500).json({ success: false, message: "Failed to send OTP" });
    }

    res.status(200).json({
        success: true,
        message: "OTP sent successfully"
    });
});
