const axios = require("axios");

const getInsightsByGeo = async (req, res) => {
  console.log("In geo insights");
  console.log("req.headers",req.headers)

  const { adId } = req.params;
  const { fbToken } = req.query;
  const {filterType} = req.query || "country"
  const conversionEvent = req.query.conversionEvent || "purchase";

  if (!adId || !fbToken) {
    return res.status(400).json({ error: "Missing adId or token" });
  }

  const breakdownMap = {
    country: "country",
    state: "region",
  };

  const breakdown = breakdownMap[filterType];
  if (!breakdown) {
    return res.status(400).json({ error: "Invalid filterType" });
  }

  try {
    let allInsights = [];
    let nextUrl = `https://graph.facebook.com/v22.0/${adId}/insights`;
    console.log("fbToken:", fbToken);

    while (nextUrl) {
      const insightsRes = await axios.get(nextUrl, {
        params: {
          access_token: fbToken,
          fields: "spend,impressions,clicks,actions,action_values,date_start,date_stop",
          breakdowns: breakdown,
          date_preset: "last_30d",
        },
      });

      const data = insightsRes.data.data || [];

      const insightsWithMetrics = data.map((insight) => {
        const actionValuesMap = {};
        if (insight.action_values) {
          insight.action_values.forEach((a) => {
            actionValuesMap[a.action_type] = Number(a.value || 0);
          });
        }

        const revenue = actionValuesMap[conversionEvent] || 0;
        const spend = Number(insight.spend || 0);
        const roi = spend ? ((revenue - spend) / spend) * 100 : 0;

        let conversions = 0;
        if (insight.actions) {
          insight.actions.forEach((a) => {
            if (a.action_type === conversionEvent) {
              conversions += Number(a.value || 0);
            }
          });
        }

        const clicks = Number(insight.clicks || 0);
        const cpl = conversions > 0 ? spend / conversions : null;
        const cpc = clicks > 0 ? spend / clicks : null;
        const cvr = clicks > 0 ? (conversions / clicks) * 100 : 0;

        return {
          breakdownValue: insight[breakdown],
          spend: spend.toFixed(2),
          impressions: Number(insight.impressions || 0),
          clicks,
          conversions,
          revenue: revenue.toFixed(2),
          roi: roi.toFixed(2),
          cpl: cpl ? cpl.toFixed(2) : null,
          cpc: cpc ? cpc.toFixed(2) : null,
          cvr: cvr.toFixed(2),
          dateStart: insight.date_start,
          dateStop: insight.date_stop,
        };
      });

      allInsights = allInsights.concat(insightsWithMetrics);
      nextUrl = insightsRes.data.paging?.next || null;
    }

    return res.json({
      adId,
      filterType,
      insights: allInsights,
    });
  } catch (error) {
    console.error("Facebook Geo Insights API error:", error.response?.data || error.message);
    return res.status(500).json({
      error: error.response?.data?.error?.message || error.message,
    });
  }
};

module.exports = getInsightsByGeo;
