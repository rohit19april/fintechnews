const express = require("express");
const axios = require("axios");
const cors = require("cors");
const dotenv = require("dotenv");
dotenv.config();
const app = express();
app.use(cors());

const PORT = 5000;
const API_KEY = process.env.FINHUB_API_KEY || "YOUR_API_KEY";
console.log("API Key:", API_KEY);

app.get("/news", async (req, res) => {
  try {
    const [generalRes, financialRes] = await Promise.all([
      axios.get(
        `https://finnhub.io/api/v1/news?category=general&token=${API_KEY}`
      ),
      axios.get(
        `https://finnhub.io/api/v1/news?category=merger&token=${API_KEY}`
      ),
    ]);

    const combined = [
      ...generalRes.data.map((item) => ({ ...item, newsType: "general" })),
      ...financialRes.data.map((item) => ({ ...item, newsType: "financial" })),
    ];

    const sorted = combined.sort(
      (a, b) => (b.datetime || 0) - (a.datetime || 0)
    );

    res.json(sorted.slice(0, 20));
  } catch (error) {
    res.status(500).json({ error: "Error fetching news" });
  }
});

app.listen(PORT, () => console.log(`Server running on ${PORT}`));
