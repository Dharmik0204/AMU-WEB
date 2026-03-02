import { useAppContext } from './context/AppContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import FarmerDashboard from './pages/FarmerDashboard';
import VetDashboard from './pages/VetDashboard';
import MedicalDashboard from './pages/MedicalDashboard';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  const { currentUser } = useAppContext();

  // Simple state-based routing - no react-router-dom needed
  if (!currentUser) {
    return <Login />;
  }

  const getDashboard = () => {
    switch (currentUser.role) {
      case 'farmer': return <FarmerDashboard />;
      case 'vet': return <VetDashboard />;
      case 'medical': return <MedicalDashboard />;
      case 'admin': return <AdminDashboard />;
      default: return <Login />;
    }
  };

  return (
    <Layout>
      {getDashboard()}
    </Layout>
  );
}

export default App;
