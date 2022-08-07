/**
 * User Authentication middleware
 */
const bcrypt = require('bcrypt');

/*
 * Verify a plaintext password against a hashed password and return verification
 * @param input
 * @param hashed
 * @return bool
 */
export const verifyPassword = async (input: string, hashed: string): Promise<boolean> => {
    return await bcrypt.compare(input, hashed);
};
