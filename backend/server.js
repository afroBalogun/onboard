const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;
const cors = require('cors');

// Allow only localhost:5173
app.use(cors({
  origin: 'http://localhost:5173'
}));

// Middleware
app.use(express.json());

// Routes
const userRoutes = require('./src/users/user.route');
app.use('/api/users', userRoutes);

app.get('/', (req, res) => {
  res.send('Server is running!');
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
