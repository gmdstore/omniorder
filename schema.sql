CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'admin',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS channels (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    commission DECIMAL(5,2) DEFAULT 0,
    payment_fee DECIMAL(5,2) DEFAULT 0,
    flat_fee DECIMAL(10,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT true
);

CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    color VARCHAR(100),
    price DECIMAL(10,2) NOT NULL,
    hpp DECIMAL(10,2),
    group_name VARCHAR(100) DEFAULT 'Best Seller',
    sizes JSONB DEFAULT '{"S":0,"M":0,"L":0,"XL":0,"2XL":0,"3XL":0,"4XL":0}',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(100) PRIMARY KEY,
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    channel_id INTEGER REFERENCES channels(id),
    gross_amount DECIMAL(10,2),
    net_amount DECIMAL(10,2),
    is_cod BOOLEAN DEFAULT false
);

CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id VARCHAR(100) REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id),
    size VARCHAR(10),
    quantity INTEGER NOT NULL,
    price_at_time DECIMAL(10,2)
);

INSERT INTO channels (name, commission, payment_fee, flat_fee) VALUES
('Shopee', 10, 2, 2000),
('Tokopedia', 8, 2, 2500),
('TikTok Shop', 12, 1.5, 1500),
('WhatsApp', 0, 0, 0),
('Toko Fisik', 0, 0, 0)
ON CONFLICT (name) DO NOTHING;

INSERT INTO products (name, color, price, hpp, group_name, sizes) VALUES
('Kaos Polos', 'Hitam', 85000, 45000, 'Best Seller', '{"S":10,"M":15,"L":8,"XL":5,"2XL":3,"3XL":2,"4XL":1}'),
('Kaos Polos', 'Putih', 85000, 45000, 'Best Seller', '{"S":12,"M":18,"L":10,"XL":6,"2XL":4,"3XL":2,"4XL":1}'),
('Jaket Hoodie', 'Abu', 185000, 110000, 'Cashcow', '{"S":5,"M":8,"L":6,"XL":4,"2XL":2,"3XL":1,"4XL":0}')
ON CONFLICT DO NOTHING;

INSERT INTO users (username, password, role) VALUES 
('admin', '$2a$10$rVgVvYqYzZjZlZjZlZjZlOeHdLbN5xRzRzRzRzRzRzRzRzRzRzR', 'owner')
ON CONFLICT (username) DO NOTHING;
