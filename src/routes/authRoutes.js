const express = require("express");
const authenticateToken = require("../middlewares/authenticate.js");
const authController = require("../controllers/authController");

const router = express.Router();

router.get("/login", authController.login);
router.get("/callback",authController.callback);

module.exports = router;
