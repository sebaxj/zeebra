/**
 * User Authentication middleware
 */
import * as bcrypt from 'bcrypt';

/**
 * Verify a plaintext password against a hashed password and return verification
 * @param input
 * @param hashed
 * @return bool
 */
export async function verifyPassword(input: string, hashed: string): Promise<boolean> {
    return await bcrypt.compare(input, hashed);
}
