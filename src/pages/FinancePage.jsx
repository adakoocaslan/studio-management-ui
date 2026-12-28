import { useEffect, useState } from 'react';
import { request, studioDate, money } from '../api.js';

export default function FinancePage() {
  const [type, setType] = useState('monthly');
  const [date, setDate] = useState(studioDate());
  const [report, setReport] = useState(null);
  const [payments, setPayments] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    setError('');
    try {
      const [r, p] = await Promise.all([
        request(`/api/finance/report?type=${type}&date=${date}`),
        request('/api/trainer-payments')
      ]);
      setReport(r);
      setPayments(p);
    } catch (e) {
      setError(e.message);
    }
  }

  useEffect(() => {
    load();
  }, [type, date]);

  function edit(id, field, value) {
    setPayments(old => old.map(p =>
      p.sessionId === id ? {...p, [field]: value} : p
    ));
  }

  async function save(p) {
    if (p.amount === '' || !Number.isFinite(Number(p.amount)) ||
        Number(p.amount) < 0) {
      setError('Geçerli bir ödeme tutarı girin.');
      return;
    }

    setBusy(true);
    setError('');
    setNotice('');

    try {
      await request(`/api/trainer-payments/${p.sessionId}`, {
        method: 'PUT',
        body: {
          amount: Number(p.amount),
          isPaid: p.isPaid
        }
      });
      setNotice('Teknisyen ödemesi kaydedildi.');
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const periodPayments = report ? payments.filter(p =>
    p.date >= report.start && p.date <= report.end
  ) : [];

  const paid = periodPayments.filter(p => p.isPaid)
    .reduce((sum,p) => sum + Number(p.amount), 0);

  const pending = periodPayments.filter(p => !p.isPaid)
    .reduce((sum,p) => sum + Number(p.amount), 0);

  return (
    <section>
      <h1>Finans ve Raporlar</h1>
      <p>Müzik stüdyosu gelir ve gider yönetimi</p>

      <div className="panel form-panel finance-filters">
        <label>Rapor türü</label>
        <select value={type} disabled={busy}
          onChange={e => setType(e.target.value)}>
          <option value="monthly">Aylık Rapor</option>
          <option value="weekly">Haftalık Rapor</option>
        </select>

        <label>Rapor tarihi</label>
        <input type="date" value={date} disabled={busy}
          onChange={e => e.target.value && setDate(e.target.value)} />
      </div>

      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}

      {report && (
        <div className="finance-grid">
          {[
            ['Tahsil Edilen Ödemeler', money(report.paid)],
            ['Bekleyen Aidatlar', money(report.pending)],
            ['Ödenen Teknisyen Ücreti', money(paid)],
            ['Bekleyen Teknisyen Ücreti', money(pending)],
            ['Toplam Teknisyen Ücreti', money(paid + pending)],
            ['Rezervasyon Sayısı', report.sessionCount]
          ].map(([label,value]) => (
            <div className="panel form-panel" key={label}>
              <p>{label}</p>
              <h2>{value}</h2>
            </div>
          ))}
        </div>
      )}

      <div className="panel form-panel" style={{marginTop:24}}>
        <h2>Ses Teknisyeni Ödemeleri</h2>
        <div style={{overflowX:'auto'}}>
          <table className="payment-table">
            <thead>
              <tr>
                <th>Teknisyen</th>
                <th>Tarih</th>
                <th>Hizmet</th>
                <th>Ücret (TL)</th>
                <th>Durum</th>
                <th>İşlem</th>
              </tr>
            </thead>
            <tbody>
              {periodPayments.map(p => (
                <tr key={p.sessionId}>
                  <td>{p.trainer}</td>
                  <td>{p.date}</td>
                  <td>{p.service}</td>
                  <td>
                    <input type="number" min="0" step="0.01"
                      disabled={busy}
                      value={p.amount}
                      onChange={e => edit(p.sessionId,
                        'amount', e.target.value)} />
                  </td>
                  <td>
                    <select value={String(p.isPaid)}
                      disabled={busy}
                      onChange={e => edit(p.sessionId,
                        'isPaid', e.target.value === 'true')}>
                      <option value="false">Bekliyor</option>
                      <option value="true">Ödendi</option>
                    </select>
                  </td>
                  <td>
                    <button className="button primary"
                      disabled={busy} onClick={() => save(p)}>
                      Kaydet
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!periodPayments.length && <p>Bu dönemde kayıt bulunamadı.</p>}
        </div>
      </div>

      <p style={{opacity:.7,marginTop:20}}>
        Teknisyen ücretleri rezervasyon tarihine göre gösterilir.
        Bekleyen aidatlar ilgili aylara aittir.
        Kaydedilmemiş düzenlemeler ekrandaki teknisyen toplamlarını
        geçici olarak değiştirebilir.
      </p>
    </section>
  );
}
