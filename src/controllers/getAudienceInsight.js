const facebookService = require("../services/facebookService");
const { FB_API_VERSION } = require("../config");

/**
 * Audience Insight Controller
 * Returns Gender, Location, Device, Platform breakdowns
 */
exports.getAudienceInsight = async (req, res) => {
  console.log('Get Audience Insight Called');
  const { accountId } = req.params;
  try {
    const accessToken = req.headers["x-facebook-token"];
    if (!accessToken) {
      return res.status(401).json({ error: "missing_access_token" });
    }

    // Run all API calls in parallel
    const [gender, location, device, platform] = await Promise.all([
      // Gender Distribution
      facebookService.getInsightsbyAccountId(accountId, accessToken, {
        apiVersion: FB_API_VERSION,
        breakdowns: "gender",
        level: "adset",
        fields: ["adset_name", "impressions", "clicks", "spend", "cpc"],
      }),

      // Location Distribution
      facebookService.getInsightsbyAccountId(accountId, accessToken, {
        apiVersion: FB_API_VERSION,
        breakdowns: "region",
        level: "adset",
        fields: ["adset_name", "impressions", "clicks", "spend", "cpc", "ctr"],
      }),

      // Device Distribution
      facebookService.getInsightsbyAccountId(accountId, accessToken, {
        apiVersion: FB_API_VERSION,
        breakdowns: "impression_device",
        level: "adset",
        fields: ["adset_name", "impressions", "clicks", "spend", "cpc"],
      }),

      // Platform Distribution
      facebookService.getInsightsbyAccountId(accountId, accessToken, {
        apiVersion: FB_API_VERSION,
        breakdowns: "publisher_platform",
        level: "adset",
        fields: ["adset_name", "impressions", "clicks", "spend", "cpc"],
      }),
    ]);

    // Respond with formatted insights
    return res.status(200).json({
      success: true,
      message: "Audience Insights fetched successfully",
      response: {
        gender_distribution: gender.data || [],
        location_distribution: location.data || [],
        device_distribution: device.data || [],
        platform_distribution: platform.data || [],
      },
    });
  } catch (error) {
    console.error(
      "Failed to fetch audience insights:",
      error.response?.data || error.message
    );
    return res
      .status(500)
      .json({ success: false, error: "failed_to_fetch_audience_insight" });
  }
};
