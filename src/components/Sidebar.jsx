
import Icon from './Icon.jsx';

const groups = [
  {
    label: 'Stüdyo Yönetimi',
    links: [
      ['home', 'Genel Bakış', 'home'],
      ['sessions', 'Rezervasyonlar', 'calendar'],
      ['members', 'Müzisyenler', 'members'],
      ['registrations', 'Rezervasyon Kayıtları', 'check'],
      ['dues', 'Ödemeler', 'dues'],
      ['finance', 'Finans ve Raporlar', 'dues'],
    ]
  },
  {
    label: 'Stüdyo Ayarları',
    links: [
      ['rooms', 'Kayıt Odaları', 'rooms'],
      ['trainers', 'Ses Teknisyenleri', 'trainers'],
      ['lessons', 'Hizmet Türleri', 'lessons'],
    ]
  },
];

export const navigation = groups.flatMap(
  (group) => group.links
);

export default function Sidebar({ page, onNavigate, open }) {
  return (
    <aside
      id="main-navigation"
      className={`sidebar ${open ? 'is-open' : ''}`}
    >
      <a className="brand" href="#home" onClick={onNavigate}>
        <span className="brand-mark">♫</span>
        <span>
          Studio
          <span className="brand-caption">MUSIC</span>
        </span>
      </a>

      <nav aria-label="Ana menü">
        {groups.map(({ label, links }) => (
          <div className="nav-group" key={label}>
            <p className="nav-label">{label}</p>

            {links.map(([id, linkLabel, icon]) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={onNavigate}
                aria-current={page === id ? 'page' : undefined}
                className={page === id ? 'active' : ''}
              >
                <Icon name={icon} />
                {linkLabel}
              </a>
            ))}
          </div>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <span>♫</span>
        <span>Müzik Stüdyosu Yönetim Sistemi</span>
      </div>
    </aside>
  );
}


