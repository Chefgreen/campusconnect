import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../lib/store.jsx';
import { VerifiedBadge } from '../../components/ui.jsx';

const LINKS = [
  ['/dashboard', 'Overview', '/icons/dashboard/overview.png', true],
  ['/dashboard/listings', 'My listings', '/icons/dashboard/listings.png'],
  ['/dashboard/orders', 'Orders & Sales', '/icons/cart.png'],
  ['/dashboard/favorites', 'Favourites', '/icons/dashboard/favorites.svg'],
  ['/dashboard/saved-searches', 'Saved searches', '/icons/dashboard/saved-searches.svg'],
  ['/dashboard/messages', 'Messages', '/icons/dashboard/messages.png'],
  ['/dashboard/applications', 'Job applications', '/icons/dashboard/applications.png'],
  ['/dashboard/notifications', 'Notifications', '/icons/dashboard/notifications.svg'],
  ['/dashboard/reports', 'My reports', '/icons/dashboard/reports.png'],
];

export default function DashboardLayout() {
  const { user, counts } = useAuth();

  return (
    <div className="container page">
      <div className="spread mb">
        <div>
          <h1 style={{ marginBottom: '.2rem' }}>My dashboard</h1>
          <div className="row-wrap small muted">
            <span>{user.full_name}</span>
            <VerifiedBadge status={user.verification_status} />
          </div>
        </div>
      </div>

      <div className="with-side">
        <nav className="panel side-nav">
          {LINKS.map(([to, label, icon, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
              <span className="side-nav-label">
                <img src={icon} alt="" className="dash-nav-icon" />
                <span>{label}</span>
              </span>
              {to.endsWith('messages') && counts?.messages > 0 && <span className="badge danger">{counts.messages}</span>}
              {to.endsWith('notifications') && counts?.notifications > 0 && <span className="badge danger">{counts.notifications}</span>}
            </NavLink>
          ))}
        </nav>
        <div><Outlet /></div>
      </div>
    </div>
  );
}
