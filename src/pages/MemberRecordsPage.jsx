import { useEffect, useState } from 'react';
import { request } from '../api.js';
import { getMembers } from '../services/member.service.js';
import { getSessions } from '../services/session.service.js';
import { PageHeading } from '../components/Feedback.jsx';

export default function MemberRecordsPage({ kind, memberId }) {
  const [members, setMembers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [selected, setSelected] = useState(memberId || '');
  const [sessionId, setSessionId] = useState('');
  const [registrations, setRegistrations] = useState([]);
  const [period, setPeriod] = useState(new Date().toISOString().slice(0,7));
  const [monthlyFee, setMonthlyFee] = useState(0);
  const [amount, setAmount] = useState(0);
  const [isPaid, setIsPaid] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  const base = '/api/members';

  useEffect(() => {
    getMembers().then(setMembers).catch(e => setError(e.message));
    if (kind === 'registrations')
      getSessions().then(setSessions).catch(e => setError(e.message));
  }, [kind]);

  async function load() {
    if (!selected) return;
    if (kind === 'registrations') {
      setRegistrations(await request(`${base}/registrations/${selected}`));
    } else {
      const fee = await request(`${base}/getMemberMonthlyFee/${selected}`);
      const due = await request(`${base}/getMemberDue/${selected}/${period}`);
      setMonthlyFee(fee.monthlyFee);
      setAmount(due.amount);
      setIsPaid(due.isPaid);
    }
  }

  useEffect(() => {
    setError('');
    setNotice('');
    setReady(false);
    setRegistrations([]);
    if (!selected || (kind === 'dues' && !period)) return;
    load().then(() => setReady(true)).catch(e => setError(e.message));
  }, [selected, period, kind]);

  async function action(work, message) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await work();
      await load();
      setNotice(message);
    } catch(e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading
        title={kind === 'registrations' ? 'Rezervasyon Kayitlari' : 'Odemeler'}
        description="Muzisyen kayitlarini ve odemelerini yonetin."
      />

      {notice && <p className="success">{notice}</p>}
      {error && <p role="alert" style={{color:'#f87171'}}>{error}</p>}

      <section className="panel form-panel">
        <label className="field">
          <span>Muzisyen seciniz</span>
          <select value={selected} disabled={busy}
            onChange={e => setSelected(e.target.value)}>
            <option value="">Muzisyen sec</option>
            {members.map(m => (
              <option key={m.id} value={m.id}>
                {m.name} - #{m.id}
              </option>
            ))}
          </select>
        </label>
      </section>

      {selected && kind === 'registrations' && ready && (
        <section className="panel form-panel">
          <h2>Yeni rezervasyon kaydi</h2>
          <label className="field">
            <span>Rezervasyon</span>
            <select value={sessionId}
              onChange={e => setSessionId(e.target.value)}>
              <option value="">Rezervasyon sec</option>
              {sessions.map(s => (
                <option key={s.id} value={s.id}>
                  {s.date} {s.time} - {s.lesson} - {s.room}
                </option>
              ))}
            </select>
          </label>

          <button className="button primary"
            disabled={busy || !sessionId}
            onClick={() => action(
              () => request(`${base}/registrations/${selected}`, {
                method:'POST',
                body:{sessionId:Number(sessionId)}
              }), 'Muzisyen rezervasyona eklendi.'
            )}>Kaydet</button>

          <h2>Mevcut rezervasyonlar</h2>

          {registrations.length === 0 && <p>Kayit bulunmuyor.</p>}

          {registrations.map(r => (
            <article key={r.id} className="catalog-card">
              <h3>{r.lesson}</h3>
              <p>{r.date} - {r.time}</p>
              <button className="button secondary" disabled={busy}
                onClick={() => {
                  if (!window.confirm('Bu kayit silinsin mi?')) return;
                  action(
                    () => request(`${base}/registrations/${selected}/${r.id}`, {
                      method:'DELETE'
                    }), 'Rezervasyon kaydi silindi.'
                  );
                }}>Kaydi sil</button>
            </article>
          ))}
        </section>
      )}

      {selected && kind === 'dues' && (
        <section className="panel form-panel">
          <h2>Odeme yonetimi</h2>

          <label className="field">
            <span>Donem</span>
            <input type="month" value={period} disabled={busy}
              onChange={e => setPeriod(e.target.value)}/>
          </label>

          {ready && <>
            <label className="field">
              <span>Aylik ucret (TL)</span>
              <input type="number" min="0" step="0.01"
                value={monthlyFee}
                onChange={e => setMonthlyFee(e.target.value)}/>
            </label>

            <button className="button secondary"
              disabled={busy || monthlyFee === '' || Number(monthlyFee) < 0}
              onClick={() => action(
                () => request(`${base}/updateMemberMonthlyFee/${selected}`, {
                  method:'PUT',
                  body:{monthlyFee:Number(monthlyFee)}
                }), 'Aylik ucret guncellendi.'
              )}>Ucreti guncelle</button>

            <label className="field">
              <span>Odeme tutari (TL)</span>
              <input type="number" min="0" step="0.01"
                value={amount}
                onChange={e => setAmount(e.target.value)}/>
            </label>

            <label className="field">
              <span>Odeme durumu</span>
              <select value={String(isPaid)}
                onChange={e => setIsPaid(e.target.value === 'true')}>
                <option value="false">Bekliyor</option>
                <option value="true">Odendi</option>
              </select>
            </label>

            <button className="button primary"
              disabled={busy || amount === '' || Number(amount) < 0}
              onClick={() => action(
                () => request(`${base}/updateMemberDue/${selected}/${period}`, {
                  method:'PUT',
                  body:{amount:Number(amount),isPaid}
                }), 'Odeme kaydedildi.'
              )}>Odemeyi kaydet</button>
          </>}
        </section>
      )}
    </>
  );
}
