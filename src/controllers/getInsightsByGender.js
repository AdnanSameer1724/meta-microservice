const axios = require("axios");

const getInsightsByGender = async (req, res) => {
  const { adId } = req.params;
  const fbToken = req.headers["x-facebook-token"];
  const breakdown = "gender";

  try {
    const response = await axios.get(
      `https://graph.facebook.com/v22.0/${adId}/insights`, 
      {
        params: {
          access_token: fbToken,
          level: "ad",
          fields: "impressions,clicks,spend",
          breakdowns: breakdown,
        },
      }
    );

    res.json(response.data);
  } catch (err) {
    console.error("Error fetching gender insights:", err.response?.data || err.message);
    res.status(500).json({ error: "Failed to fetch gender insights" });
  }
};

module.exports = getInsightsByGender;
