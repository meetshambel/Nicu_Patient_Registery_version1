import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import PatientForm from './components/PatientForm';
import PatientList from './components/PatientList';

function NavLink({ to, children }) {
  const loc = useLocation();
  const active = loc.pathname === to;
  return (
    <Link to={to}
      className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
        active ? 'bg-white text-blue-800 shadow' : 'text-blue-100 hover:bg-blue-700'
      }`}>
      {children}
    </Link>
  );
}

function Layout() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-900 to-blue-700 shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white rounded-full p-2">
              <svg className="w-6 h-6 text-blue-800" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
              </svg>
            </div>
            <div>
              <h1 className="text-white font-bold text-lg leading-tight">NICU Patient Registry</h1>
              <p className="text-blue-200 text-xs">Neonatal Intensive Care Unit</p>
            </div>
          </div>
          <nav className="flex gap-2">
            <NavLink to="/">📋 Records</NavLink>
            <NavLink to="/new">➕ New Patient</NavLink>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<PatientList />} />
          <Route path="/new" element={<PatientForm />} />
          <Route path="/edit/:id" element={<PatientForm />} />
        </Routes>
      </main>

      <footer className="text-center py-4 text-gray-400 text-xs mt-8 border-t border-gray-200">
        NICU Patient Registry System — For clinical use only
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false}
        newestOnTop closeOnClick pauseOnHover />
      <Layout />
    </Router>
  );
}
