const Project = require("../models/Project");
const mongoose = require("mongoose");

/**
 * CREATE PROJECT
 * POST /api/projects
 */
exports.createProject = async (req, res) => {
  try {
    const { name, description } = req.body;

    const project = await Project.create({
      name,
      description,
      owner: req.user.id,
      members: [req.user.id],
    });

    res.status(201).json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: "Failed to create project" });
  }
};

/**
 * GET MY PROJECTS
 * GET /api/projects
 */
exports.getMyProjects = async (req, res) => {
  try {
    const projects = await Project.find({
      owner: req.user.id,
    }).sort({ createdAt: -1 });

    res.json(projects);
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: "Failed to fetch projects" });
  }
};

/**
 * DELETE PROJECT
 * DELETE /api/projects/:id
 */
exports.deleteProject = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ msg: "Invalid project ID" });
    }

    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      owner: req.user.id,
    });

    if (!project) {
      return res.status(404).json({ msg: "Project not found" });
    }

    res.json({ msg: "Project deleted" });
  } catch (error) {
    res.status(500).json({ msg: "Failed to delete project" });
  }
};
