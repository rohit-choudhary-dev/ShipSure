import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import './OrderDetailPage.css';
const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000/api';
export default function OrderDetailPage() {
    const { id } = useParams(); const navigate = useNavigate();
    const [order, setOrder] = useState(null); const [error, setError] = useState('');
    const load = () => {
        const token = localStorage.getItem('access_token');
        if (!token) { navigate('/login'); return; }
        fetch(`${API_BASE}/orders/${id}/`, { headers: { Authorization: `Bearer ${token}` } })
            .then(async (r) => { if (r.status === 401 || r.status === 403) { navigate('/login'); return null; } if (!r.ok) throw new Error('Order not found.'); return r.json(); })
            .then((d) => d && setOrder(d)).catch((e) => setError(e.message));
    };
    useEffect(load, [id, navigate]);
    const act = async (action) => {
        const token = localStorage.getItem('access_token');
        const messages = {
            CONFIRMED: 'Your order is confirmed',
            ASK_PREPAID: 'Asked customer for prepaid',
            CANCELLED: 'Your order is cancelled',
        };
        try {
            const r = await fetch(`${API_BASE}/orders/${id}/take_action/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify({ action_taken: action }),
            });
            if (!r.ok) { alert('Something went wrong. Try again.'); return; }
            alert(messages[action]);
            load();
        } catch (e) { alert('Something went wrong. Try again.'); }
    };
    if (error) return <div className="od-msg">{error}</div>;
    if (!order) return <div className="od-msg">Loading...</div>;
    const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
    const percent = order.risk_percent ?? Math.round((order.risk_score || 0) * 100);
    const level = (order.risk_level || '').toLowerCase();
    const points = [31, 22, 16, 9, 6, 4];
    const done = order.action_taken && order.action_taken !== 'NONE';
    const fields = [
        ['Product category', order.product_category || order.product_name],
        ['Amount', money(order.order_amount)],
        ['Payment mode', order.payment_method],
        ['Pincode', `${order.pincode} · ${order.city}`],
        ['Customer', order.customer_name],
        ['Discount', `${order.discount_percent || 0}%`],
        ['Customer history', order.past_orders ? `${order.past_orders} past orders` : 'First order'],
        ['Past returns', order.past_returns],
    ];
    return (
        <div className="od-page"><main className="od-main">
            <button className="od-back" onClick={() => navigate(-1)}>← Back to orders</button>
            <div className="od-head"><h1>Order #{order.external_order_id}</h1>
                <span className={`od-pill ${level}`}>{percent}% return risk · {order.risk_level}</span></div>
            <section className="od-layout">
                <div className="od-left">
                    <div className="od-card"><h2>Order details</h2>
                        <div className="od-fields">{fields.map(([k, v]) => <div key={k}><span>{k}</span><b>{v}</b></div>)}</div>
                    </div>
                    <div className="od-card"><h2>Suggested action</h2>
                        <p>Confirm this order by call or WhatsApp before shipping, or ask the customer to pay online.</p>
                        {done && <p><b>Action taken: {order.action_taken}</b></p>}
                        <div className="od-actions">
                            <button className="od-primary" disabled={done} onClick={() => act('CONFIRMED')}>Mark as confirmed</button>
                            <button disabled={done} onClick={() => act('ASK_PREPAID')}>Ask for prepaid</button>
                            <button className="od-danger" disabled={done} onClick={() => act('CANCELLED')}>Cancel order</button>
                        </div>
                    </div>
                </div>
                <div className="od-card"><h2>Why is this order risky?</h2>
                    <p className="od-sub">Top factors pushing the risk score up or down</p>
                    {(order.reasons || []).length === 0 && <p>No risk reasons found.</p>}
                    {(order.reasons || []).map((r, i) => (
                        <div className="od-factor" key={r}>
                            <div><span>{r}</span><b>+{points[i] || 3}</b></div>
                            <div className="od-track"><i className={i < 2 ? 'red' : 'orange'} style={{ width: `${Math.max(12, 72 - i * 18)}%` }} /></div>
                        </div>
                    ))}
                </div>
            </section>
        </main></div>
    );
}