import { useState } from 'react';
import api from '../api/axios';

export default function CheckIn() {
  const [code, setCode] = useState('');
  const [result, setResult] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setResult({ type: '', text: '' });
    if (!code.trim()) {
      setResult({ type: 'error', text: 'Enter a ticket code.' });
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/checkin', { ticketCode: code.trim().toUpperCase() });
      const student = data.student?.name || data.studentName || data.user?.name || '';
      const title = data.event?.title || data.eventTitle || '';
      setResult({
        type: 'success',
        text: `Checked in${student ? `: ${student}` : ''}${title ? ` for ${title}` : ''}`,
      });
      setCode('');
    } catch (err) {
      setResult({ type: 'error', text: err.response?.data?.message || 'Check-in failed.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card auth-card">
      <h2>Ticket check-in</h2>
      <p className="hint">Type the code shown under the student's QR code.</p>
      {result.text && <p className={result.type === 'error' ? 'error' : 'success'}>{result.text}</p>}
      <form onSubmit={submit}>
        <label>Ticket code</label>
        <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. 9611BCB68625" />
        <button type="submit" disabled={loading}>{loading ? 'Checking...' : 'Check in'}</button>
      </form>
    </div>
  );
}