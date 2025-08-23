const axios = require("axios");

const getInsightsByCost = async (req, res) => {
  const { adId } = req.params;
  const fbToken = req.headers["x-facebook-token"];
  const { timeRange } = req.query;

  const timeRangeMap = {
    "24h": { since: new Date(Date.now() - 24 * 60 * 60 * 1000), until: new Date() },
    "7d": { since: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), until: new Date() },
    "1m": { since: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), until: new Date() },
    "3m": { since: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), until: new Date() },
  };

  const range = timeRangeMap[timeRange] || timeRangeMap["24h"];

  try {
    const response = await axios.get(
      `https://graph.facebook.com/v22.0/${adId}/insights`,
      {
        params: {
          access_token: fbToken,
          level: "ad",
          fields: "date_start,date_stop,cpc,cpm,cpp,actions,action_values,spend,clicks",
          time_range: JSON.stringify({
            since: range.since.toISOString().split("T")[0],
            until: range.until.toISOString().split("T")[0],
          }),
          time_increment: 1, // force daily breakdown
        },
      }
    );

    res.json(response.data);
  } catch (err) {
    console.error("Error fetching cost insights:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch cost insights" });
  }
};

module.exports = getInsightsByCost;
