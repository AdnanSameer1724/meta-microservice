const express = require('express');
const adAccountController = require('../controllers/adAccountController');
const campaignController = require('../controllers/campaignController');
const adSetController = require('../controllers/adSetController');
const adController = require('../controllers/adController');
const videoInsightsController = require('../controllers/videoInsightsController');
const campaignInsightsController = require('../controllers/campaignInsightsController');
const authenticateToken = require("../middlewares/authenticate.js");
const { getVisualInsight } = require('../controllers/getVisualInsight.js');
const { getAudienceInsight } = require('../controllers/getAudienceInsight.js');
const { getProductiveInsightByMS } = require('../controllers/getProductiveInsight.js');
const router = express.Router();

router.get('/adaccounts',authenticateToken, adAccountController.getAdAccounts);
router.get('/adaccounts/:accountId',authenticateToken, adAccountController.getAdAccountDetails);
router.get('/adaccounts/:accountId/campaigns',authenticateToken, campaignController.getCampaigns);
router.post('/adaccounts/:accountId/campaigns',authenticateToken, campaignController.createCampaign);
router.get('/campaigns/:campaignId/adsets',authenticateToken, adSetController.getAdSets);
router.get('/adsets/:adSetId/activities', authenticateToken,adSetController.getAdSetActivities);
router.get('/adsets/:adSetId/ads', authenticateToken,adController.getAds);
router.post('/adsets/:adSetId/ads', authenticateToken,adController.createAd);
router.get('/ads/:adId/insights',authenticateToken, videoInsightsController.getVideoAdInsights);
router.get('/campaigns/:campaignId/insights',authenticateToken, campaignInsightsController.getCampaignInsights);
router.get('/campaigns/:accountId/getVisualInsight',authenticateToken, getVisualInsight);
router.get('/campaigns/:accountId/getAudienceInsight',authenticateToken, getAudienceInsight);
router.get('/campaigns/:accountId/getProductiveInsight',authenticateToken, getProductiveInsightByMS);

module.exports = router;