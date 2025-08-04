const { createUser, getUserById } = require("./user.model");

// Patch user details
async function registerUser(req, res) {
    const userdetails = { ...req.body };

    try {
        const newUser = await createUser(userdetails);
        if (!newUser) {
            return res.status(400).json({ error: 'Invalid user data' });
        }

        res.status(200).json(newUser);
    } catch (error) {
        console.error('Registration Error', error)
        res.status(500).json({ error: 'Server Error' })
    }
}

// get a user
async function getUser(req, res) {
  try {
    const userId = req.params.id
    if(!userId){
      return res.status(400).json({ error: 'User ID is required'})
    }

    const user = await getUserById(userId);
    if(!user){
      return res.status(400).json({ error: 'User not found'})
    }

    res.status(200).json(user);
  } catch (error) {
    console.error('Error fetching user by ID:', error);
    res.status(500).json({ error: 'Server error'})
  }
}

module.exports = {
    registerUser,
    getUser
};