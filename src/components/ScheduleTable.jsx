import { dateLabel } from '../api.js';

export default function ScheduleTable({
  sessions, showDate = false, onEdit, onDelete, deletingId = null,
}) {
  const actions = onEdit || onDelete;
  return (
    <div className="table-scroll" role="region" aria-label="Rezervasyon tablosu" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {showDate && <th scope="col">Tarih</th>}
            <th scope="col">Saat</th>
            <th scope="col">Süre</th>
            <th scope="col">Hizmet</th>
            <th scope="col">Kayıt odası</th>
            <th scope="col">Ses teknisyeni</th>
            {actions && <th scope="col">İşlemler</th>}
          </tr>
        </thead>
        <tbody>
          {sessions.map((session) => {
            const description = [session.lesson, session.date, session.time, session.room].join(' ');
            return (
              <tr key={session.id}>
                {showDate && <td className="nowrap">{dateLabel(session.date)}</td>}
                <td><span className="time-pill">{session.time}</span></td>
                <td className="nowrap">
                  {session.durationMinutes > 0 ? session.durationMinutes + ' dk' : '—'}
                </td>
                <td className="lesson-name">{session.lesson}</td>
                <td>{session.room}</td>
                <td>
                  <span className="trainer-cell">
                    <span className="initial">{session.trainer?.slice(0, 1)}</span>
                    {session.trainer}
                  </span>
                </td>
                {actions && (
                  <td className="nowrap">
                    {onEdit && (
                      <button type="button" className="text-button" disabled={deletingId !== null}
                        aria-label={description + ' rezervasyonunu düzenle'}
                        onClick={() => onEdit(session)}>Düzenle</button>
                    )}
                    {onDelete && (
                      <button type="button" className="text-button" disabled={deletingId !== null}
                        style={{ color: '#fb8e98', marginInlineStart: 12 }}
                        aria-label={description + ' rezervasyonunu sil'}
                        onClick={() => onDelete(session)}>
                        {deletingId === session.id ? 'Siliniyor…' : 'Sil'}
                      </button>
                    )}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
