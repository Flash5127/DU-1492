const express = require('express');
const axios = require('axios');
const app = express();

app.use(express.json()); // Parse JSON bodies

// POST /api/roblox-inventory
app.post('/api/roblox-inventory', async (req, res) => {
    const { userId } = req.body;
    const cookie = process.env.ROBLOX_COOKIE; // Set in Render Dashboard

    if (!userId || !cookie) {
        return res.status(400).json({ success: false, error: "Missing userId or cookie" });
    }

    try {
        const [gpRes, invRes] = await Promise.all([
            axios.get(`https://inventory.roblox.com/v1/users/${userId}/inventory/game-passes`, {
                headers: { Cookie: `.ROBLOSECURITY=${cookie};` },
                timeout: 10000
            }),
            axios.get(`https://inventory.roblox.com/v2/users/${userId}/inventory?assetTypes=Shirt,Pants,TShirt`, {
                headers: { Cookie: `.ROBLOSECURITY=${cookie};` },
                timeout: 10000
            })
        ]);

        const gamepasses = (gpRes.data.data || []).map(gp => ({
            id: gp.id,
            name: gp.name,
            priceInRobux: gp.priceInRobux,
            creator: gp.creator,
            isOwned: true
        }));

        const assets = (invRes.data.data || []).map(asset => ({
            id: asset.assetId,
            name: asset.name,
            price: asset.price,
            assetType: asset.assetType,
            creator: asset.creator,
            isOwned: true
        }));

        res.json({ success: true, gamepasses, assets });
    } catch (err) {
        console.error("Proxy error:", err.message);
        res.status(500).json({ success: false, error: "Failed to fetch inventory" });
    }
});

// Health check
app.get('/', (req, res) => {
    res.send('Roblox Inventory Proxy is running!');
});

// Start server
const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});