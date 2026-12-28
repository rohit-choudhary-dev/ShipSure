import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import './SignupPage.css';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000/api';

export default function SignupPage() {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState({});
    const [form, setForm] = useState({
        business_name: '', owner_name: '', gstin: '', marketplace: 'Meesho',
        marketplace_other: '', seller_id: '', phone: '', email: '', password: '',
    });
    const set = (k, v) => { setForm({ ...form, [k]: v }); setErrors({ ...errors, [k]: '' }); };
    const err = (k) => errors[k] && <span className="error">{Array.isArray(errors[k]) ? errors[k][0] : errors[k]}</span>;

    const submit = async (e) => {
        e.preventDefault();
        setLoading(true); setErrors({});
        try {
            if (step === 1) {
                const res = await fetch(`${API_BASE}/verify-gst/`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ gstin: form.gstin.trim().toUpperCase() }),
                });
                const data = await res.json();
                if (!res.ok) { setErrors({ gstin: data.error }); return; }
                setStep(2); return;
            }
            const res = await fetch(`${API_BASE}/signup/`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...form, gstin: form.gstin.trim().toUpperCase(), email: form.email.trim().toLowerCase() }),
            });
            const data = await res.json();
            if (!res.ok) { setErrors(data); setStep(1); return; }
            alert(data.message); navigate('/login');
        } catch { setErrors({ non_field_errors: 'Could not connect to the server.' }); }
        finally { setLoading(false); }
    };

    return (
        <div className="signup-page">
            <aside className="signup-left">
                <div className="logo"><span className="logo-icon">⛨</span> ShipSure</div>
                <div>
                    <h1>Stop paying for parcels that come back.</h1>
                    <p>Every COD order that returns costs you twice. ShipSure predicts which orders will fail, before you pack them.</p>
                </div>
                <div className="left-stats">
                    <div><strong>3 models</strong><span>RTO · Return · Fraud</span></div>
                    <div><strong>Seller-only</strong><span>GST-verified accounts</span></div>
                </div>
            </aside>
            <main className="signup-right">
                <form className="signup-card" onSubmit={submit}>
                    <p className="step-text">STEP {step} OF 2 · {step === 1 ? 'BUSINESS DETAILS' : 'REVIEW'}</p>
                    <h2>Create your seller account</h2>
                    <p className="card-sub">GST-verified sellers only. Takes about 2 minutes.</p>
                    {step === 1 ? <>
                        <div className="grid-2">
                            <div className="field"><label>Business name</label><input placeholder="Sharma Textiles" value={form.business_name} onChange={e => set('business_name', e.target.value)} required />{err('business_name')}</div>
                            <div className="field"><label>Owner name</label><input placeholder="Rohit Sharma" value={form.owner_name} onChange={e => set('owner_name', e.target.value)} required />{err('owner_name')}</div>
                            <div className="field"><label>GSTIN</label><input placeholder="07ABCDE1234F1Z5" maxLength={15} value={form.gstin} onChange={e => set('gstin', e.target.value.toUpperCase())} required />{err('gstin')}</div>
                            <div className="field"><label>Marketplace</label>
                                <select value={form.marketplace} onChange={e => set('marketplace', e.target.value)}>
                                    <option>Meesho</option><option>Amazon</option><option>Flipkart</option><option>Shopify</option><option>Myntra</option><option>Other</option>
                                </select>{err('marketplace')}</div>
                            {form.marketplace === 'Other' && <div className="field"><label>Marketplace name</label><input placeholder="Enter marketplace" value={form.marketplace_other} onChange={e => set('marketplace_other', e.target.value)} required />{err('marketplace_other')}</div>}
                            <div className="field"><label>Seller ID</label><input placeholder="Your marketplace seller ID" value={form.seller_id} onChange={e => set('seller_id', e.target.value)} required />{err('seller_id')}</div>
                            <div className="field"><label>Phone</label><input placeholder="98765 43210" maxLength={10} value={form.phone} onChange={e => set('phone', e.target.value.replace(/\D/g, ''))} required />{err('phone')}</div>
                        </div>
                        <div className="field"><label>Work email</label><input type="email" placeholder="you@business.in" value={form.email} onChange={e => set('email', e.target.value)} required />{err('email')}</div>
                        <div className="field"><label>Password</label><input type="password" placeholder="8 characters, 1 uppercase, 1 number, 1 symbol" maxLength={8} value={form.password} onChange={e => set('password', e.target.value)} required />{err('password')}</div>
                        {errors.non_field_errors && <span className="error">{errors.non_field_errors}</span>}
                        <button className="continue-btn" disabled={loading}>{loading ? 'Verifying GSTIN...' : 'Continue'}</button>
                    </> : <>
                        <div className="review">
                            <p><span>Business</span>{form.business_name}</p>
                            <p><span>Owner</span>{form.owner_name}</p>
                            <p><span>GSTIN</span>{form.gstin}</p>
                            <p><span>Marketplace</span>{form.marketplace === 'Other' ? form.marketplace_other : form.marketplace}</p>
                            <p><span>Seller ID</span>{form.seller_id}</p>
                            <p><span>Phone</span>{form.phone}</p>
                            <p><span>Email</span>{form.email}</p>
                        </div>
                        <button className="continue-btn" disabled={loading}>{loading ? 'Creating account...' : 'Create account'}</button>
                        <button type="button" className="back-btn" onClick={() => setStep(1)}>← Back</button>
                    </>}
                    <p className="login-text">Already a seller? <Link to="/login">Log in</Link></p>
                </form>
            </main>
        </div>
    );
}