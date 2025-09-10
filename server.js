const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 5000;

app.use(cors());

app.get("/pvgis", async (req, res) => {
  try {
    const forwarded = new URLSearchParams();
    Object.entries(req.query || {}).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        forwarded.append(k, String(v));
      }
    });

    if (!forwarded.get("lat") || !forwarded.get("lon")) {
      return res.status(400).json({ error: "Latitude and longitude are required (lat, lon)" });
    }

    const targetUrl = `https://re.jrc.ec.europa.eu/api/PVcalc?${forwarded.toString()}`;
    console.log("Forwarding to PVGIS:", targetUrl);

    const response = await fetch(targetUrl, {
      headers: {
        "User-Agent": "PVGIS-React-App",
        Accept: "application/json, text/plain, */*",
      },
    });

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      console.error("PVGIS returned non-OK:", response.status, text.slice ? text.slice(0, 300) : text);
      return res.status(502).json({ error: "PVGIS request failed", details: text });
    }

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await response.json();
      return res.json(data);
    } else {
      const text = await response.text();
      try {
        const maybeJson = JSON.parse(text);
        return res.json(maybeJson);
      } catch {
        res.type("text/plain");
        return res.send(text);
      }
    }
  } catch (err) {
    console.error("Proxy error:", err);
    return res.status(500).json({ error: "Failed to fetch PVGIS data", details: String(err.message) });
  }
});

app.get("/", (req, res) => res.send("PVGIS proxy server is running."));

app.listen(PORT, () => {
  console.log(`PVGIS proxy server running on http://localhost:${PORT}`);
});
