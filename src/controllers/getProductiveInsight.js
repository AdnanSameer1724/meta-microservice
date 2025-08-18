const facebookService = require("../services/facebookService");
const { FB_API_VERSION } = require("../config");

exports.getProductiveInsightByMS = async (req, res) => {
  console.log('Productive Insight called');
  const { accountId, adsetId } = req.params;
  try {
    const accessToken = req.headers["x-facebook-token"];
    if (!accessToken) {
      return res.status(401).json({ error: "missing_access_token" });
    }

    // 1. Fetch Insights (performance metrics)
    const insights = await facebookService.getInsightsbyAccountId(
      accountId,
      accessToken,
      {
        apiVersion: FB_API_VERSION,
        breakdowns: "gender",
        level: "adset",
        fields: [
          "campaign_id", "campaign_name",
          "adset_id", "adset_name",
          "ad_id", "ad_name",
          "impressions", "clicks", "spend", "cpc", "ctr", "conversions",
          "actions", "action_values"
        ],
      }
    );

    return res.status(200).json({
      insights: insights.data || [],
    });
  } catch (error) {
    console.error(
      "Failed to fetch audience insights:",
      error.response?.data || error.message
    );
    return res.status(500).json({
      success: false,
      error: "failed_to_fetch_audience_insight",
      details: error.response?.data || error.message,
    });
  }
};
