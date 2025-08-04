const client = require("../db");

// Get all Users
async function getUsersFromModel() {
    const result = await client.query('SELECT * FROM users');
    // console.log(result.rows);

    return result.rows;
}

// Create or Update User
async function createUser(userdetails) {
    const filteredEntries = Object.entries(userdetails).filter(
        ([key, value]) => value !== null && value !== undefined && value !== ''
    );

    if (filteredEntries.length === 0) return null;

    const fields = filteredEntries.map(([key]) => key);
    const values = filteredEntries.map(([_, value]) => value);
    const setClause = fields.map((field, index) => `${field} = $${index + 1 + values.length}`).join(', ');

    // Determine conflict field based on document type
    const conflictField = userdetails.documentType === 'bvn' ? 'bvn' : 'passport';

    const result = await client.query(
        `INSERT INTO users (${fields.join(', ')})
     VALUES (${fields.map((_, index) => `$${index + 1}`).join(', ')})
     ON CONFLICT (${conflictField}) DO UPDATE SET ${setClause}
     RETURNING *`,
        [...values, ...values]
    );

    return result.rows[0] || null;
}

// Get User by ID
async function getUserById(id) {
    const result = await client.query('SELECT * FROM users WHERE id = $1', [id]);
    return result.rows[0];
}

module.exports = {
    getUsersFromModel,
    createUser,
    getUserById
};