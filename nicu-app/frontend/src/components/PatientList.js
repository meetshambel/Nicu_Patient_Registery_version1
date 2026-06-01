// ============================================================
// PatientList.js – Paginated table with export buttons
// ============================================================
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { recordsApi, exportCsvUrl, exportExcelUrl } from '../api';

const CONDITION_COLORS = {
  Improved: 'bg-green-100 text-green-800',
  Died:     'bg-red-100 text-red-800',
  Transfer: 'bg-blue-100 text-blue-800',
  LAMA:     'bg-yellow-100 text-yellow-800',
};

export default function PatientList() {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchRecords = useCallback(async (page=1, limit=10, q='') => {
    setLoading(true);
    try {
      const res = await recordsApi.getAll(page, limit, q);
      setRecords(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error(`Failed to load records: ${err.message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords(1, pagination.limit, search);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchRecords(1, pagination.limit, search);
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await recordsApi.delete(deleteId);
      toast.success('Record deleted');
      setDeleteId(null);
      fetchRecords(pagination.page, pagination.limit, search);
    } catch (err) {
      toast.error(`Delete failed: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async (type) => {
  const url = type === 'csv' ? exportCsvUrl : exportExcelUrl;

  try {
    toast.info(`⬇️ Preparing ${type.toUpperCase()} download...`);

    const res = await fetch(url);

    if (!res.ok) {
      throw new Error('Export failed');
    }

    const blob = await res.blob();

    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');

    a.href = downloadUrl;
    a.download = type === 'csv' ? 'nicu_records.csv' : 'nicu_records.xlsx';

    document.body.appendChild(a);
    a.click();

    a.remove();
    window.URL.revokeObjectURL(downloadUrl);

    toast.success(`✅ ${type.toUpperCase()} downloaded`);
  } catch (err) {
    console.error(err);
    toast.error(`❌ Export failed: ${err.message}`);
  }
};

  return (
    <div>
      {/* Top bar */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-800">Patient Records</h2>
            <p className="text-sm text-gray-500">{pagination.total} total records</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button onClick={() => handleExport('csv')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium transition-all shadow-sm">
              📄 Export CSV
            </button>

            <button onClick={() => handleExport('excel')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-all shadow-sm">
              📊 Export Excel
            </button>

            <button onClick={() => navigate('/new')}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition-all shadow-sm">
              ➕ New Record
            </button>
          </div>
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2 mt-3">
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by hospital, diagnosis, category..."
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-200"/>

          <button type="submit"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium">
            🔍 Search
          </button>

          {search && (
            <button type="button"
              onClick={() => { setSearch(''); fetchRecords(1, pagination.limit, ''); }}
              className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50">
              ✕
            </button>
          )}
        </form>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="animate-spin rounded-full h-10 w-10 border-4 border-blue-600 border-t-transparent"/>
          </div>
        ) : records.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <div className="text-5xl mb-3">📭</div>
            <p className="text-lg font-medium">No records found</p>
            <p className="text-sm">Try a different search or add a new patient</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-blue-900 to-blue-700 text-white">
                  <th className="px-4 py-3 text-left font-semibold">ID</th>
                  <th className="px-4 py-3 text-left font-semibold">Hospital</th>
                  <th className="px-4 py-3 text-left font-semibold">Sex</th>
                  <th className="px-4 py-3 text-left font-semibold">Age (h)</th>
                  <th className="px-4 py-3 text-left font-semibold">GA (wks)</th>
                  <th className="px-4 py-3 text-left font-semibold">Weight (kg)</th>
                  <th className="px-4 py-3 text-left font-semibold">Category</th>
                  <th className="px-4 py-3 text-left font-semibold">Condition</th>
                  <th className="px-4 py-3 text-left font-semibold">Actions</th>
                </tr>
              </thead>

              <tbody>
                {records.map((rec, i) => (
                  <tr key={rec.id} className={`border-b border-gray-100 hover:bg-blue-50 transition-colors ${i%2===0?'bg-white':'bg-gray-50'}`}>
                    <td className="px-4 py-3 font-mono font-bold text-blue-700">#{rec.id}</td>
                    <td className="px-4 py-3">
                      <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs font-medium">{rec.Hospital_Name}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${rec.Sex==='M'?'bg-sky-100 text-sky-700':'bg-pink-100 text-pink-700'}`}>{rec.Sex==='M'?'♂ M':'♀ F'}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{rec.AgeInHour}</td>
                    <td className="px-4 py-3 text-gray-700">{rec.GA}</td>
                    <td className="px-4 py-3 text-gray-700">{rec.weight}</td>
                    <td className="px-4 py-3">
                      <span className="bg-purple-100 text-purple-800 px-2 py-0.5 rounded text-xs font-medium">{rec.DiseaseCategory}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold ${CONDITION_COLORS[rec.DischargeCondition]||'bg-gray-100 text-gray-700'}`}>
                        {rec.DischargeCondition}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <button onClick={() => navigate(`/edit/${rec.id}`)}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-medium transition-all">
                          ✏️ Edit
                        </button>
                        <button onClick={() => setDeleteId(rec.id)}
                          className="px-3 py-1 bg-red-500 hover:bg-red-600 text-white rounded text-xs font-medium transition-all">
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}