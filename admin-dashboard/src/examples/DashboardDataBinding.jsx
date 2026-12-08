import React, { useEffect, useState } from 'react';
import { adminService } from '../services/adminService.js';

// Reference pattern for replacing the hard-coded Dashboard values in App.jsx.
export function useDashboardData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    adminService.dashboard()
      .then((result) => { if (!cancelled) setData(result.data); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return { data, loading, error };
}
