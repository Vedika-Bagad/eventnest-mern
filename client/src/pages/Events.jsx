import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const formatDate = (d) =>
  new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export default function Events() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [myEventIds, setMyEventIds] = useState([]); // events this student is registered for
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const eventsRes = await api.get('/events');
      setEvents(eventsRes.data.events || []);

      if (user.role === 'student') {
        const mineRes = await api.get('/registrations/me');
        const list = mineRes.data.registrations || mineRes.data.data || mineRes.data.tickets || [];
        setMyEventIds(
          list
            .filter((r) => r.status !== 'cancelled')
            .map((r) => (typeof r.event === 'object' ? r.event._id : r.event))
        );
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not load events.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const register = async (id) => {
    setMessage({ type: '', text: '' });
    try {
      await api.post(`/events/${id}/register`);
      setMessage({ type: 'success', text: 'Registered! Find your QR ticket in My Tickets.' });
      load();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Registration failed.' });
    }
  };

  const cancel = async (id) => {
    setMessage({ type: '', text: '' });
    try {
      await api.delete(`/events/${id}/register`);
      setMessage({ type: 'success', text: 'Registration cancelled.' });
      load();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not cancel.' });
    }
  };

  if (loading) return <p>Loading events...</p>;

  return (
    <div>
      <h2>Upcoming events</h2>
      {message.text && <p className={message.type === 'error' ? 'error' : 'success'}>{message.text}</p>}
      {events.length === 0 && <div className="card">No events yet.</div>}

      {events.map((event) => {
        const registered = myEventIds.includes(event._id);
        const full = event.seatsLeft <= 0;
        return (
          <div className="card" key={event._id}>
            <h3>{event.title}</h3>
            {event.description && <p>{event.description}</p>}
            <p className="hint">📍 {event.venue} · 🗓 {formatDate(event.date)}</p>
            <p>
              Seats left: <strong>{event.seatsLeft}</strong> of {event.seatLimit}
            </p>
            {user.role === 'student' &&
              (registered ? (
                <button className="danger" onClick={() => cancel(event._id)}>Cancel registration</button>
              ) : (
                <button disabled={full} onClick={() => register(event._id)}>
                  {full ? 'Event full' : 'Register'}
                </button>
              ))}
          </div>
        );
      })}
    </div>
  );
}