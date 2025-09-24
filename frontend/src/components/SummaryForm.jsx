import React, { useState } from 'react';
import { apiFetch } from '../utils/api';

export default function SummaryForm({ token, onCreated }){
  const [inputType, setInputType] = useState('text');
  const [input, setInput] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e){
    e.preventDefault();
    setLoading(true);
    const body = { inputType, input, sourceUrl };
    const res = await apiFetch('/summaries', { body, method: 'POST', token });
    setLoading(false);
    if (res) {
      alert('Summary created');
      setInput('');
      setSourceUrl('');
      if (onCreated) onCreated();
    }
  }

  return (
    <div className="card">
      <h3>Create summary</h3>
      <form onSubmit={submit}>
        <select value={inputType} onChange={e=>setInputType(e.target.value)}>
          <option value="text">Text</option>
          <option value="html">HTML</option>
          <option value="json">JSON</option>
        </select>
        <input placeholder="Source URL (optional)" value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} />
        <textarea placeholder='Paste product JSON or description here (keep it clean — avoid timestamps/logs). Example: {"title":"Acer...","price":499.99,"description":"..."}' value={input} onChange={e=>setInput(e.target.value)} rows={8}></textarea>
        <div className="row">
          <button type="submit" disabled={loading}>{loading ? 'Summarizing...' : 'Summarize (OpenAI)'}</button>
          <button type="button" onClick={()=>{ setInput(''); setSourceUrl(''); }}>Clear</button>
        </div>
      </form>
    </div>
  );
}
