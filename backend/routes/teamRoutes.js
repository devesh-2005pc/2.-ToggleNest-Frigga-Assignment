const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth.middleware");
const team = require("../controllers/teamController");

const optionalAuth = (req, res, next) => {
  if (!req.headers.authorization) return next();
  return auth(req, res, next);
};

// Protected routes
router.get("/members", auth, team.getMembers);
router.get("/invites", auth, team.getInvitations);
router.post("/invite", auth, team.sendInvite);
router.delete("/invite/:id", auth, team.cancelInvite);
router.delete("/member/:id", auth, team.deleteMember);
// Public invitation setup routes
router.get("/invite/:token", team.getInviteByToken);
router.post("/invite/accept/:token", optionalAuth, team.acceptInvite);

module.exports = router;
