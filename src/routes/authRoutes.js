const express = require("express");
const authController = require("../controllers/authcontroller");

const router = express.Router();
router.get("/login",authController.login);
router.get("/callback",authController.callback);

module.exports = router;
