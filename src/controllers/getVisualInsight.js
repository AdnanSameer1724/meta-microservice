const facebookService = require("../services/facebookService");
const { FB_API_VERSION } = require("../config");

/**
 * Wrapper: Visual Insights (all in one response)
 */
exports.getVisualInsight = async (req, res) => {
  console.log("Get Visual Insight Called");
  const { accountId } = req.params;
console.log('Account Id is',req.params);

  try {
    const accessToken = req.headers["x-facebook-token"];
    console.log('Account Id is',accountId);
    
    if (!accessToken)
      return res.status(401).json({ error: "missing_access_token" });

    const [gender, location, costAnalysis] = await Promise.all([
      // Gender Distribution
      facebookService.getInsightsbyAccountId(accountId, accessToken, {
        apiVersion: FB_API_VERSION,
        breakdowns: "gender",
        level: "adset",
        fields: ["adset_name", "impressions", "clicks", "spend"],
      }),

      // Performance by Location
      facebookService.getInsightsbyAccountId(accountId, accessToken, {
        apiVersion: FB_API_VERSION,
        breakdowns: "region",
        level: "adset",
        fields: ["adset_name", "impressions", "clicks", "spend", "cpc", "ctr"],
      }),

      // Cost Analysis by Adset
      facebookService.getInsightsbyAccountId(accountId, accessToken, {
        apiVersion: FB_API_VERSION,
        level: "adset",
        fields: [
          "adset_name",
          "spend",
          "impressions",
          "clicks",
          "cpc",
          "cost_per_action_type",
        ],
      }),
    ]);

    // format cost analysis separately
    const formattedCostAnalysis = costAnalysis.data.map((adset) => ({
      adset_name: adset.adset_name,
      cpc: adset.cpc || 0,
      cpa:
        adset.cost_per_action_type?.find((a) => a.action_type === "purchase")
          ?.value || 0,
    }));

    return res.json({
      gender_distribution: gender.data || [],
      performance_by_location: location.data || [],
      cost_analysis_by_adset: formattedCostAnalysis || [],
    });
  } catch (err) {
    console.error(
      "Failed to fetch visual insights:",
      err.response?.data || err.message
    );
    return res.status(500).json({ error: "failed_to_fetch_visual_insight" });
  }
};
