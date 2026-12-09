import { useEffect } from 'react';
import { useRoute } from './lib/router';
import { StoreProvider } from './lib/store';
import CustomerLogin from './pages/CustomerLogin';
import CustomerJob from './pages/CustomerJob';
import CustomerHistory from './pages/CustomerHistory';
import CustomerHistoryDetail from './pages/CustomerHistoryDetail';
import CustomerBook from './pages/CustomerBook';
import ApprovePart from './pages/ApprovePart';
import StaffDashboard from './pages/StaffDashboard';
import StaffJobDetail from './pages/StaffJobDetail';
import StaffCreateJob from './pages/staff/StaffCreateJob';
import StaffParts from './pages/staff/StaffParts';
import StaffBookings from './pages/staff/StaffBookings';
import StaffCustomers from './pages/staff/StaffCustomers';
import StaffCustomerDetail from './pages/staff/StaffCustomerDetail';
import StaffCustomerJob from './pages/staff/StaffCustomerJob';
import StaffUsers from './pages/staff/StaffUsers';

function Routes() {
  const route = useRoute();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route]);

  if (route === '/job') return <CustomerJob />;
  if (route === '/approve') return <ApprovePart />;
  if (route === '/history') return <CustomerHistory />;
  if (route.startsWith('/history/')) {
    return <CustomerHistoryDetail id={decodeURIComponent(route.slice('/history/'.length))} />;
  }
  if (route === '/book') return <CustomerBook />;

  if (route === '/staff') return <StaffDashboard />;
  if (route === '/staff/create') return <StaffCreateJob />;
  if (route === '/staff/parts') return <StaffParts />;
  if (route === '/staff/bookings') return <StaffBookings />;
  if (route === '/staff/users') return <StaffUsers />;
  if (route === '/staff/customers') return <StaffCustomers />;
  if (route.startsWith('/staff/customers/')) {
    const rest = route.slice('/staff/customers/'.length).split('/').filter(Boolean);
    const vehicleId = decodeURIComponent(rest[0] ?? '');
    if (rest[1] === 'job' && rest[2]) {
      return <StaffCustomerJob vehicleId={vehicleId} jobId={decodeURIComponent(rest[2])} />;
    }
    return <StaffCustomerDetail vehicleId={vehicleId} />;
  }
  if (route.startsWith('/staff/job/')) {
    return <StaffJobDetail id={decodeURIComponent(route.slice('/staff/job/'.length))} />;
  }
  return <CustomerLogin />;
}

export default function App() {
  return (
    <StoreProvider>
      <Routes />
    </StoreProvider>
  );
}
