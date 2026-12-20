const User = require("../models/User");
const Invitation = require("../models/Invitation");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const bcrypt = require("bcryptjs");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// =========================
// GET TEAM MEMBERS
// =========================
exports.getMembers = async (req, res) => {
  try {
    const users = await User.find({}, "-password");
    const formatted = users.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      department: "Engineering",
      lastActive: "Today",
      status: "active",
    }));
    res.json(formatted);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch members" });
  }
};

// =========================
// GET INVITATIONS
// =========================
exports.getInvitations = async (req, res) => {
  try {
    const invites = await Invitation.find({ accepted: { $ne: true } });
    res.json(invites);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch invites" });
  }
};

// =========================
// SEND INVITE
// =========================
exports.sendInvite = async (req, res) => {
  const { email, role } = req.body;

  try {
    // Generate a unique token
    const token = crypto.randomBytes(20).toString("hex");

    // Create the invitation in DB
    const invite = await Invitation.create({
      email,
      role,
      invitedBy: req.user.id,
      expires: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days
      token,
    });

    // Nodemailer transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // Invite link opens the frontend password setup page
    const protocol =
      req.headers["x-forwarded-proto"] || req.protocol || "https";
    const host = req.get("host");
    const frontendUrl = (
      process.env.FRONTEND_URL ||
      req.get("origin") ||
      `${protocol}://${host}`
    )
      .split(",")[0]
      .trim()
      .replace(/\/+$/, "");
    const acceptLink = `${frontendUrl}/accept-invite/${token}`;

    // Mail content
    const mailOptions = {
      from: `"ToggleNest Team" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "You are invited to join a team!",
      html: `
        <p>Hello,</p>
        <p>${req.user.email} has invited you to join their team on ToggleNest.</p>
        <p>Role: <b>${role}</b></p>
        <p>Click the button below to accept the invite:</p>
        <a href="${acceptLink}" 
           style="display:inline-block;padding:10px 20px;background:#007bff;color:#fff;text-decoration:none;border-radius:5px;">
           Accept Invite
        </a>
        <p>This invite will expire in 14 days.</p>
      `,
    };

    // Send email
    await transporter.sendMail(mailOptions);

    res.status(201).json({ message: "Invite sent", invite });
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: "Failed to send invite" });
  }
};

// =========================
// DELETE MEMBER
// =========================
exports.deleteMember = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: "Member deleted" });
  } catch (err) {
    console.error(err);
    res.status(400).json({ message: "Delete failed" });
  }
};

// =========================
// VALIDATE INVITE
// =========================
exports.getInviteByToken = async (req, res) => {
  const { token } = req.params;

  try {
    const invite = await Invitation.findOne({ token });

    if (!invite) {
      return res.status(404).json({ message: "Invite not found" });
    }

    if (!invite.expires || invite.expires <= new Date()) {
      return res.status(410).json({ message: "Invite expired" });
    }

    if (invite.accepted) {
      return res.status(409).json({ message: "Invite already accepted" });
    }

    const existingAccount = await User.findOne({
      email: { $regex: `^${escapeRegex(invite.email)}$`, $options: "i" },
    });

    return res.json({
      email: invite.email,
      role: invite.role,
      existingAccount: Boolean(existingAccount),
    });
  } catch (err) {
    console.error("Invite validation error:", err);
    return res.status(500).json({ message: "Failed to validate invite" });
  }
};

// =========================
// ACCEPT INVITE
// =========================
exports.acceptInvite = async (req, res) => {
  const { token } = req.params;
  const { password } = req.body || {};

  let invite;
  let claimed = false;

  try {
    invite = await Invitation.findOne({ token });
    if (!invite) {
      return res.status(404).json({ message: "Invite not found" });
    }
    if (!invite.expires || invite.expires <= new Date()) {
      return res.status(410).json({ message: "Invite expired" });
    }
    if (invite.accepted) {
      return res.status(409).json({ message: "Invite already accepted" });
    }

    let user = await User.findOne({
      email: { $regex: `^${escapeRegex(invite.email)}$`, $options: "i" },
    });
    let existingAccount = Boolean(user);

    const getAuthenticationError = async () => {
      if (!req.user || !req.user.id) {
        return {
          status: 401,
          message: "Authentication is required to accept this invitation",
        };
      }

      const authenticatedUser = await User.findById(req.user.id).select("email");
      if (!authenticatedUser) {
        return { status: 401, message: "Authenticated user was not found" };
      }
      if (
        String(authenticatedUser.email || "").trim().toLowerCase() !==
        invite.email.trim().toLowerCase()
      ) {
        return {
          status: 403,
          message: "This invitation belongs to a different email address",
        };
      }
      return null;
    };

    if (existingAccount) {
      const authError = await getAuthenticationError();
      if (authError) {
        return res.status(authError.status).json({ message: authError.message });
      }
    } else if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message:
          "Password must be at least 8 characters and no more than 72 bytes",
      });
    }

    // Claim atomically so concurrent requests cannot accept the invite twice.
    const claim = await Invitation.updateOne(
      { _id: invite._id, accepted: false, expires: { $gt: new Date() } },
      { $set: { accepted: true } },
    );
    if (claim.modifiedCount !== 1) {
      return res
        .status(409)
        .json({ message: "Invite already accepted or expired" });
    }
    claimed = true;

    if (!user) {
      const hashedPassword = await bcrypt.hash(password, 10);
      try {
        user = await User.create({
          name: invite.email.split("@")[0],
          email: invite.email.trim().toLowerCase(),
          password: hashedPassword,
          role: invite.role,
        });
      } catch (err) {
        // A concurrently created account must never have its password changed.
        if (err.code !== 11000) throw err;
        user = await User.findOne({
          email: { $regex: `^${escapeRegex(invite.email)}$`, $options: "i" },
        });
        if (!user) throw err;
        existingAccount = true;

        const authError = await getAuthenticationError();
        if (authError) {
          const error = new Error(authError.message);
          error.statusCode = authError.status;
          throw error;
        }
      }
    }

    await Invitation.updateOne(
      { _id: invite._id, accepted: true },
      { $set: { acceptedBy: user._id } },
    );

    return res.json({
      message: existingAccount
        ? "Invite accepted. This email already has an account; its password was not changed."
        : "Invite accepted",
      email: user.email,
      role: user.role,
      existingAccount,
    });
  } catch (err) {
    console.error("Invite accept error:", err);
    if (claimed && invite) {
      await Invitation.updateOne(
        { _id: invite._id, accepted: true, acceptedBy: { $exists: false } },
        { $set: { accepted: false } },
      ).catch((releaseError) =>
        console.error("Invite claim release error:", releaseError),
      );
    }
    return res
      .status(err.statusCode || 500)
      .json({ message: err.statusCode ? err.message : "Failed to accept invite" });
  }
};
// CANCEL INVITE
exports.cancelInvite = async (req, res) => {
  try {
    const invite = await Invitation.findById(req.params.id);

    if (!invite) {
      return res.status(404).json({ message: "Invite not found" });
    }

    // Optional: ensure only inviter can cancel
    if (invite.invitedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await invite.deleteOne();

    res.json({ message: "Invite cancelled" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to cancel invite" });
  }
};
