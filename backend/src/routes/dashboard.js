const express = require('express');
const router = express.Router();
const pool = require('../config/database');

router.get('/stats', async (req, res) => {
    try {
        const today = new Date().toISOString().slice(0,10);
        const todayStats = await pool.query('SELECT COALESCE(SUM(gross_amount),0) as total_gross, COALESCE(SUM(net_amount),0) as total_net, COUNT(*) as total_orders FROM orders WHERE DATE(order_date) = $1', [today]);
        const monthStats = await pool.query('SELECT COALESCE(SUM(gross_amount),0) as total_gross, COALESCE(SUM(net_amount),0) as total_net FROM orders WHERE EXTRACT(MONTH FROM order_date) = EXTRACT(MONTH FROM CURRENT_DATE)');
        const channelContribution = await pool.query('SELECT c.name, COALESCE(SUM(o.net_amount),0) as total_net FROM channels c LEFT JOIN orders o ON c.id = o.channel_id WHERE DATE(o.order_date) = $1 GROUP BY c.name', [today]);
        const trend = await pool.query('SELECT DATE(order_date) as date, COALESCE(SUM(net_amount),0) as total_net FROM orders WHERE order_date >= CURRENT_DATE - INTERVAL \'7 days\' GROUP BY DATE(order_date) ORDER BY date');
        res.json({ today: todayStats.rows[0], month: monthStats.rows[0], channels: channelContribution.rows, trend: trend.rows });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/products', async (req, res) => {
    try {
        const products = await pool.query('SELECT * FROM products ORDER BY group_name, name');
        res.json(products.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
