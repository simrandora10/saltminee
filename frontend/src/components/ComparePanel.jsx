import React, { useState } from 'react';
import { apiFetch } from '../utils/api';

export default function ComparePanel({ summaries = [], token }){
  const [selected, setSelected] = useState([]);
  const [budget, setBudget] = useState('');
  const [features, setFeatures] = useState('');

  function toggle(id){
    setSelected(prev => prev.includes(id) ? prev.filter(x=>x!==id) : [...prev, id]);
  }

  async function compare(){
    if (selected.length < 2) return alert('Select at least 2 summaries');
    const desiredFeatures = features ? features.split(',').map(s=>s.trim()).filter(Boolean) : [];
    const body = { summaryIds: selected, criteria: { budget: budget ? Number(budget) : undefined, desiredFeatures } };
    const res = await apiFetch('/summaries/compare', { token, body, method: 'POST' });
    if (!res) return;
    // show a quick results modal (for now use alert + console)
    let msg = 'Ranking:\n' + res.ranking.map(r=> `${r.title} — score ${r.score} — price: ${r.price||'N/A'}`).join('\n');
    alert(msg);
    console.log('Compare results', res);
  }

  return (
    <div className="card">
      <h4>Compare</h4>
      <div className="small">Select summaries to compare</div>
      <div className="list-small">
        {summaries.map(s => (
          <label key={s._id} className="check">
            <input type="checkbox" checked={selected.includes(s._id)} onChange={()=>toggle(s._id)} /> {s.extracted?.title || s._id}
          </label>
        ))}
      </div>
      <input placeholder="Budget (optional, number)" value={budget} onChange={e=>setBudget(e.target.value)} />
      <input placeholder="Desired features (comma separated)" value={features} onChange={e=>setFeatures(e.target.value)} />
      <div className="row"><button onClick={compare}>Compare (OpenAI powered summaries)</button></div>
    </div>
  );
}
