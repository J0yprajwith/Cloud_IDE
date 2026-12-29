const Workspace = require('../models/Workspace');

// Runs after authMiddleware. Answers 404 for other people's workspaces so ids can't be probed.
async function requireWorkspaceOwner(req, res, next) {
  const workspace = await Workspace.findOne({ id: req.params.id, user: req.user.id });
  if (!workspace) return res.status(404).json({ error: 'Not found' });
  next();
}

module.exports = requireWorkspaceOwner;
