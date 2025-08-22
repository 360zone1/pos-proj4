const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path'); // Nayi line add ki hai

const app = express();
app.use(cors());
app.use(bodyParser.json());

// Yeh line front-end files ko serve karne ke liye zaroori hai
app.use(express.static(path.join(__dirname, 'pos-appks/dist')));

// Yeh code Supabase se connect hone ke liye hai.
// Tumne jo connection string Replit secrets mein daali hai, yeh usay uthayega.
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: {
        rejectUnauthorized: false
    }
});

// Products fetch karne ka API
app.get('/api/products', (req, res) => {
    pool.query('SELECT * FROM products', (error, results) => {
        if (error) {
            console.error(error);
            return res.status(500).send('Database mein masla hua.');
        }
        res.json(results.rows);
    });
});

// Naya product add karne ka API
app.post('/api/products', (req, res) => {
    const { name, price, stock } = req.body;
    const query = 'INSERT INTO products (name, price, stock) VALUES ($1, $2, $3) RETURNING *';
    pool.query(query, [name, price, stock], (error, results) => {
        if (error) {
            console.error(error);
            return res.status(500).send('Product add karne mein masla hua.');
        }
        res.status(201).json(results.rows[0]);
    });
});

// Product stock update karne ka API
app.put('/api/products/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const { stock } = req.body;
    pool.query('UPDATE products SET stock = $1 WHERE id = $2 RETURNING *', [stock, id], (error, results) => {
        if (error) {
            console.error(error);
            return res.status(500).send('Stock update karne mein masla hua.');
        }
        if (results.rows.length === 0) {
            return res.status(404).send('Product nahi mila.');
        }
        res.json(results.rows[0]);
    });
});

// Saare products ka stock reset karne ka API
app.put('/api/products/reset-stock', (req, res) => {
    pool.query('UPDATE products SET stock = 10', (error, results) => {
        if (error) {
            console.error(error);
            return res.status(500).send('Stock reset karne mein masla hua.');
        }
        res.status(200).send('Stock reset ho gaya hai.');
    });
});

// Naya order add karne ka API
app.post('/api/orders', async (req, res) => {
    const { orderItems, totalAmount, discount } = req.body;
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const orderQuery = 'INSERT INTO orders (total_amount, discount) VALUES ($1, $2) RETURNING id';
        const orderResult = await client.query(orderQuery, [totalAmount, discount]);
        const orderId = orderResult.rows[0].id;

        for (const item of orderItems) {
            const itemQuery = 'INSERT INTO order_items (order_id, product_name, quantity, price) VALUES ($1, $2, $3, $4)';
            await client.query(itemQuery, [orderId, item.name, item.quantity, item.price]);
        }
        await client.query('COMMIT');
        res.status(201).send('Order kamyab ho gaya.');
    } catch (e) {
        await client.query('ROLLBACK');
        console.error(e);
        res.status(500).send('Order submit karne mein masla hua.');
    } finally {
        client.release();
    }
});

// Orders fetch karne ka API
app.get('/api/orders', (req, res) => {
    pool.query('SELECT * FROM orders ORDER BY created_at DESC', (error, results) => {
        if (error) {
            console.error(error);
            return res.status(500).send('Orders fetch karne mein masla hua.');
        }
        res.json(results.rows);
    });
});

// Order details fetch karne ka API
app.get('/api/orders/:id', (req, res) => {
    const orderId = req.params.id;
    const query = `
        SELECT o.id, o.total_amount, o.discount, o.created_at, oi.product_name AS name, oi.quantity, oi.price
        FROM orders o
        JOIN order_items oi ON o.id = oi.order_id
        WHERE o.id = $1
    `;
    pool.query(query, [orderId], (error, results) => {
        if (error) {
            console.error(error);
            return res.status(500).send('Order details fetch karne mein masla hua.');
        }
        if (results.rows.length === 0) {
            return res.status(404).send('Order nahi mila.');
        }

        const order = {
            id: results.rows[0].id,
            total_amount: results.rows[0].total_amount,
            discount: results.rows[0].discount,
            created_at: results.rows[0].created_at,
            items: results.rows.map(row => ({
                name: row.name,
                quantity: row.quantity,
                price: row.price
            }))
        };
        res.json(order);
    });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});