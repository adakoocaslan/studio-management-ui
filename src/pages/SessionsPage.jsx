// Ders programını filtreler ve yeni veya mevcut oturumun formunu açar.
import { useCallback, useState } from 'react';
import { studioDate, dateLabel } from '../api.js';
import { getLessonTypes, getRooms } from '../services/catalog.service.js';
import {
  createSession,
  deleteSession,
  getSessionById,
  getSessions,
  updateSession,
} from '../services/session.service.js';
import { getTrainers } from '../services/trainer.service.js';
import useResource from '../hooks/useResource.js';
import { PageHeading, Resource } from '../components/Feedback.jsx';
import EditForm from '../components/EditForm.jsx';
import ScheduleTable from '../components/ScheduleTable.jsx';
import Icon from '../components/Icon.jsx';

function SessionForm({ session, rooms, onSaved, onCancel }) {
  const lessons = useResource(getLessonTypes);
  const trainers = useResource(getTrainers);
  const initial = {
    date: session.date || studioDate(),
    time: session.time?.replace('.', ':') || '19:00',
    durationMinutes: session.id ? (session.durationMinutes ?? '') : 60,
    lessonTypeId: session.lessonTypeId || '',
    roomId: session.roomId || '',
    trainerId: session.trainerId || '',
  };
  return (
    <section className="panel form-panel">
      <h2>{session.id ? 'Rezervasyonu düzenle' : 'Yeni rezervasyon'}</h2>
      <Resource resource={lessons} empty="Rezervasyon için kayıtlı bir hizmet türü gerekiyor.">
        {(lessonOptions) => (
          <Resource resource={trainers} empty="Rezervasyon için kayıtlı bir ses teknisyeni gerekiyor.">
            {(trainerOptions) => (
              <EditForm
                initial={initial}
                fields={[
                  {
                    name: 'date',
                    label: 'Tarih',
                    type: 'date',
                    required: true,
                    min: '0001-01-02',
                    max: '9999-12-31',
                  },
                  { name: 'time', label: 'Saat', type: 'time', required: true, step: 60 },
                  { name: 'durationMinutes', label: 'Süre (dakika)', type: 'number', required: true, min: 1, step: 1, max: 2147483647 },
                  {
                    name: 'lessonTypeId',
                    label: 'Hizmet türü',
                    type: 'select',
                    required: true,
                    options: lessonOptions,
                  },
                  {
                    name: 'roomId',
                    label: 'Kayıt odası',
                    type: 'select',
                    required: true,
                    options: rooms,
                  },
                  {
                    name: 'trainerId',
                    label: 'Ses teknisyeni',
                    type: 'select',
                    required: true,
                    options: trainerOptions,
                  },
                ]}
                label={session.id ? 'Rezervasyonu güncelle' : 'Rezervasyonu ekle'}
                onCancel={onCancel}
                onSave={async (values) => {
                  const saved = await (session.id
                    ? updateSession(session.id, values)
                    : createSession(values));
                  onSaved({ ...saved, date: values.date });
                }}
              />
            )}
          </Resource>
        )}
      </Resource>
    </section>
  );
}
// Düzenlemeden önce seçilen oturumun ayrıntıları alınır.
function ExistingSession({ id, ...props }) {
  const loadSession = useCallback((options) => getSessionById(id, options), [id]);
  const detail = useResource(loadSession);
  return (
    <Resource resource={detail}>{(data) => <SessionForm session={data} {...props} />}</Resource>
  );
}
export default function SessionsPage({ startCreating = false }) {
  const [date, setDate] = useState(studioDate());
  const [roomId, setRoomId] = useState('');
  const [editing, setEditing] = useState(startCreating ? {} : null);
  const [notice, setNotice] = useState('');
  const rooms = useResource(getRooms);
  const loadSessions = useCallback(
    (options) => getSessions({ date, roomId }, options),
    [date, roomId],
  );
  const sessions = useResource(loadSessions);
  const [deletingId, setDeletingId] = useState(null);

  async function handleDelete(session) {
    if (deletingId !== null) return;
    const details = [dateLabel(session.date), session.time, session.room, session.lesson].join(' · ');
    if (!window.confirm(details + '\nBu rezervasyon silinsin mi?')) return;
    setDeletingId(session.id);
    setNotice('');
    try {
      await deleteSession(session.id);
      setEditing(current => current?.id === session.id ? null : current);
      setNotice('Rezervasyon silindi.');
      sessions.reload();
    } catch (error) {
      window.alert(error.message);
    } finally {
      setDeletingId(null);
    }
  }

  function onSaved(saved) {
    setDate(saved.date);
    setRoomId('');
    setEditing(null);
    setNotice('Rezervasyon kaydedildi. Kaydın tarihindeki program gösteriliyor.');
    sessions.reload();
  }
  return (
    <>
      <PageHeading
        title="Rezervasyon Takvimi"
        description="Kayıt ve prova rezervasyonlarınızı planlayın."
      >
        <button className="button secondary" onClick={sessions.reload}>
          <Icon name="refresh" size={17} />
          Yenile
        </button>
        <button
          className="button primary"
          onClick={() => {
            setEditing({});
            setNotice('');
          }}
        >
          <Icon name="plus" size={18} />
          Yeni rezervasyon
        </button>
      </PageHeading>
      {notice && (
        <p className="success" role="status">
          {notice}
        </p>
      )}
      <Resource
        resource={rooms}
        empty="Önce bir kayıt odası ekleyin."
      >
        {(roomOptions) => (
          <>
            <section className="panel filter-panel">
              <label className="field">
                <span>Tarih filtresi</span>
                <input
                  type="date"
                  value={date}
                  min="0001-01-02"
                  max="9999-12-31"
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
              <label className="field">
                <span>Kayıt odası filtresi</span>
                <select value={roomId} onChange={(e) => setRoomId(e.target.value)}>
                  <option value="">Tüm kayıt odaları</option>
                  {roomOptions.map((room) => (
                    <option key={room.id} value={room.id}>
                      {room.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="button secondary"
                onClick={() => {
                  setDate('');
                  setRoomId('');
                }}
              >
                Filtreleri temizle
              </button>
            </section>
            {editing &&
              (editing.id ? (
                <ExistingSession
                  key={editing.id}
                  id={editing.id}
                  rooms={roomOptions}
                  onSaved={onSaved}
                  onCancel={() => setEditing(null)}
                />
              ) : (
                <SessionForm
                  key="new"
                  session={{ date }}
                  rooms={roomOptions}
                  onSaved={onSaved}
                  onCancel={() => setEditing(null)}
                />
              ))}
          </>
        )}
      </Resource>
      <section className="panel">
        <div className="panel-heading">
          <h2>Planlanan rezervasyonlar</h2>
        </div>
        <Resource
          resource={sessions}
          empty="Seçilen filtrelere uygun rezervasyon bulunmuyor. Farklı bir tarih seçebilir veya filtreleri temizleyebilirsiniz."
        >
          {(data) => (
            <ScheduleTable
              deletingId={deletingId}
              onDelete={handleDelete}
              sessions={data}
              showDate
              onEdit={(session) => {
                setEditing(session);
                setNotice('');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </Resource>
      </section>
    </>
  );
}
