import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Orders from './pages/Orders'
import Restaurants from './pages/Restaurants'
import Riders from './pages/Riders'
import AuthPage from './pages/AuthPage'
import UserSetup from './pages/UserSetup'
import SuperUserDashboard from './pages/SuperUserDashboard'
import SuperUserSettings from './pages/SuperUserSettings'
import ZoneManagerDashboard from './pages/ZoneManagerDashboard'
import ZoneManagerSetup from './pages/ZoneManagerSetup'
import RiderSetup from './pages/RiderSetup'
import RestaurantSetup from './pages/RestaurantSetup'
import UserApp from './pages/UserApp'
import RestaurantMenu from './pages/RestaurantMenu'
import OrderTracking from './pages/OrderTracking'
import ServiceRequestTracking from './pages/ServiceRequestTracking'
import OrdersPage from './pages/OrdersPage'
import OrdersReceived from './pages/OrdersReceived'
import OrdersZone from './pages/OrdersZone'
import OrdersPlatform from './pages/OrdersPlatform'
import ProfilePage from './pages/ProfilePage'
import RestaurantDashboard from './pages/RestaurantDashboard'
import RestaurantSettings from './pages/RestaurantSettings'
import ServiceProviderSetup from './pages/ServiceProviderSetup'
import ServiceProviderDashboard from './pages/ServiceProviderDashboard'
import ServiceDetail from './pages/ServiceDetail'
import WorkWithUs from './pages/WorkWithUs'
import WorkRequests from './pages/WorkRequests'
import DeliveryNavigator from './pages/DeliveryNavigator'
import SubscriptionPage from './pages/SubscriptionPage'
import WelcomeStandalone from './pages/WelcomeStandalone'
import OrphanActivities from './pages/OrphanActivities'
import LandingPage from './pages/LandingPage'
import LandingPageEditor from './pages/LandingPageEditor'
import Layout from './components/Layout'
import RoleChangeWatcher from './components/RoleChangeWatcher'
import NetworkStatus from './components/NetworkStatus'
import { CartProvider } from './context/CartContext'
import { ThemeProvider, useTheme } from './context/ThemeContext'
import { LanguageProvider } from './i18n'

function ThemeRouteOverride() {
  const location = useLocation();
  const { theme } = useTheme();

  useEffect(() => {
    const path = location.pathname;
    const isLandingOrEditor =
      path === '/' ||
      path.startsWith('/p/') ||
      path.startsWith('/superuser/landing-editor');

    if (isLandingOrEditor) {
      document.documentElement.setAttribute('data-force-theme', 'light');
      document.documentElement.classList.remove('dark');
      return;
    }

    document.documentElement.removeAttribute('data-force-theme');

    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [location.pathname, theme]);

  return null;
}

function App() {
  return (
    <LanguageProvider>
    <ThemeProvider>
    <BrowserRouter>
      <ThemeRouteOverride />
      <CartProvider>
      <NetworkStatus />
      <RoleChangeWatcher>
      <Routes>
        {/* Landing Page - First Route */}
        <Route path="/" element={<LandingPage />} />

        <Route path="/p/:slug" element={<LandingPage />} />
        
        {/* Welcome Page - Landing */}
        <Route path="/welcome" element={<WelcomeStandalone />} />
        
        {/* Auth Routes */}
        <Route path="/login" element={<AuthPage />} />
        <Route path="/auth" element={<AuthPage />} />
        
        {/* Setup Routes */}
        <Route path="/setup/user" element={<UserSetup />} />
        <Route path="/setup/zone-manager" element={<ZoneManagerSetup />} />
        <Route path="/setup/rider" element={<RiderSetup />} />
        <Route path="/setup/restaurant" element={<RestaurantSetup />} />
        
        {/* User App Routes */}
        <Route path="/app" element={<UserApp />} />
        <Route path="/app/restaurant/:id" element={<RestaurantMenu />} />
        <Route path="/app/service/:id" element={<ServiceDetail />} />
        <Route path="/app/rental/:id" element={<ServiceDetail />} />
        <Route path="/order/:orderId" element={<OrderTracking />} />
        <Route path="/service-request/:requestId" element={<ServiceRequestTracking />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/received" element={<OrdersReceived />} />
        <Route path="/orders/zone" element={<OrdersZone />} />
        <Route path="/orders/platform" element={<OrdersPlatform />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/work-with-us" element={<WorkWithUs />} />
        <Route path="/work-requests" element={<WorkRequests />} />
        
        {/* Rider Dashboard Routes */}
        <Route path="/rider" element={<Riders />} />
        
        {/* Restaurant Dashboard Routes */}
        <Route path="/restaurant" element={<RestaurantDashboard />} />
        <Route path="/restaurant/settings" element={<RestaurantSettings />} />
        
        {/* Service Provider Routes */}
        <Route path="/setup/service-provider" element={<ServiceProviderSetup />} />
        <Route path="/service-provider" element={<ServiceProviderDashboard />} />
        
        {/* SuperUser Routes */}
        <Route path="/superuser" element={<SuperUserDashboard />} />
        <Route path="/superuser/settings" element={<SuperUserSettings />} />
        <Route path="/superuser/orphan-activities" element={<OrphanActivities />} />
        <Route path="/superuser/landing-editor" element={<LandingPageEditor />} />
        
        {/* Zone Manager Routes */}
        <Route path="/zone-manager" element={<ZoneManagerDashboard />} />
        <Route path="/zone-orders" element={<OrdersZone />} />
        
        {/* Delivery Navigator */}
        <Route path="/navigate/:orderId" element={<DeliveryNavigator />} />
        
        {/* Subscription Routes */}
        <Route path="/subscription" element={<SubscriptionPage />} />
        <Route path="/subscription/checkout" element={<SubscriptionPage />} />
        
        {/* Standard Dashboard Routes */}
        <Route path="/dashboard-admin" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="restaurants" element={<Restaurants />} />
          <Route path="riders" element={<Riders />} />
        </Route>
      </Routes>
      </RoleChangeWatcher>
      </CartProvider>
    </BrowserRouter>
    </ThemeProvider>
    </LanguageProvider>
  )
}

export default App
