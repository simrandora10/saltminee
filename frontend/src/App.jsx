import React, { useState, useEffect } from 'react';
import LoginForm from './components/LoginForm';
import SummaryForm from './components/SummaryForm';
import SummaryList from './components/SummaryList';
import ComparePanel from './components/ComparePanel';
import { apiFetch } from './utils/api';

export default function App(){
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [user, setUser] = useState(null);
  const [summaries, setSummaries] = useState([]);

  useEffect(()=>{ if(token){ localStorage.setItem('token', token); fetchSummaries(); } else { localStorage.removeItem('token'); setSummaries([]); } }, [token]);

  async function fetchSummaries(){
    const res = await apiFetch('/summaries', { method: 'GET', token });
    if (res && res.summaries) setSummaries(res.summaries);
  }

  if(!token) return <div className="center"><LoginForm onLogin={(t,u)=>{ setToken(t); setUser(u); }} /></div>;

  return (
    <div className="app">
      <header className="topbar">
        <h1>AI Shopping Companion</h1>
        <div>
          <button onClick={()=>{ setToken(null); setUser(null); }}>Logout</button>
        </div>
      </header>
      <main className="main">
        <aside className="left">
          <SummaryForm token={token} onCreated={fetchSummaries} />
          <ComparePanel token={token} summaries={summaries} />
        </aside>
        <section className="right">
          <SummaryList summaries={summaries} token={token} onDeleted={fetchSummaries} />
        </section>
      </main>
    </div>
  );
}
