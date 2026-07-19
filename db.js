// Very small file-based database (no MongoDB/SQL setup needed).
// Good enough for learning/demo purposes. Swap with MongoDB later if you want.
const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'data.json');

function defaultData() {
  return {
    users: [
      // Seeded admin account - login with these credentials to view the AI dashboard.
      { id: 1, name: 'Store Admin', email: 'admin@ecommerce.com', password: '$2b$10$GpdMiMQkTb.3fVJ92Hf1iOkGiMjFQAIAZCWdtTTRdc6W2etEj0hUa', role: 'admin' }
    ],
    products: [
      { id: 1, name: 'Wireless Bluetooth Earbuds', category: 'Electronics', price: 1499, image: 'https://picsum.photos/seed/earbuds/400/300', description: 'Compact wireless earbuds with 20hr battery life and noise isolation.', stock: 50 },
      { id: 2, name: 'Smart Fitness Band', category: 'Electronics', price: 1999, image: 'https://picsum.photos/seed/fitband/400/300', description: 'Tracks steps, heart rate, sleep and notifications on the go.', stock: 40 },
      { id: 3, name: 'Cotton Casual T-Shirt', category: 'Fashion', price: 499, image: 'https://picsum.photos/seed/tshirt/400/300', description: 'Breathable 100% cotton t-shirt, perfect for everyday wear.', stock: 100 },
      { id: 4, name: 'Denim Jacket', category: 'Fashion', price: 1799, image: 'https://picsum.photos/seed/jacket/400/300', description: 'Classic denim jacket that goes with everything.', stock: 30 },
      { id: 5, name: 'Non-stick Frying Pan', category: 'Home & Kitchen', price: 899, image: 'https://picsum.photos/seed/pan/400/300', description: 'Durable non-stick frying pan, ideal for daily cooking.', stock: 60 },
      { id: 6, name: 'Electric Kettle', category: 'Home & Kitchen', price: 1099, image: 'https://picsum.photos/seed/kettle/400/300', description: '1.5L electric kettle with auto shut-off, boils water in minutes.', stock: 45 },
      { id: 7, name: 'Yoga Mat', category: 'Sports & Fitness', price: 699, image: 'https://picsum.photos/seed/yogamat/400/300', description: 'Anti-slip yoga mat, 6mm thick, great for home workouts.', stock: 70 },
      { id: 8, name: 'Adjustable Dumbbell Set', category: 'Sports & Fitness', price: 2499, image: 'https://picsum.photos/seed/dumbbell/400/300', description: 'Space-saving adjustable dumbbells, 2kg to 10kg.', stock: 25 },
      { id: 9, name: 'Novel: The Silent Patient', category: 'Books', price: 349, image: 'https://picsum.photos/seed/book1/400/300', description: 'A gripping psychological thriller, bestseller edition.', stock: 80 },
      { id: 10, name: 'Study Desk Lamp', category: 'Home & Kitchen', price: 649, image: 'https://picsum.photos/seed/lamp/400/300', description: 'LED desk lamp with adjustable brightness, easy on the eyes.', stock: 55 },
      { id: 11, name: 'Running Shoes', category: 'Sports & Fitness', price: 2199, image: 'https://picsum.photos/seed/shoes/400/300', description: 'Lightweight running shoes with cushioned sole.', stock: 35 },
      { id: 12, name: 'Backpack (25L)', category: 'Fashion', price: 1299, image: 'https://picsum.photos/seed/backpack/400/300', description: 'Water-resistant backpack, perfect for college or travel.', stock: 40 },
      { id: 13, name: 'Smartphone Pro Max', category: 'Electronics', price: 59999, image: 'https://picsum.photos/seed/smartphone/400/300', description: 'Latest flagship smartphone with 120Hz display and advanced camera.', stock: 15 },
      { id: 14, name: 'Mechanical Gaming Keyboard', category: 'Electronics', price: 3499, image: 'https://picsum.photos/seed/keyboard/400/300', description: 'RGB mechanical keyboard with tactile switches for gaming.', stock: 20 },
      { id: 15, name: 'Aviator Sunglasses', category: 'Fashion', price: 899, image: 'https://picsum.photos/seed/sunglasses/400/300', description: 'Stylish polarized aviator sunglasses for men and women.', stock: 60 },
      { id: 16, name: 'Stainless Steel Water Bottle', category: 'Home & Kitchen', price: 499, image: 'https://picsum.photos/seed/bottle/400/300', description: 'Vacuum insulated water bottle keeps drinks cold for 24 hours.', stock: 120 },
      { id: 17, name: 'Coffee Maker Machine', category: 'Home & Kitchen', price: 4299, image: 'https://picsum.photos/seed/coffeemaker/400/300', description: 'Drip coffee maker with programmable timer and glass carafe.', stock: 25 },
      { id: 18, name: 'Resistance Bands Set', category: 'Sports & Fitness', price: 599, image: 'https://picsum.photos/seed/bands/400/300', description: 'Set of 5 resistance bands for strength training and physical therapy.', stock: 85 },
      { id: 19, name: 'Science Fiction Novel', category: 'Books', price: 450, image: 'https://picsum.photos/seed/book2/400/300', description: 'An epic journey across the galaxy in this thrilling sci-fi adventure.', stock: 50 },
      { id: 20, name: 'Men\'s Leather Wallet', category: 'Fashion', price: 799, image: 'https://picsum.photos/seed/wallet/400/300', description: 'Genuine leather bifold wallet with RFID blocking technology.', stock: 75 }
    ],
    orders: seedOrders()
  };
}

// A handful of demo orders spread over the last 14 days, so the AI demand
// forecast / price suggestion dashboard has something meaningful to show
// the very first time the app is run. Real orders placed through the app
// are added on top of these.
function seedOrders() {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const specs = [
    { pid: 1, name: 'Wireless Bluetooth Earbuds', price: 1499, daysAgo: [13, 10, 8, 6, 4, 2, 1], qty: [2, 1, 3, 2, 4, 3, 5] },
    { pid: 2, name: 'Smart Fitness Band', price: 1999, daysAgo: [12, 9, 5, 2], qty: [1, 2, 1, 2] },
    { pid: 7, name: 'Yoga Mat', price: 699, daysAgo: [11, 7, 3, 1], qty: [3, 2, 4, 5] },
    { pid: 11, name: 'Running Shoes', price: 2199, daysAgo: [10, 6, 3], qty: [1, 1, 2] },
    { pid: 5, name: 'Non-stick Frying Pan', price: 899, daysAgo: [9, 5], qty: [2, 1] },
    { pid: 9, name: 'Novel: The Silent Patient', price: 349, daysAgo: [8, 4, 2, 1], qty: [4, 3, 2, 3] }
  ];
  const orders = [];
  let id = 1700000000000;
  specs.forEach(spec => {
    spec.daysAgo.forEach((d, i) => {
      let status = 'Delivered';
      if (d <= 1) status = 'Processing';
      else if (d === 2) status = 'Shipped';
      else if (d === 3) status = 'Out for Delivery';
      
      orders.push({
        id: id++,
        userId: 1,
        items: [{ productId: spec.pid, name: spec.name, price: spec.price, quantity: spec.qty[i] }],
        total: spec.price * spec.qty[i],
        status: status,
        createdAt: new Date(now - d * day).toISOString()
      });
    });
  });
  // Sort orders by newest first
  return orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData(), null, 2));
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

module.exports = { readDB, writeDB };
