const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const Resume = require('../models/Resume');

const googleClient = new OAuth2Client();

// Generate JWT Helper
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
};

// Format public user payload consistently across auth endpoints
const formatUserPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  profilePicture: user.profilePicture || '',
  authProvider: user.authProvider || 'local',
});

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    // Validation
    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    // Password length validation
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    // Confirm password check
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check duplicate email
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      if (!userExists.password && userExists.authProvider === 'google') {
        return res.status(400).json({
          success: false,
          message: 'An account with this email already exists via Google Sign-In. Please sign in with Google.',
        });
      }
      return res.status(400).json({ success: false, message: 'User already exists with this email.' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Store user in database
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      authProvider: 'local',
    });

    if (user) {
      res.status(201).json({
        success: true,
        message: 'Registration successful.',
        token: generateToken(user._id),
        user: formatUserPayload(user),
      });
    } else {
      res.status(400).json({ success: false, message: 'Invalid user data.' });
    }

  } catch (error) {
    console.error('Registration Controller Error:', error);
    res.status(500).json({ success: false, message: 'Server Error during registration.' });
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password.' });
    }

    // Find user
    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (!user.password) {
      return res.status(401).json({
        success: false,
        message: 'This account uses Google Sign-In. Please continue with Google or use Forgot Password to set a password.',
      });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token: generateToken(user._id),
      user: formatUserPayload(user),
    });

  } catch (error) {
    console.error('Login Controller Error:', error);
    res.status(500).json({ success: false, message: 'Server Error during login.' });
  }
};

// @desc    Get user profile data
// @route   GET /api/auth/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    // Calculate total analyses count
    const totalAnalyses = await Resume.countDocuments({ user: req.user.id });

    res.status(200).json({
      success: true,
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        profilePicture: user.profilePicture || '',
        authProvider: user.authProvider || 'local',
        createdAt: user.createdAt,
        totalAnalyses,
      },
    });

  } catch (error) {
    console.error('Profile Controller Error:', error);
    res.status(500).json({ success: false, message: 'Server Error retrieving profile.' });
  }
};

// @desc    Request password reset (Forgot Password)
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: 'Please enter your email.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ success: false, message: 'No account found with this email.' });
    }

    // Generate random 6-digit reset PIN
    const resetPin = Math.floor(100000 + Math.random() * 900000).toString();

    // Store PIN and expiration date (10 minutes)
    user.resetPasswordToken = resetPin;
    user.resetPasswordExpires = Date.now() + 10 * 60 * 1000;
    await user.save();

    // Log the PIN to console (simulating sending it to the user's email)
    console.log('\n=============================================');
    console.log(`[PASSWORD RESET PIN FOR ${email}]: ${resetPin}`);
    console.log('=============================================\n');

    res.status(200).json({
      success: true,
      message: 'Password reset code has been sent. Please check your console.',
    });

  } catch (error) {
    console.error('Forgot Password Error:', error);
    res.status(500).json({ success: false, message: 'Server Error during forgot password request.' });
  }
};

// @desc    Reset password using token
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res) => {
  try {
    const { email, token, newPassword, confirmPassword } = req.body;

    if (!email || !token || !newPassword || !confirmPassword) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    // Find user by email and matching token, and check if token is not expired
    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({
      email: normalizedEmail,
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset code.' });
    }

    // Hash the new password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    user.authProvider = user.googleId ? 'both' : 'local';

    // Clear reset password fields
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password reset successful. You can now login with your new password.',
    });

  } catch (error) {
    console.error('Reset Password Error:', error);
    res.status(500).json({ success: false, message: 'Server Error during password reset.' });
  }
};

// @desc    Authenticate or register user via Google OAuth ID Token
// @route   POST /api/auth/google
// @access  Public
const googleAuth = async (req, res) => {
  try {
    const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (!clientId || clientId.includes('your_google_client_id')) {
      return res.status(503).json({
        success: false,
        message: 'Google authentication is not configured on the server.',
      });
    }

    const idToken = req.body?.idToken || req.body?.credential;
    if (!idToken || typeof idToken !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Google ID token is required.',
      });
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch (verifyErr) {
      console.warn('Google ID token verification failed:', verifyErr.message);
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired Google authentication token. Please try again.',
      });
    }

    if (!payload || !payload.sub || !payload.email) {
      return res.status(401).json({
        success: false,
        message: 'Could not verify your Google account details.',
      });
    }

    if (payload.email_verified !== true) {
      return res.status(403).json({
        success: false,
        message: 'Your Google email address is not verified. Please verify your email with Google and try again.',
      });
    }

    const googleId = String(payload.sub);
    const verifiedEmail = String(payload.email).trim().toLowerCase();
    const googleName = (payload.name && String(payload.name).trim()) || verifiedEmail.split('@')[0];
    const googlePicture = payload.picture ? String(payload.picture).trim() : '';

    // 1. Check existing user by verified Google ID (Scenario B)
    let user = await User.findOne({ googleId });
    let isNewUser = false;

    if (user) {
      // Optionally fill profile picture if missing without overwriting user-edited info
      if (!user.profilePicture && googlePicture) {
        user.profilePicture = googlePicture;
        await user.save();
      }
    } else {
      // 2. Check existing user by verified email address (Scenario C)
      user = await User.findOne({ email: verifiedEmail });

      if (user) {
        if (user.googleId && user.googleId !== googleId) {
          return res.status(409).json({
            success: false,
            message: 'An account conflict occurred for this email address.',
          });
        }

        // Safely link Google identity to existing account without overwriting existing password or name
        user.googleId = googleId;
        if (!user.profilePicture && googlePicture) {
          user.profilePicture = googlePicture;
        }
        user.authProvider = user.password ? 'both' : 'google';
        await user.save();
      } else {
        // 3. Create new Google-authenticated user (Scenario A)
        isNewUser = true;
        user = await User.create({
          name: googleName,
          email: verifiedEmail,
          googleId,
          profilePicture: googlePicture,
          authProvider: 'google',
        });
      }
    }

    return res.status(isNewUser ? 201 : 200).json({
      success: true,
      message: isNewUser ? 'Account created successfully with Google.' : 'Login successful.',
      isNewUser,
      token: generateToken(user._id),
      user: formatUserPayload(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email or Google profile already exists. Please try signing in again.',
      });
    }
    console.error('Google Auth Controller Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to complete Google authentication right now. Please try again.',
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
  googleAuth,
  getUserProfile,
  forgotPassword,
  resetPassword,
};
