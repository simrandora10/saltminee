import React, { useState } from 'react';
import { apiFetch } from '../utils/api';

export default function LoginForm({ onLogin }){
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  async function submit(e){
    e.preventDefault();
    const path = isRegister ? '/auth/register' : '/auth/login';
    const body = isRegister ? { name, email, password } : { email, password };
    const res = await apiFetch(path, { body, method: 'POST' });
    if (res && res.token) {
      onLogin(res.token, res.user);
    }
  }

  return (
    <div className="card auth">
      <h2>{isRegister ? 'Register' : 'Login'}</h2>
      <form onSubmit={submit}>
        {isRegister && <input placeholder="Name" value={name} onChange={e=>setName(e.target.value)} />}
        <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        <div className="row">
          <button type="submit">{isRegister ? 'Register' : 'Login'}</button>
          <button type="button" onClick={()=>setIsRegister(!isRegister)} className="link">{isRegister ? 'Have an account? Login' : 'New? Register'}</button>
        </div>
      </form>
    </div>
  );
}
