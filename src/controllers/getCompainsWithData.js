const axios = require("axios");
const { FB_API_VERSION } = require("../config");

exports.getCampaignsWithData = async (req, res) => {
  const { accountId } = req.params;

  try {
    const accessToken = req.headers["x-facebook-token"];
    if (!accessToken) {
      return res.status(401).json({ error: "missing_access_token" });
    }

    // 1️⃣ Fetch campaign insights (performance data)
    const insightsRes = await axios.get(
      `https://graph.facebook.com/${FB_API_VERSION}/act_${accountId}/insights`,
      {
        params: {
          access_token: accessToken,
          fields:
            "campaign_id,campaign_name,spend,actions,cost_per_action_type",
          level: "campaign",
          time_range: JSON.stringify({
            since: "2025-08-01",
            until: "2025-08-19",
          }),
        },
      }
    );

    const campaignsInsights = insightsRes.data.data || [];

    // 2️⃣ Fetch campaign metadata
    const campaignsMetaRes = await axios.get(
      `https://graph.facebook.com/${FB_API_VERSION}/act_${accountId}/campaigns`,
      {
        params: {
          access_token: accessToken,
          fields: "id,name,objective,status",
        },
      }
    );

    const campaignsMeta = campaignsMetaRes.data.data || [];

    // 3️⃣ Merge insights + metadata
    const mergedCampaigns = campaignsMeta.map((meta) => {
      const insight = campaignsInsights.find(
        (c) => c.campaign_id === meta.id
      );

      const leadActions =
        (insight?.actions || [])
          .filter((a) => a.action_type === "lead")
          .map((a) => ({
            action_type: a.action_type,
            value: a.value,
          })) || [];

      return {
        campaign_id: meta.id,
        campaign_name: meta.name,
        objective: meta.objective || null,
        status: meta.status || null,
        spend: insight?.spend || "0.00",
        leads:
          leadActions.length > 0
            ? leadActions
            : [{ action_type: "lead", value: "0" }],
      };
    });

    return res.json({ data: mergedCampaigns });
  } catch (err) {
    console.error(
      "Failed to fetch campaigns:",
      err.response?.data || err.message
    );
    return res.status(500).json({ error: "failed_to_fetch_campaigns" });
  }
};
