import { useEffect, useState } from 'react';
import api from '../api/axios';

const formatDate = (d) =>
  new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

const emptyForm = { title: '', description: '', venue: '', date: '', seatLimit: '' };

export default function Admin() {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [openId, setOpenId] = useState(null);
  const [attendees, setAttendees] = useState([]);

  const loadEvents = async () => {
    try {
      const { data } = await api.get('/events');
      setEvents(data.events || []);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not load events.' });
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const createEvent = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });
    if (!form.title || !form.venue || !form.date || !form.seatLimit) {
      setMessage({ type: 'error', text: 'Title, venue, date and seat limit are required.' });
      return;
    }
    try {
      await api.post('/events', {
        title: form.title,
        description: form.description,
        venue: form.venue,
        date: new Date(form.date).toISOString(),
        seatLimit: Number(form.seatLimit),
      });
      setMessage({ type: 'success', text: 'Event created.' });
      setForm(emptyForm);
      loadEvents();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not create event.' });
    }
  };

  const toggleAttendees = async (id) => {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    try {
      const { data } = await api.get(`/events/${id}/registrations`);
      setAttendees(data.registrations || data.data || []);
      setOpenId(id);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not load attendees.' });
    }
  };

  return (
    <div>
      <h2>Admin dashboard</h2>
      {message.text && <p className={message.type === 'error' ? 'error' : 'success'}>{message.text}</p>}

      <div className="card">
        <h3>Create event</h3>
        <form onSubmit={createEvent}>
          <label>Title</label>
          <input name="title" value={form.title} onChange={handleChange} />
          <label>Description</label>
          <textarea name="description" value={form.description} onChange={handleChange} rows="3" />
          <label>Venue</label>
          <input name="venue" value={form.venue} onChange={handleChange} />
          <label>Date and time</label>
          <input type="datetime-local" name="date" value={form.date} onChange={handleChange} />
          <label>Seat limit</label>
          <input type="number" min="1" name="seatLimit" value={form.seatLimit} onChange={handleChange} />
          <button type="submit" style={{ marginTop: 16 }}>Create event</button>
        </form>
      </div>

      <h3>All events</h3>
      {events.map((ev) => (
        <div className="card" key={ev._id}>
          <h3>{ev.title}</h3>
          <p className="hint">📍 {ev.venue} · 📅 {formatDate(ev.date)}</p>
          <p>
            Registered: <strong>{ev.registeredCount}</strong> / {ev.seatLimit}
          </p>
          <button onClick={() => toggleAttendees(ev._id)}>
            {openId === ev._id ? 'Hide attendees' : 'View attendees'}
          </button>

          {openId === ev._id && (
            <div style={{ marginTop: 12 }}>
              {attendees.length === 0 ? (
                <p className="hint">No registrations yet.</p>
              ) : (
                <table className="table">
                  <thead>
                    <tr><th>Name</th><th>Email</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {attendees.map((a) => (
                      <tr key={a._id}>
                        <td>{a.user?.name || a.name}</td>
                        <td>{a.user?.email || a.email}</td>
                        <td>{a.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}