const express = require("express");
const router = express.Router();
const multer = require("multer");
const challanController = require("../controllers/challanController");
const mongoose = require("mongoose");
const auth = require("../middleware/auth"); // Import the auth middleware
const Challan = require("../models/challan");

// Same rule as the challan list: users act on their own challans, super-admins on all.
const ensureChallanAccess = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Invalid challan ID" });
    }
    if (req.user.role === "super-admin") return next();
    const challan = await Challan.findById(req.params.id).select("createdBy");
    if (!challan) return res.status(404).json({ error: "Challan not found" });
    if (String(challan.createdBy) !== String(req.user._id)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    return next();
  } catch (err) {
    return next(err);
  }
};

const storage = multer.memoryStorage();
const upload = multer({ storage });

// Routes
router.get("/", auth, challanController.getAllChallans);
router.post("/", auth, upload.single("media"), challanController.createChallan);
router.get("/:id", auth, ensureChallanAccess, challanController.getChallanById);
router.get("/:id/document", auth, ensureChallanAccess, challanController.getDocument);
router.put("/:id", auth, ensureChallanAccess, upload.single("media"), challanController.updateChallan);
router.delete("/:id", auth, ensureChallanAccess, challanController.deleteChallan);

module.exports = router;
