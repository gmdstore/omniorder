const express = require('express');
const router = express.Router();
const pool = require('../config/database');

router.get('/', async (req, res) => {
    try {
        const result = await pool.query(\`
            SELECT o.*, c.name as channel_name,
                   json_agg(json_build_object(
                       'product_id', oi.product_id,
                       'product_name', p.name,
                       'color', p.color,
                       'size', oi.size,
                       'quantity', oi.quantity
                   )) as items
            FROM orders o
            JOIN channels c ON o.channel_id = c.id
            LEFT JOIN order_items oi ON o.id = oi.order_id
            LEFT JOIN products p ON oi.product_id = p.id
            GROUP BY o.id, c.name
            ORDER BY o.order_date DESC
        \`);
        res.json(result.rows);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/', async (req, res) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const { orderId, channelId, items, isCOD } = req.body;
        
        const existingOrder = await client.query('SELECT id FROM orders WHERE id = $1', [orderId]);
        if (existingOrder.rows.length > 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Nomor pesanan sudah ada!' });
        }
        
        for (const item of items) {
            const product = await client.query('SELECT sizes FROM products WHERE id = $1', [item.productId]);
            const sizes = product.rows[0].sizes;
            const currentStock = sizes[item.size] || 0;
            if (currentStock < item.quantity) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: \`Stok tidak cukup! Tersisa \${currentStock}\` });
            }
        }
        
        let grossAmount = 0;
        for (const item of items) {
            const product = await client.query('SELECT price FROM products WHERE id = $1', [item.productId]);
            grossAmount += product.rows[0].price * item.quantity;
        }
        
        const channel = await client.query('SELECT * FROM channels WHERE id = $1', [channelId]);
        const channelData = channel.rows[0];
        const commission = grossAmount * (channelData.commission / 100);
        const paymentFee = grossAmount * (channelData.payment_fee / 100);
        let totalDeductions = commission + paymentFee + channelData.flat_fee;
        if (isCOD) totalDeductions += 5000;
        const netAmount = Math.max(0, grossAmount - totalDeductions);
        
        await client.query('INSERT INTO orders (id, channel_id, gross_amount, net_amount, is_cod) VALUES ($1, $2, $3, $4, $5)', [orderId, channelId, grossAmount, netAmount, isCOD]);
        
        for (const item of items) {
            const product = await client.query('SELECT price, sizes FROM products WHERE id = $1', [item.productId]);
            await client.query('INSERT INTO order_items (order_id, product_id, size, quantity, price_at_time) VALUES ($1, $2, $3, $4, $5)', [orderId, item.productId, item.size, item.quantity, product.rows[0].price]);
            const updatedSizes = { ...product.rows[0].sizes };
            updatedSizes[item.size] = (updatedSizes[item.size] || 0) - item.quantity;
            await client.query('UPDATE products SET sizes = $1 WHERE id = $2', [updatedSizes, item.productId]);
        }
        
        await client.query('COMMIT');
        res.json({ success: true, orderId, netAmount });
    } catch (error) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: error.message });
    } finally {
        client.release();
    }
});

router.put('/stock/:productId', async (req, res) => {
    try {
        const { productId } = req.params;
        const { size, quantity } = req.body;
        const product = await pool.query('SELECT sizes FROM products WHERE id = $1', [productId]);
        const updatedSizes = { ...product.rows[0].sizes };
        updatedSizes[size] = quantity;
        await pool.query('UPDATE products SET sizes = $1 WHERE id = $2', [updatedSizes, productId]);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
