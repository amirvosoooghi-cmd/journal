'use client';
import { useState } from 'react';
export default function LoginScreen(){
 const [code,setCode]=useState(''); const [error,setError]=useState(''); const [busy,setBusy]=useState(false);
 async function submit(e:React.FormEvent){e.preventDefault();setBusy(true);setError('');try{const r=await fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code})});if(r.ok){location.reload();return;}setError('Incorrect access code. Try again.');}catch{setError('Unable to sign in. Please try again.');}setBusy(false);setCode('');}
 return <main className="login-shell"><section className="login-card"><div className="login-wordmark">VOSOOGHI</div><div className="login-eyebrow">PRIVATE TRADING JOURNAL</div><h1>Welcome back</h1><p>Your market. Your process. Your edge.</p><form onSubmit={submit}><label>ACCESS CODE<input type="password" inputMode="numeric" autoComplete="current-password" maxLength={32} placeholder="Enter your code" value={code} onChange={e=>setCode(e.target.value)} autoFocus/></label><button disabled={busy||!code.trim()}>{busy?'UNLOCKING…':'UNLOCK JOURNAL'}</button>{error&&<div className="form-error">{error}</div>}</form><div className="login-foot">SESSION REMAINS ACTIVE FOR 7 DAYS</div></section></main>;
}
