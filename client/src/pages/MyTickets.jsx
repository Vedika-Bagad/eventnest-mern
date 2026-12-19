import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import api from '../api/axios';

const formatDate = (d) =>
  new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export default function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/registrations/me');
        const list = data.registrations || data.data || data.tickets || [];
        setTickets(list.filter((t) => t.status !== 'cancelled'));
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load your tickets.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <p>Loading tickets...</p>;

  return (
    <div>
      <h2>My Tickets</h2>
      {error && <p className="error">{error}</p>}
      {!error && tickets.length === 0 && (
        <div className="card">You have no tickets yet. Register for an event first.</div>
      )}

      {tickets.map((t) => (
        <div className="card ticket" key={t._id}>
          <div>
            <h3>{t.event?.title}</h3>
            <p className="hint">📍 {t.event?.venue} · 🗓 {t.event?.date && formatDate(t.event.date)}</p>
            <p>
              Ticket code: <strong>{t.ticketCode}</strong>
            </p>
            <p>
              Status:{' '}
              <span className={t.status === 'attended' ? 'badge attended' : 'badge'}>
                {t.status === 'attended' ? 'Checked in' : 'Registered'}
              </span>
            </p>
          </div>
          <QRCodeSVG value={t.ticketCode} size={110} />
        </div>
      ))}
    </div>
  );
}