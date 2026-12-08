import React, { useEffect, useState } from 'react';
import { adminService } from '../services/adminService.js';
import { toAlumniRow } from './viewAdapters.js';

// Reference data-loading pattern for the existing AlumniRecords page.
// It returns normalized objects; convert only when rendering the legacy table.
export function useAlumniRecords({ search = '', batchYear = '', employmentStatus = '' } = {}) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    adminService.alumni.list({ search, batch_year: batchYear, employment_status: employmentStatus })
      .then(({ data }) => { if (!cancelled) setRecords(data || []); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [search, batchYear, employmentStatus]);

  return { records, tableRows: records.map(toAlumniRow), loading, error, setRecords };
}
