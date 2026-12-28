import { useState } from 'react';
import { request } from '../api.js';
import { getRooms, getLessonTypes } from '../services/catalog.service.js';
import { getTrainers, getTrainerFee, updateTrainerFee } from '../services/trainer.service.js';
import useResource from '../hooks/useResource.js';
import { PageHeading, Resource } from '../components/Feedback.jsx';

const catalogs = {
  rooms: { title: 'Kayıt Odaları', load: getRooms },
  trainers: { title: 'Ses Teknisyenleri', load: getTrainers },
  lessons: { title: 'Hizmet Türleri', load: getLessonTypes },
};

export default function CatalogPage({ kind }) {
  const config = catalogs[kind];
  const items = useResource(config.load);
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function edit(item = {}) {
    setError('');
    setNotice('');
    setForm({
      id: item.id,
      name: item.name || '',
      capacity: item.capacity ?? 10,
      specialty: item.specialty || '',
      isAvailable: item.isAvailable ?? true,
    });
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await request(`/api/catalog/${kind}${form.id ? '/' + form.id : ''}`, {
        method: form.id ? 'PUT' : 'POST',
        body: { ...form, capacity: Number(form.capacity) },
      });
      setForm(null);
      setNotice('Kayıt başarıyla kaydedildi.');
      items.reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(item) {
    if (!window.confirm(`${item.name} silinsin mi?`)) return;
    setError('');
    try {
      await request(`/api/catalog/${kind}/${item.id}`, { method: 'DELETE' });
      setForm(null);
      setNotice('Kayıt silindi.');
      items.reload();
    } catch (e) {
      setError(e.message);
    }
  }

  async function fee(item) {
    setError('');
    try {
      const current = await getTrainerFee(item.id);
      const value = window.prompt('Saatlik ücret (TL)', current.hourlyFee);
      if (value === null) return;
      if (!value.trim() || !Number.isFinite(Number(value)) || Number(value) < 0)
        throw new Error('Geçerli bir ücret giriniz.');
      await updateTrainerFee(item.id, Number(value));
      setNotice('Saatlik ücret güncellendi.');
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <PageHeading title={config.title} description="Stüdyo kayıtlarını yönetin.">
        <button className="button primary" onClick={() => edit()}>Yeni kayıt</button>
        <button className="button secondary" onClick={items.reload}>Yenile</button>
      </PageHeading>

      {notice && <p className="success">{notice}</p>}
      {error && <p role="alert" style={{color:'#f87171'}}>{error}</p>}

      {form && (
        <section className="panel form-panel">
          <h2>{form.id ? 'Kaydı düzenle' : 'Yeni kayıt'}</h2>
          <form onSubmit={save}>
            <label className="field">
              <span>İsim</span>
              <input required value={form.name}
                onChange={e => setForm({...form, name:e.target.value})}/>
            </label>

            {kind === 'rooms' && <>
              <label className="field">
                <span>Kapasite</span>
                <input type="number" min="1" required value={form.capacity}
                  onChange={e => setForm({...form, capacity:e.target.value})}/>
              </label>
              <label>
                <input type="checkbox" checked={form.isAvailable}
                  onChange={e => setForm({...form, isAvailable:e.target.checked})}/>
                Kullanıma açık
              </label>
            </>}

            {kind === 'trainers' && (
              <label className="field">
                <span>Uzmanlık</span>
                <input value={form.specialty}
                  onChange={e => setForm({...form, specialty:e.target.value})}/>
              </label>
            )}

            <button className="button primary" disabled={busy}>Kaydet</button>
            <button type="button" className="button secondary"
              onClick={() => setForm(null)}>Vazgeç</button>
          </form>
        </section>
      )}

      <Resource resource={items}>
        {data => (
          <div className="catalog-grid">
            {data.map(item => (
              <article key={item.id} className="catalog-card">
                <h2>{item.name}</h2>
                {kind === 'rooms' && <p>Kapasite: {item.capacity}</p>}
                {kind === 'trainers' && <p>{item.specialty}</p>}
                <button className="button secondary" onClick={() => edit(item)}>Düzenle</button>
                <button className="button secondary" onClick={() => remove(item)}>Sil</button>
                {kind === 'trainers' &&
                  <button className="button secondary" onClick={() => fee(item)}>Saatlik ücret</button>}
              </article>
            ))}
          </div>
        )}
      </Resource>
    </>
  );
}
