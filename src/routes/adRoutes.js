const express = require('express');
const adAccountController = require('../controllers/adAccountController');
const campaignController = require('../controllers/campaignController');
const adSetController = require('../controllers/adSetController');
const adController = require('../controllers/adController');
const videoInsightsController = require('../controllers/videoInsightsController');
const campaignInsightsController = require('../controllers/campaignInsightsController');
// const authenticateToken = require("../middlewares/authenticate.js");
const { getVisualInsight } = require('../controllers/getVisualInsight.js');
const { getAudienceInsight } = require('../controllers/getAudienceInsight.js');
const { getProductiveInsightByMS } = require('../controllers/getProductiveInsight.js');
const { getCampaignsWithData } = require('../controllers/getCompainsWithData.js');
const getCreativeByAccount = require('../controllers/getCreativeByAccount.js');
const getInsightsByAd = require('../controllers/getInsightsByAd.js');
const getInsightsByGeo = require('../controllers/getInsightsByGeo.js');
const getInsightsByGeoState = require('../controllers/getInsightsByGeoState.js');
const getImpressionsByAd = require('../controllers/getImpressionsByAd.js');
const getInsightsByGender = require('../controllers/getInsightsByGender.js');
const getInsightsByCost = require('../controllers/getInsightsByCost.js');
const router = express.Router();

router.get('/adaccounts', adAccountController.getAdAccounts);
router.get('/adaccounts/:accountId', adAccountController.getAdAccountDetails);
router.get('/adaccounts/:accountId/campaigns', campaignController.getCampaigns);
router.post('/adaccounts/:accountId/campaigns', campaignController.createCampaign);
router.get('/campaigns/:campaignId/adsets', adSetController.getAdSets);
router.get('/adsets/:adSetId/activities',adSetController.getAdSetActivities);
router.get('/adsets/:adSetId/ads',adController.getAds);
router.post('/adsets/:adSetId/ads',adController.createAd);
router.get('/ads/:adId/insights', videoInsightsController.getVideoAdInsights);

// Out CustomInsight
router.get('/adaccounts/:accountId/campaignsWithData', getCampaignsWithData);
router.get('/campaigns/:campaignId/insights', campaignInsightsController.getCampaignInsights);
router.get('/campaigns/:accountId/getVisualInsight', getVisualInsight);
router.get('/campaigns/:accountId/getAudienceInsight', getAudienceInsight);
router.get('/campaigns/:accountId/getProductiveInsight', getProductiveInsightByMS);

// New EndPoints for Creative Insight
router.get('/getCreativeByAccount/:accountId', getCreativeByAccount);
router.get('/getInsightsByAd/:adId', getInsightsByAd);
router.get('/getInsightsByGeo/:adId', getInsightsByGeo);
router.get('/getInsightsByGeoState/:adId', getInsightsByGeoState);
router.get('/getInsightsByGender/:adId', getInsightsByGender);
router.get('/getInsightsByCost/:adId', getInsightsByCost);
router.get('/getImpressionsByAd/:adId', getImpressionsByAd);

module.exports = router;