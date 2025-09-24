import React from 'react';
import { apiFetch } from '../utils/api';

export default function SummaryList({ summaries = [], token, onDeleted }){
  async function remove(id){
    if(!confirm('Delete this summary?')) return;
    await apiFetch('/summaries/' + id, { method: 'DELETE', token });
    if (onDeleted) onDeleted();
  }

  if (!summaries.length) return <div className="card">No summaries yet. Create one.</div>;

  return (
    <div>
      {summaries.map(s => {
        const parsed = s.aiMetadata && s.aiMetadata.parsed ? s.aiMetadata.parsed : null;
        return (
        <div key={s._id} className="card summary">
          <div className="meta">
            <div>
              <strong style={{fontSize:16}}>{parsed?.title || s.extracted?.title || 'Untitled'}</strong>
              <div className="small">{parsed?.heading}</div>
            </div>
            <div style={{textAlign:'right'}}>
              <div style={{fontWeight:700}}>{parsed?.price ? '₹' + parsed.price : ''}</div>
              <div style={{fontSize:12, color:'#666'}}>{new Date(s.createdAt).toLocaleString()}</div>
            </div>
          </div>
          <div style={{marginTop:8}}>
            <ul>
              {(parsed && parsed.bullets && parsed.bullets.length) ? parsed.bullets.map((b,i)=><li key={i}>{b}</li>) : (s.aiSummary || []).map((b,i)=><li key={i}>{b}</li>)}
            </ul>
            {(parsed && parsed.pros && parsed.pros.length) && <div><strong>Pros:</strong> {parsed.pros.join(' · ')}</div>}
            {(parsed && parsed.cons && parsed.cons.length) && <div><strong>Cons:</strong> {parsed.cons.join(' · ')}</div>}
            {(parsed && parsed.recommendation) && <div style={{marginTop:6}}><em>{parsed.recommendation}</em></div>}
          </div>
          <div className="row" style={{marginTop:8}}>
            <button onClick={()=>remove(s._id)}>Delete</button>
            <div style={{marginLeft:'auto', fontSize:12, color:'#666'}}>{s.aiMetadata && s.aiMetadata.model ? s.aiMetadata.model : 'mock'}</div>
          </div>
        </div>
        );
      })}
    </div>
  );
}
