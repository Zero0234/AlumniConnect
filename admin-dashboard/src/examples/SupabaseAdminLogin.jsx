import React, { useState } from 'react';
import { loginAdmin } from '../lib/adminAuth.js';

// Use this as the sign-in handler for the existing Login component.
// The real admin login uses email/password and checks the role through the API.
export function useAdminLogin(onSuccess) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function signIn(email, password) {
    setLoading(true);
    setError('');
    try {
      const admin = await loginAdmin(email, password);
      onSuccess?.(admin);
      return admin;
    } catch (err) {
      setError(err.message || 'Unable to sign in.');
      throw err;
    } finally {
      setLoading(false);
    }
  }

  return { signIn, loading, error };
}
