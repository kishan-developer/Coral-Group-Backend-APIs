const asyncHandler = require("express-async-handler");
const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");
const BrochureRequest = require("../model/BrochureRequest.model");
const ActivityLog = require("../model/ActivityLog.model");
const Notification = require("../model/Notification.model");
const User = require("../model/User.model");

// Email configuration
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASSWORD,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });
};




const SITE_URL = process.env.SITE_URL || "http://localhost:3000";
const API_BASE_URL = process.env.API_BASE_URL || "http://localhost:2000";
const LOGO_URL = "cid:coral-logo";

// Brochure download URLs (Google Drive)
const BROCHURE_URLS = {
  "coral-skyline": "https://drive.google.com/uc?export=download&id=1IVD8q__Io08TimlRurNrIQgsMhhsEOCJ",
  "coral-studios": "https://drive.google.com/uc?export=download&id=1gz_gOW2VrNpEwvyMUqUuXtmJyGCZB34R",
  "coral-garden": "https://drive.google.com/uc?export=download&id=1IVD8q__Io08TimlRurNrIQgsMhhsEOCJ",
};

// User Email Template
const getUserEmailTemplate = (variables) => {
  const { NAME, BROCHURE_TITLE, EMAIL, PHONE, ADDRESS, PROJECT_TYPE, BUDGET_ROW, MESSAGE_ROW, BROCHURE_DOWNLOAD_URL } = variables;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Brochure Request Confirmation</title>
</head>
<body style="margin:0;padding:0;background-color:#0a0a0a;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0a0a0a;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;border-radius:20px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.6);">

        <!-- Header with Logo -->
        <tr>
          <td style="background:linear-gradient(135deg,#94cb3d 0%,#7ab532 50%,#5a8a1a 100%);padding:45px 40px;text-align:center;position:relative;">
            <img src="${LOGO_URL}" alt="Coral Group" width="180" style="display:block;margin:0 auto 16px;max-width:180px;" />
            <p style="color:rgba(0,0,0,0.7);margin:8px 0 0;font-size:13px;letter-spacing:2px;text-transform:uppercase;font-weight:600;">Premium Real Estate Developers</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="background-color:#141414;padding:45px 40px;">
            <h2 style="color:#ffffff;margin:0 0 12px;font-size:24px;font-weight:700;">Thank You, ${NAME}!</h2>
            <p style="color:#b0b0b0;font-size:15px;line-height:1.7;margin:0 0 28px;">
              Your brochure request for <strong style="color:#94cb3d;">${BROCHURE_TITLE}</strong> has been successfully received. Our team will contact you shortly.
            </p>

            <!-- Details Card -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#1f1f1f;border-radius:12px;margin-bottom:32px;overflow:hidden;border:1px solid #2a2a2a;">
              <tr>
                <td style="background:linear-gradient(135deg,#94cb3d 0%,#7ab532 100%);padding:16px 24px;">
                  <p style="color:#000000;font-size:13px;font-weight:800;letter-spacing:1px;text-transform:uppercase;margin:0;">📋 Request Details</p>
                </td>
              </tr>
              <tr>
                <td style="padding:24px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="color:#707070;font-size:13px;padding:10px 0;width:40%;border-bottom:1px solid #2a2a2a;">Brochure</td>
                      <td style="color:#ffffff;font-size:14px;padding:10px 0;border-bottom:1px solid #2a2a2a;font-weight:600;">${BROCHURE_TITLE}</td>
                    </tr>
                    <tr>
                      <td style="color:#707070;font-size:13px;padding:10px 0;border-bottom:1px solid #2a2a2a;">Email</td>
                      <td style="color:#ffffff;font-weight:600;font-style:italic;font-size:14px;padding:10px 0;border-bottom:1px solid #2a2a2a;">${EMAIL}</td>
                    </tr>
                    <tr>
                      <td style="color:#707070;font-size:13px;padding:10px 0;border-bottom:1px solid #2a2a2a;">Phone</td>
                      <td style="color:#ffffff;font-size:14px;padding:10px 0;border-bottom:1px solid #2a2a2a;">${PHONE}</td>
                    </tr>
                    <tr>
                      <td style="color:#707070;font-size:13px;padding:10px 0;border-bottom:1px solid #2a2a2a;">Address</td>
                      <td style="color:#ffffff;font-size:14px;padding:10px 0;border-bottom:1px solid #2a2a2a;">${ADDRESS}</td>
                    </tr>
                    <tr>
                      <td style="color:#707070;font-size:13px;padding:10px 0;border-bottom:1px solid #2a2a2a;">Project Type</td>
                      <td style="color:#94cb3d;font-size:14px;padding:10px 0;border-bottom:1px solid #2a2a2a;font-weight:600;text-transform:uppercase;">${PROJECT_TYPE}</td>
                    </tr>
                    ${BUDGET_ROW}
                    ${MESSAGE_ROW}
                  </table>
                </td>
              </tr>
            </table>

            <p style="color:#888888;font-size:14px;line-height:1.7;margin:0 0 32px;">
              You can view or download the brochure directly. Our executive will reach out to you for a personalized consultation to help you find your dream property.
            </p>

            <!-- CTA Button -->
            <table cellpadding="0" cellspacing="0" style="margin:0 auto 36px;">
              <tr>
                <td style="background:linear-gradient(135deg,#94cb3d,#7ab532);border-radius:10px;padding:16px 40px;text-align:center;box-shadow:0 4px 20px rgba(148,203,61,0.3);">
                  <a href="${BROCHURE_DOWNLOAD_URL}" style="color:#000000;font-size:16px;font-weight:700;text-decoration:none;display:block;">Download Brochure →</a>
                </td>
              </tr>
            </table>

            <!-- Contact Info -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#1a1a1a;border-radius:10px;padding:20px;">
              <tr>
                <td align="center">
                  <p style="color:#ffffff;font-size:16px;margin:0 0 8px;">Need immediate assistance?</p>
                  <p style="color:#ffffff;font-size:16px;margin:0;font-weight:600;">📞 (+91) 780-000-0097</p>
                  <p style="color:#ffffff;font-size:16px;margin:4px 0 0;font-weight:600;">✉️ info@coral-group.in</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background-color:#0f0f0f;padding:28px 40px;text-align:center;border-top:1px solid #1f1f1f;">
            <p style="color:#ffffff;font-size:10px;margin:0;">© 2026 Coral Group. All rights reserved.</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

// Admin Email Template
const getAdminEmailTemplate = (variables) => {
  const { NAME, EMAIL, PHONE, ADDRESS, PROJECT_TYPE, BUDGET_ROW, MESSAGE_ROW, BROCHURE_TITLE, BROCHURE_TYPE, TIMESTAMP, BROCHURE_DOWNLOAD_URL } = variables;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Brochure Lead</title>
</head>
<body style="margin:0;padding:0;background-color:#0a0a0a;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0a0a0a;padding:40px 0;">
    <tr><td align="center">
      <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;border-radius:20px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.6);">

        <!-- Header with Logo -->
        <tr>
          <td style="background:linear-gradient(135deg,#1a1a1a 0%,#2a2a2a 100%);padding:32px 40px;border-bottom:3px solid #94cb3d;">
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td>
                  <img src="${LOGO_URL}" alt="Coral Group" width="140" style="display:block;max-width:140px;" />
                </td>
                <td align="right">
                  <div style="background:linear-gradient(135deg,#94cb3d 0%,#7ab532 100%);color:#000000;font-size:12px;font-weight:800;padding:10px 20px;border-radius:25px;text-transform:uppercase;letter-spacing:1px;box-shadow:0 4px 15px rgba(148,203,61,0.4);">
                     New Lead
                  </div>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Alert Banner -->
        <tr>
          <td style="background:linear-gradient(90deg,#94cb3d 0%,#7ab532 100%);padding:20px 40px;text-align:center;">
            <h2 style="color:#000000;margin:0;font-size:20px;font-weight:800;letter-spacing:-0.5px;">New Brochure Request — Action Required</h2>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="background-color:#141414;padding:40px;">
            <p style="color:#a0a0a0;font-size:14px;margin:0 0 28px;">
              A new brochure request has been submitted on <strong style="color:#94cb3d;">${TIMESTAMP}</strong>
            </p>

            <!-- Lead Details Card -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#1f1f1f;border-radius:12px;margin-bottom:28px;overflow:hidden;border:1px solid #2a2a2a;">
              <tr>
                <td style="background:linear-gradient(135deg,#94cb3d 0%,#7ab532 100%);padding:18px 24px;">
                  <p style="color:#000000;font-size:13px;font-weight:800;letter-spacing:1px;text-transform:uppercase;margin:0;">👤 Lead Information</p>
                </td>
              </tr>
              <tr>
                <td style="padding:24px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="color:#606060;font-size:13px;padding:12px 0;border-bottom:1px solid #2a2a2a;width:35%;">Name</td>
                      <td style="color:#ffffff;font-size:14px;padding:12px 0;border-bottom:1px solid #2a2a2a;font-weight:600;">${NAME}</td>
                    </tr>
                    <tr>
                      <td style="color:#606060;font-size:13px;padding:12px 0;border-bottom:1px solid #2a2a2a;">Email</td>
                      <td style="color:#94cb3d;font-size:14px;padding:12px 0;border-bottom:1px solid #2a2a2a;">
                        <a href="mailto:${EMAIL}" style="color:#94cb3d;text-decoration:none;font-weight:600;">${EMAIL}</a>
                      </td>
                    </tr>
                    <tr>
                      <td style="color:#606060;font-size:13px;padding:12px 0;border-bottom:1px solid #2a2a2a;">Phone</td>
                      <td style="color:#94cb3d;font-size:14px;padding:12px 0;border-bottom:1px solid #2a2a2a;">
                        <a href="tel:${PHONE}" style="color:#94cb3d;text-decoration:none;font-weight:600;">${PHONE}</a>
                      </td>
                    </tr>
                    <tr>
                      <td style="color:#606060;font-size:13px;padding:12px 0;border-bottom:1px solid #2a2a2a;">Address</td>
                      <td style="color:#ffffff;font-size:14px;padding:12px 0;border-bottom:1px solid #2a2a2a;">${ADDRESS}</td>
                    </tr>
                    <tr>
                      <td style="color:#606060;font-size:13px;padding:12px 0;border-bottom:1px solid #2a2a2a;">Project Type</td>
                      <td style="color:#94cb3d;font-size:14px;padding:12px 0;border-bottom:1px solid #2a2a2a;font-weight:600;text-transform:uppercase;">${PROJECT_TYPE}</td>
                    </tr>
                    ${BUDGET_ROW}
                    <tr>
                      <td style="color:#606060;font-size:13px;padding:12px 0;border-bottom:1px solid #2a2a2a;">Brochure</td>
                      <td style="color:#ffffff;font-size:14px;padding:12px 0;border-bottom:1px solid #2a2a2a;">${BROCHURE_TITLE}</td>
                    </tr>
                    <tr>
                      <td style="color:#606060;font-size:13px;padding:12px 0;border-bottom:1px solid #2a2a2a;">Brochure Type</td>
                      <td style="color:#ffffff;font-size:14px;padding:12px 0;border-bottom:1px solid #2a2a2a;">${BROCHURE_TYPE}</td>
                    </tr>
                    ${MESSAGE_ROW}
                  </table>
                </td>
              </tr>
            </table>

            <!-- Action Alert -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:linear-gradient(135deg,rgba(148,203,61,0.1) 0%,rgba(122,181,50,0.1) 100%);border:2px solid #94cb3d;border-radius:12px;padding:20px;">
              <tr>
                <td align="center">
                  <p style="color:#94cb3d;font-size:15px;margin:0 0 8px;font-weight:700;">⚡ Follow Up Required</p>
                  <p style="color:#b0b0b0;font-size:13px;margin:0;">Please contact this lead <strong style="color:#ffffff;">within 24 hours</strong> for best conversion rate.</p>
                </td>
              </tr>
            </table>

            <!-- Quick Actions -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:28px;">
              <tr>
                <td align="center">
                  <a href="${BROCHURE_DOWNLOAD_URL}" style="display:inline-block;background:#94cb3d;color:#000000;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600;margin:0 4px;border:1px solid #94cb3d;">
                    📄 Download Brochure
                  </a>
                  <a href="mailto:${EMAIL}" style="display:inline-block;background:#2a2a2a;color:#94cb3d;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600;margin:0 4px;border:1px solid #3a3a3a;">
                    📧 Reply via Email
                  </a>
                  <a href="tel:${PHONE}" style="display:inline-block;background:#2a2a2a;color:#94cb3d;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600;margin:0 4px;border:1px solid #3a3a3a;">
                    📞 Call Now
                  </a>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background-color:#0f0f0f;padding:24px 40px;text-align:center;border-top:1px solid #1f1f1f;">
            <p style="color:#404040;font-size:11px;margin:0;">Coral Group Internal Notification System</p>
            <p style="color:#303030;font-size:10px;margin:4px 0 0;">coral-group.in | ${TIMESTAMP}</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
};

// Submit brochure request
exports.submitBrochureRequest = asyncHandler(async (req, res) => {
  const { name, email, phone, address, message, budget, projectType, brochureType, brochureTitle } = req.body;

  // Validate required fields
  if (!name || !email || !phone || !address || !projectType || !brochureType || !brochureTitle) {
    return res.status(400).json({
      success: false,
      message: "Please provide all required fields",
    });
  }

  // Save to database
  const brochureRequest = await BrochureRequest.create({
    name,
    email,
    phone,
    address,
    message,
    budget,
    projectType,
    brochureType,
    brochureTitle,
  });

  // Create notification for admins and managers
  try {
    const adminsAndManagers = await User.find({ role: { $in: ['admin', 'manager', 'super_admin'] } });
    const notificationPromises = adminsAndManagers.map(user => {
      return createNotification(
        user._id,
        'New Brochure Download',
        `${name} has downloaded the ${brochureTitle} brochure`,
        'brochure',
        `/admin/brochure`,
        brochureRequest._id,
        'BrochureRequest'
      );
    });
    await Promise.all(notificationPromises);
  } catch (error) {
    console.error("Error creating notifications:", error);
  }

  // Respond to client immediately after DB save
  res.status(200).json({
    success: true,
    message: "Brochure request submitted successfully. Please check your email for confirmation.",
    data: {
      _id: brochureRequest._id,
      name,
      email,
      phone,
      address,
      message,
      budget,
      projectType,
      brochureType,
      brochureTitle,
    },
  });

  

  // Send emails in background (non-blocking - won't affect client response)
  if (!process.env.SMTP_USER || !process.env.SMTP_PASSWORD) {
    console.warn("Email credentials not set (SMTP_USER / SMTP_PASSWORD). Skipping email send.");
    return;
  }

  const transporter = createTransporter();

  // Get brochure download URL based on brochureType
  const brochureDownloadUrl = BROCHURE_URLS[brochureType] || BROCHURE_URLS["coral-skyline"];

  // Prepare template variables
  const budgetRow = budget ? `<tr><td style="color:#606060;font-size:13px;padding:12px 0;border-bottom:1px solid #2a2a2a;">Budget</td><td style="color:#94cb3d;font-size:14px;padding:12px 0;border-bottom:1px solid #2a2a2a;font-weight:600;">${budget}</td></tr>` : '';
  const messageRow = message ? `<tr><td style="color:#606060;font-size:13px;padding:12px 0;vertical-align:top;">Message</td><td style="color:#ffffff;font-size:14px;padding:12px 0;">${message}</td></tr>` : '';

  const userMailHtml = getUserEmailTemplate({
    NAME: name,
    BROCHURE_TITLE: brochureTitle,
    EMAIL: email,
    PHONE: phone,
    ADDRESS: address,
    PROJECT_TYPE: projectType.toUpperCase(),
    BUDGET_ROW: budgetRow,
    MESSAGE_ROW: messageRow,
    BROCHURE_DOWNLOAD_URL: brochureDownloadUrl
  });

  const adminMailHtml = getAdminEmailTemplate({
    NAME: name,
    EMAIL: email,
    PHONE: phone,
    ADDRESS: address,
    PROJECT_TYPE: projectType.toUpperCase(),
    BUDGET_ROW: budgetRow,
    MESSAGE_ROW: messageRow,
    BROCHURE_TITLE: brochureTitle,
    BROCHURE_TYPE: brochureType,
    TIMESTAMP: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
    BROCHURE_DOWNLOAD_URL: brochureDownloadUrl
  });

  const userMailOptions = {
    from: `"Coral Group" <${process.env.SMTP_USER}>`,
    to: email,
    subject: `Your ${brochureTitle} Brochure Request - Coral Group`,
    html: userMailHtml,
    attachments: [
      {
        filename: 'CORALGREEN.JPG',
        path: path.join(__dirname, '../image/CORALGREEN.JPG'),
        cid: 'coral-logo'
      }
    ]
  };

  const adminMailOptions = {
    from: `"Coral Group Website" <${process.env.SMTP_USER}>`,
    to: process.env.ADMIN_EMAIL || "info@coral-group.in",
    replyTo: `"${name}" <${email}>`,
    subject: `New Brochure Lead: ${name} — ${brochureTitle}`,
    html: adminMailHtml,
    attachments: [
      {
        filename: 'CORALGREEN.JPG',
        path: path.join(__dirname, '../image/CORALGREEN.JPG'),
        cid: 'coral-logo'
      }
    ]
  };

  Promise.all([
    transporter.sendMail(userMailOptions),
    transporter.sendMail(adminMailOptions),
  ]).then(() => {
    console.log(`Emails sent successfully for brochure request: ${email}`);
  }).catch((emailError) => {
    console.error("Email sending failed:", emailError.message);
  });
});

// Helper function to log activity
const logActivity = async (userId, userName, action, entity, entityId, description, ipAddress, userAgent) => {
  try {
    await ActivityLog.create({
      userId,
      userName,
      action,
      entity,
      entityId,
      description,
      ipAddress,
      userAgent
    });
  } catch (error) {
    console.error("Error logging activity:", error);
  }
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

// @desc    Get all brochure requests
// @route   GET /api/v1/brochure
// @access  Private (Admin/Manager)
exports.getBrochureRequests = asyncHandler(async (req, res) => {
  const { status, brochureType, page = 1, limit = 10 } = req.query;

  let filter = {};

  if (status) filter.status = status;
  if (brochureType) filter.brochureType = brochureType;

  const skip = (page - 1) * limit;

  const requests = await BrochureRequest.find(filter)
    .sort("-createdAt")
    .skip(skip)
    .limit(parseInt(limit));

  const total = await BrochureRequest.countDocuments(filter);

  res.status(200).json({
    success: true,
    count: requests.length,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
    data: requests
  });
});

// @desc    Get single brochure request
// @route   GET /api/v1/brochure/:id
// @access  Private (Admin/Manager)
exports.getBrochureRequest = asyncHandler(async (req, res) => {
  const request = await BrochureRequest.findById(req.params.id);

  if (!request) {
    return res.status(404).json({
      success: false,
      message: "Brochure request not found"
    });
  }

  res.status(200).json({
    success: true,
    data: request
  });
});

// @desc    Update brochure request status
// @route   PATCH /api/v1/brochure/:id
// @access  Private (Admin/Manager)
exports.updateBrochureRequest = asyncHandler(async (req, res) => {
  const { status, notes, downloaded } = req.body;
  let request = await BrochureRequest.findById(req.params.id);

  if (!request) {
    return res.status(404).json({
      success: false,
      message: "Brochure request not found"
    });
  }

  if (status) request.status = status;
  if (notes) request.notes = notes;
  if (downloaded !== undefined) {
    request.downloaded = downloaded;
    request.downloadedAt = downloaded ? new Date() : null;
  }

  await request.save();

  // Log activity
  await logActivity(
    req.user._id,
    `${req.user.firstName} ${req.user.lastName}`,
    "update",
    "BrochureRequest",
    request._id,
    `Updated brochure request for ${request.name}`,
    req.ip,
    req.get("user-agent")
  );

  res.status(200).json({
    success: true,
    data: request
  });
});

// @desc    Delete brochure request
// @route   DELETE /api/v1/brochure/:id
// @access  Private (Admin/Superadmin)
exports.deleteBrochureRequest = asyncHandler(async (req, res) => {
  const request = await BrochureRequest.findById(req.params.id);

  if (!request) {
    return res.status(404).json({
      success: false,
      message: "Brochure request not found"
    });
  }

  await request.deleteOne();

  // Log activity
  await logActivity(
    req.user._id,
    `${req.user.firstName} ${req.user.lastName}`,
    "delete",
    "BrochureRequest",
    request._id,
    `Deleted brochure request for ${request.name}`,
    req.ip,
    req.get("user-agent")
  );

  res.status(200).json({
    success: true,
    message: "Brochure request deleted successfully"
  });
});

// @desc    Get brochure statistics
// @route   GET /api/v1/brochure/stats
// @access  Private (Admin/Manager)
exports.getBrochureStats = asyncHandler(async (req, res) => {
  const stats = await BrochureRequest.aggregate([
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
        contacted: { $sum: { $cond: [{ $eq: ["$status", "contacted"] }, 1, 0] } },
        converted: { $sum: { $cond: [{ $eq: ["$status", "converted"] }, 1, 0] } },
        closed: { $sum: { $cond: [{ $eq: ["$status", "closed"] }, 1, 0] } },
        downloaded: { $sum: { $cond: [{ $eq: ["$downloaded", true] }, 1, 0] } }
      }
    }
  ]);

  const byBrochureType = await BrochureRequest.aggregate([
    {
      $group: {
        _id: "$brochureType",
        count: { $sum: 1 }
      }
    }
  ]);

  const byProjectType = await BrochureRequest.aggregate([
    {
      $group: {
        _id: "$projectType",
        count: { $sum: 1 }
      }
    }
  ]);

  res.status(200).json({
    success: true,
    data: {
      overview: stats[0] || {},
      byBrochureType,
      byProjectType
    }
  });
});

// @desc    Export brochure requests to CSV
// @route   GET /api/v1/brochure/export
// @access  Private (Admin/Manager)
exports.exportBrochureRequests = asyncHandler(async (req, res) => {
  const { status, brochureType } = req.query;

  let filter = {};
  if (status) filter.status = status;
  if (brochureType) filter.brochureType = brochureType;

  const requests = await BrochureRequest.find(filter).sort("-createdAt");

  const csvHeader = "Name,Email,Phone,Address,Project Type,Brochure Type,Brochure Title,Status,Downloaded,Downloaded At,Notes,Created At\n";
  const csvRows = requests.map(req => {
    return [
      `"${req.name}"`,
      `"${req.email}"`,
      `"${req.phone}"`,
      `"${req.address}"`,
      `"${req.projectType}"`,
      `"${req.brochureType}"`,
      `"${req.brochureTitle}"`,
      `"${req.status}"`,
      req.downloaded ? "Yes" : "No",
      req.downloadedAt ? req.downloadedAt.toISOString() : "",
      `"${req.notes || ''}"`,
      req.createdAt.toISOString()
    ].join(",");
  });

  const csvContent = csvHeader + csvRows.join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename=brochure-requests-${Date.now()}.csv`);
  res.send(csvContent);
});
